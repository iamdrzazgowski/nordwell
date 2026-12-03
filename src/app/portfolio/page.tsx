import { AppShell } from '@/components/shared/app-shell';
import { CategoryBreakdown } from '@/features/portfolio/components/category-breakdown';
import { NewOrderDialog } from '@/features/portfolio/components/new-order-dialog';
import { PortfolioHoldingsFilter } from '@/features/portfolio/components/portfolio-holdings-filter';
import { PageHeader } from '@/components/shared/page-header';
import { requirePortfolio } from '@/lib/auth-helpers';
import { getRatesToCurrency } from '@/lib/market-data/fx';
import { getHoldingsByPortfolio } from '@/lib/repositories/holding.repository';
import { enrichHoldings } from '@/features/portfolio/lib/enrich-holdings';

export default async function PortfolioPage() {
    const portfolio = await requirePortfolio();
    const dbHoldings = await getHoldingsByPortfolio(portfolio.id);
    const currency = portfolio.baseCurrency;
    const rates = await getRatesToCurrency(
        dbHoldings.map((h) => h.asset.currency),
        currency,
    );

    const enriched = enrichHoldings(dbHoldings, rates);

    const cash = portfolio.cashBalance.toNumber();

    const holdingsValue = enriched.reduce(
        (sum, holding) => sum + holding.value,
        0,
    );

    const totalValue = holdingsValue + cash;

    return (
        <AppShell>
            <PageHeader
                eyebrow='Manage holdings'
                title='Portfolio'
                action={<NewOrderDialog />}
            />

            <div className='mb-8'>
                <CategoryBreakdown
                    enriched={enriched}
                    cash={cash}
                    totalValue={totalValue}
                    currency={currency}
                />
            </div>

            <PortfolioHoldingsFilter enriched={enriched} currency={currency} />
        </AppShell>
    );
}
