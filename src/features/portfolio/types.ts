import type { AssetCategory } from '@/lib/categories';

export interface EnrichedHolding {
    t: string;
    name: string;
    cat: AssetCategory;
    price: number;
    day: number;
    seed: number;
    shares: number;
    avg: number;
    value: number;
    invested: number;
    pl: number;
    plPct: number;
}
