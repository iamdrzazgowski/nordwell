import 'server-only';
import { prisma } from '@/lib/prisma';
import { yahooFinance } from '@/lib/market-data/yahoo';
import { fetchCoinMarkets } from '@/lib/market-data/coingecko';
import type { AssetModel as Asset } from '../../../generated/prisma/models';

const COINGECKO_MARKETS_BATCH = 250;

export interface SyncResult {
    ticker: string;
    status: 'ok' | 'error';
    message?: string;
}

type PriceQuote = { price: number; dayChangePercent: number };

/** Klucz wyniku: `Asset.ticker` dla Yahoo. */
async function fetchYahooQuotes(assets: Asset[]) {
    const quotes = await yahooFinance.quote(assets.map((a) => a.ticker));
    const quoteArray = Array.isArray(quotes) ? quotes : [quotes];

    return new Map<string, PriceQuote>(
        quoteArray
            .filter((q) => typeof q.regularMarketPrice === 'number')
            .map((q) => [
                q.symbol,
                {
                    price: q.regularMarketPrice as number,
                    dayChangePercent:
                        typeof q.regularMarketChangePercent === 'number'
                            ? q.regularMarketChangePercent
                            : 0,
                },
            ]),
    );
}

/** Klucz wyniku: `Asset.coinGeckoId`. */
async function fetchCryptoQuotes(assets: Asset[]) {
    const ids = assets.flatMap((a) => (a.coinGeckoId ? [a.coinGeckoId] : []));
    const quotes = new Map<string, PriceQuote>();

    for (let i = 0; i < ids.length; i += COINGECKO_MARKETS_BATCH) {
        const markets = await fetchCoinMarkets(
            ids.slice(i, i + COINGECKO_MARKETS_BATCH),
        );
        for (const m of markets) {
            if (m.price == null) continue;
            quotes.set(m.id, {
                price: m.price,
                dayChangePercent: m.dayChangePercent ?? 0,
            });
        }
    }
    return quotes;
}

export async function syncAllAssetPrices(): Promise<SyncResult[]> {
    const assets = await prisma.asset.findMany();
    if (assets.length === 0) return [];

    const cryptoAssets = assets.filter((a) => a.category === 'CRYPTO');
    const marketAssets = assets.filter((a) => a.category !== 'CRYPTO');

    // Każdy dostawca zawodzi niezależnie — awaria CoinGecko nie blokuje Yahoo.
    const [yahoo, coingecko] = await Promise.all([
        marketAssets.length > 0
            ? fetchYahooQuotes(marketAssets).then(
                  (quotes) => ({ quotes }),
                  (err: unknown) => ({ error: String(err) }),
              )
            : { quotes: new Map<string, PriceQuote>() },
        cryptoAssets.length > 0
            ? fetchCryptoQuotes(cryptoAssets).then(
                  (quotes) => ({ quotes }),
                  (err: unknown) => ({ error: String(err) }),
              )
            : { quotes: new Map<string, PriceQuote>() },
    ]);

    const results: SyncResult[] = await Promise.all(
        assets.map(async (asset) => {
            const isCrypto = asset.category === 'CRYPTO';
            const provider = isCrypto ? coingecko : yahoo;
            const source = isCrypto ? 'CoinGecko' : 'Yahoo';

            if ('error' in provider) {
                return {
                    ticker: asset.ticker,
                    status: 'error' as const,
                    message: provider.error,
                };
            }

            const quote = provider.quotes.get(
                isCrypto ? (asset.coinGeckoId ?? '') : asset.ticker,
            );
            if (!quote) {
                return {
                    ticker: asset.ticker,
                    status: 'error' as const,
                    message: `No quote returned by ${source}`,
                };
            }

            await Promise.all([
                prisma.asset.update({
                    where: { id: asset.id },
                    data: {
                        lastPrice: quote.price,
                        lastPriceAt: new Date(),
                        dayChangePercent: quote.dayChangePercent,
                    },
                }),
                prisma.priceSnapshot.create({
                    data: { assetId: asset.id, price: quote.price },
                }),
            ]);
            return { ticker: asset.ticker, status: 'ok' as const };
        }),
    );
    return results;
}
