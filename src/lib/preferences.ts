/** Preference primitives shared by the data layer, settings UI and theme sync. */

export const CURRENCIES = ['EUR', 'USD', 'PLN'] as const;
export const THEMES = ['system', 'light', 'dark'] as const;

export type Currency = (typeof CURRENCIES)[number];
export type Theme = (typeof THEMES)[number];

export type Preferences = {
    currency: Currency;
    theme: Theme;
};

export const DEFAULT_PREFERENCES: Preferences = {
    currency: 'USD',
    theme: 'system',
};

export function isCurrency(value: string): value is Currency {
    return (CURRENCIES as readonly string[]).includes(value);
}
