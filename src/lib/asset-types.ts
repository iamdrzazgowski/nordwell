import type { AssetCategory } from '@/lib/categories';

/**
 * Client-safe shape of an asset search result. Kept out of the repository so
 * client components never import the server-only data-access module.
 */
export interface AssetSearchResult {
    t: string;
    name: string;
    cat: AssetCategory;
    currency: string;
    price: number | null;
    day: number;
}
