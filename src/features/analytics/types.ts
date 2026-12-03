import type { AssetCategory } from '@/lib/categories';

/** Pozycja z wartościami w walucie bazowej portfela. */
export interface AnalyticsHolding {
    t: string;
    cat: AssetCategory;
    value: number;
    invested: number;
    pl: number;
    plPct: number;
}
