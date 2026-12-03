import { toCategory } from '@/lib/categories';
import type { EnrichedHolding } from '@/features/portfolio/types';

interface DecimalLike {
    toNumber(): number;
}

/** Minimal shape of a Prisma holding with its asset, for presentation. */
export interface EnrichableHolding {
    shares: DecimalLike;
    avgCost: DecimalLike;
    asset: {
        ticker: string;
        name: string;
        category: string;
        currency: string;
        lastPrice: { toString(): string } | null;
        dayChangePercent: DecimalLike | null;
    };
}

/**
 * Converts database holdings into currency-normalised rows for the portfolio
 * UI. Prices and costs are converted from the asset currency to the portfolio
 * base currency with `rates` (missing rates fall back to 1, as they do
 * elsewhere in display code).
 */
export function enrichHoldings(
    holdings: readonly EnrichableHolding[],
    rates: ReadonlyMap<string, number>,
): EnrichedHolding[] {
    return holdings.map((holding, index) => {
        const rate = rates.get(holding.asset.currency) ?? 1;
        const shares = holding.shares.toNumber();
        const avg = holding.avgCost.toNumber() * rate;
        const price =
            holding.asset.lastPrice != null
                ? Number(holding.asset.lastPrice) * rate
                : avg;
        const value = shares * price;
        const invested = shares * avg;
        const pl = value - invested;

        return {
            t: holding.asset.ticker,
            name: holding.asset.name,
            cat: toCategory(holding.asset.category),
            price,
            day: holding.asset.dayChangePercent
                ? Number(holding.asset.dayChangePercent)
                : 0,
            seed: index,
            shares,
            avg,
            value,
            invested,
            pl,
            plPct: invested > 0 ? (pl / invested) * 100 : 0,
        };
    });
}
