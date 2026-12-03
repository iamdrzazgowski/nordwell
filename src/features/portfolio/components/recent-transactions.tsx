'use client';

import Link from 'next/link';

import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AvatarBadge } from '@/components/shared/avatar-badge';
import type { AssetCategory } from '@/lib/categories';
import { fmtCurrency, fmtNum } from '@/lib/format';

export interface RecentTransactionItem {
    id: string;
    date: string;
    t: string;
    name: string;
    cat: AssetCategory;
    type: 'buy' | 'sell';
    qty: number;
    price: number;
    /** Currency the price is quoted in (the asset's own currency). */
    currency: string;
}

export function RecentTransactions({
    transactions,
}: {
    transactions: RecentTransactionItem[];
}) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Recent transactions</CardTitle>
                <CardAction>
                    <Link
                        href='/transactions'
                        className='text-[13px] font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline'>
                        View all
                    </Link>
                </CardAction>
            </CardHeader>
            <CardContent className='pt-0'>
                {transactions.length === 0 ? (
                    <p className='py-6 text-center text-sm text-muted-foreground'>
                        No transactions yet.
                    </p>
                ) : (
                    <ul className='divide-y divide-border'>
                        {transactions.map((tx) => {
                            const isCrypto = tx.cat === 'Crypto';

                            return (
                            <li
                                key={tx.id}
                                className='flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0'>
                                <div className='flex min-w-0 items-center gap-2.5'>
                                    <AvatarBadge
                                        t={tx.t}
                                        cat={tx.cat}
                                        size='sm'
                                    />
                                    <div className='min-w-0'>
                                        <div className='truncate text-[13px] font-semibold'>
                                            {tx.name}
                                        </div>
                                        <div className='font-mono text-[11.5px] text-muted-foreground'>
                                            {new Date(
                                                tx.date,
                                            ).toLocaleDateString('en-CA')}{' '}
                                            · {fmtNum(tx.qty, isCrypto ? 2 : 0)}{' '}
                                            {tx.t}
                                        </div>
                                    </div>
                                </div>
                                <div className='flex shrink-0 items-center gap-2'>
                                    <span className='font-mono text-[13px] font-semibold'>
                                        {fmtCurrency(tx.qty * tx.price, tx.currency)}
                                    </span>
                                    <Badge
                                        variant={
                                            tx.type === 'buy'
                                                ? 'positive'
                                                : 'destructive'
                                        }>
                                        {tx.type === 'buy' ? 'Buy' : 'Sell'}
                                    </Badge>
                                </div>
                            </li>
                            );
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}
