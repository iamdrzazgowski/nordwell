export type Category = 'Stocks' | 'ETFs' | 'Crypto' | 'Cash';

/** Categories an actual market asset can belong to (cash is not an asset). */
export type AssetCategory = Exclude<Category, 'Cash'>;

export const CATEGORY_COLORS: Record<Category, string> = {
    Stocks: 'var(--it-cat-stocks)',
    ETFs: 'var(--it-cat-etfs)',
    Crypto: 'var(--it-cat-crypto)',
    Cash: 'var(--it-cat-cash)',
};

/** Maps the database enum (`STOCK` / `ETF` / `CRYPTO`) to its UI label. */
export function toCategory(category: string): AssetCategory {
    if (category === 'ETF') return 'ETFs';
    if (category === 'CRYPTO') return 'Crypto';
    return 'Stocks';
}
