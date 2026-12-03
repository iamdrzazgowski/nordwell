import { AppShell } from '@/components/shared/app-shell';
import { AddFundsDialog } from '@/features/portfolio/components/add-funds-dialog';
import { AllocationDonut } from '@/features/portfolio/components/allocation-donut';
import { Delta } from '@/components/shared/delta';
import { HoldingsPreview } from '@/features/portfolio/components/holdings-preview';
import { PerformanceChart } from '@/features/portfolio/components/performance-chart';
import { RecentTransactions } from '@/features/portfolio/components/recent-transactions';
import { StatRow } from '@/features/portfolio/components/stat-row';
import { TopMovers } from '@/features/portfolio/components/top-movers';
import { fmtCurrency, fmtSignedCurrency } from '@/lib/format';
import { requirePortfolio } from '@/lib/auth-helpers';
import { toCategory, type Category } from '@/lib/categories';
import { getRatesToCurrency } from '@/lib/market-data/fx';
import { valuePortfolio } from '@/lib/portfolio-valuation';
import { getHoldingsByPortfolio } from '@/lib/repositories/holding.repository';
import { getSnapshotPoints } from '@/lib/repositories/portfolio-snapshot.repository';
import { getTransactionsForPortfolio } from '@/lib/repositories/transaction.repository';
import { enrichHoldings } from '@/features/portfolio/lib/enrich-holdings';
import type { HoldingPreviewItem } from '@/features/portfolio/components/holdings-preview';
import type { RecentTransactionItem } from '@/features/portfolio/components/recent-transactions';
import type { TopMoverItem } from '@/features/portfolio/components/top-movers';
import type { AllocationSlice } from '@/features/portfolio/components/allocation-donut';
import type { PerformancePoint } from '@/features/portfolio/components/performance-chart';


// Wykres kończy się bieżącą wyceną, więc ma punkt "teraz" także zanim
// cron zdąży zapisać pierwszy snapshot.
function withLivePoint(
    points: PerformancePoint[],
    liveValue: number,
): PerformancePoint[] {
    return [...points, { t: Date.now(), v: liveValue }];
}

export default async function DashboardPage() {
    const portfolio = await requirePortfolio();
    const [dbHoldings, dbTransactions, snapshotPoints] = await Promise.all([
        getHoldingsByPortfolio(portfolio.id),
        getTransactionsForPortfolio(portfolio.id, 5),
        getSnapshotPoints(portfolio.id),
    ]);

    const currency = portfolio.baseCurrency;
    // Valuation and display rates are independent — resolve them concurrently
    // instead of awaiting the portfolio valuation before starting FX lookups.
    const [valuation, rates] = await Promise.all([
        valuePortfolio(
            { ...portfolio, holdings: dbHoldings },
            { strictFx: false },
        ),
        getRatesToCurrency(
            dbHoldings.map((h) => h.asset.currency),
            currency,
        ),
    ]);
    const pl = valuation.holdingsValue - valuation.investedValue;
    const plPct =
        valuation.investedValue > 0 ? (pl / valuation.investedValue) * 100 : 0;
    const previousTotal = valuation.totalValue - valuation.dayChangeValue;
    const dayChangePct =
        previousTotal > 0 ? (valuation.dayChangeValue / previousTotal) * 100 : 0;
    const chartPoints = withLivePoint(snapshotPoints, valuation.totalValue);

    const enriched = enrichHoldings(dbHoldings, rates);

    const previewHoldings: HoldingPreviewItem[] = enriched
        .map((h) => ({
            t: h.t,
            name: h.name,
            cat: h.cat,
            value: h.value,
            pl: h.pl,
            plPct: h.plPct,
        }))
        .toSorted((a, b) => b.value - a.value)
        .slice(0, 5);

    const previewTransactions: RecentTransactionItem[] = dbTransactions.map(
        (tx) => ({
            id: tx.id,
            date: tx.executedAt.toISOString(),
            t: tx.asset.ticker,
            name: tx.asset.name,
            cat: toCategory(tx.asset.category),
            type: tx.type === 'BUY' ? 'buy' : 'sell',
            qty: tx.quantity.toNumber(),
            price: tx.price.toNumber(),
            currency: tx.asset.currency,
        }),
    );

    const topMovers: TopMoverItem[] = enriched.map((h) => ({
        t: h.t,
        cat: h.cat,
        price: h.price,
        day: h.day,
    }));

    const cash = portfolio.cashBalance.toNumber();
    const valueByCat = new Map<Category, number>();
    for (const h of enriched) {
        valueByCat.set(h.cat, (valueByCat.get(h.cat) ?? 0) + h.value);
    }
    valueByCat.set('Cash', cash);
    const allocationTotal = [...valueByCat.values()].reduce(
        (s, v) => s + v,
        0,
    );
    const allocation: AllocationSlice[] = (
        ['Stocks', 'ETFs', 'Crypto', 'Cash'] as Category[]
    )
        .map((name) => {
            const value = valueByCat.get(name) ?? 0;
            return {
                name,
                value,
                pct: allocationTotal > 0 ? (value / allocationTotal) * 100 : 0,
            };
        })
        .filter((a) => a.value > 0);
    return (
        <AppShell>
            <section
                aria-labelledby='portfolio-value-label'
                className='mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-6 md:mb-10'>
                <div>
                    <h1
                        id='portfolio-value-label'
                        className='mb-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground'>
                        Portfolio value
                    </h1>
                    <div className='text-[44px] font-medium leading-none tracking-[-0.04em] tabular-nums md:text-[64px]'>
                        {fmtCurrency(valuation.totalValue, currency)}
                    </div>
                    <div className='mt-4 flex items-center gap-3'>
                        <Delta value={dayChangePct} />
                        <span className='font-mono text-[13px] text-muted-foreground'>
                            {fmtSignedCurrency(valuation.dayChangeValue, currency)}{' '}
                            today
                        </span>
                    </div>
                </div>
                <AddFundsDialog currency={currency} />
            </section>

            <div className='space-y-6 md:space-y-8'>
                <PerformanceChart
                    points={chartPoints}
                    currency={currency}
                    showValue={false}
                />

                <StatRow
                    totals={{
                        invested: valuation.investedValue,
                        pl,
                        plPct,
                        dayChange: valuation.dayChangeValue,
                        dayChangePct,
                        currency,
                    }}
                />

                <div className='grid gap-6 md:gap-8 lg:grid-cols-[1.55fr_1fr]'>
                    <HoldingsPreview
                                            holdings={previewHoldings}
                                            currency={currency}
                                        />
                    <AllocationDonut allocation={allocation} />
                </div>

                <div className='grid gap-6 md:gap-8 lg:grid-cols-[1.55fr_1fr]'>
                    <RecentTransactions transactions={previewTransactions} />
                    <TopMovers movers={topMovers} currency={currency} />
                </div>
            </div>
        </AppShell>
    );
}
