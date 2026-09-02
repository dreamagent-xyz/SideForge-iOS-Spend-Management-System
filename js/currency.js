/**
 * SideForge - Offline Multi-Currency Engine
 * Real-time conversion, formatting, and offline exchange rates
 */

const DEFAULT_RATES_TO_INR = {
    'INR': 1.0,
    'USD': 83.50,
    'EUR': 90.25,
    'GBP': 106.10,
    'AED': 22.74,
    'CAD': 61.40,
    'AUD': 54.80,
    'JPY': 0.55,
    'SGD': 62.10
};

const CURRENCY_METADATA = {
    'INR': { symbol: '₹', name: 'Indian Rupee', flag: '🇮🇳' },
    'USD': { symbol: '$', name: 'US Dollar', flag: '🇺🇸' },
    'EUR': { symbol: '€', name: 'Euro', flag: '🇪🇺' },
    'GBP': { symbol: '£', name: 'British Pound', flag: '🇬🇧' },
    'AED': { symbol: 'AED', name: 'UAE Dirham', flag: '🇦🇪' },
    'CAD': { symbol: 'CA$', name: 'Canadian Dollar', flag: '🇨🇦' },
    'AUD': { symbol: 'AU$', name: 'Australian Dollar', flag: '🇦🇺' },
    'JPY': { symbol: '¥', name: 'Japanese Yen', flag: '🇯🇵' },
    'SGD': { symbol: 'SG$', name: 'Singapore Dollar', flag: '🇸🇬' }
};

class CurrencyEngine {
    constructor() {
        this.baseCurrency = 'INR';
        this.rates = { ...DEFAULT_RATES_TO_INR };
    }

    async init() {
        const storedBase = await window.db.getSetting('baseCurrency', 'INR');
        this.baseCurrency = storedBase;

        const customRates = await window.db.getSetting('customRates', null);
        if (customRates) {
            this.rates = { ...this.rates, ...customRates };
        }
    }

    getBaseCurrency() {
        return this.baseCurrency;
    }

    async setBaseCurrency(curr) {
        if (CURRENCY_METADATA[curr]) {
            this.baseCurrency = curr;
            await window.db.setSetting('baseCurrency', curr);
        }
    }

    getAvailableCurrencies() {
        return Object.keys(CURRENCY_METADATA).map(code => ({
            code,
            symbol: CURRENCY_METADATA[code].symbol,
            name: CURRENCY_METADATA[code].name,
            flag: CURRENCY_METADATA[code].flag,
            rateToINR: this.rates[code] || 1.0
        }));
    }

    getCurrencySymbol(code = this.baseCurrency) {
        return CURRENCY_METADATA[code] ? CURRENCY_METADATA[code].symbol : code;
    }

    /**
     * Convert an amount from fromCurrency to toCurrency (defaults to baseCurrency)
     */
    convert(amount, fromCurrency, toCurrency = this.baseCurrency) {
        if (!amount || isNaN(amount)) return 0;
        if (fromCurrency === toCurrency) return parseFloat(amount);

        const fromRateInINR = this.rates[fromCurrency] || 1.0;
        const toRateInINR = this.rates[toCurrency] || 1.0;

        // Convert to INR first, then to target
        const amountInINR = parseFloat(amount) * fromRateInINR;
        const targetAmount = amountInINR / toRateInINR;

        return Math.round((targetAmount + Number.EPSILON) * 100) / 100;
    }

    /**
     * Format an amount with symbol and thousands separators
     */
    format(amount, currencyCode = this.baseCurrency, showCode = false) {
        const num = parseFloat(amount) || 0;
        const meta = CURRENCY_METADATA[currencyCode] || { symbol: currencyCode };
        
        let formatted;
        if (currencyCode === 'INR') {
            // Indian numbering system (Lakhs & Crores: 1,00,000)
            formatted = num.toLocaleString('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
        } else {
            formatted = num.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
        }

        if (showCode) {
            return `${meta.symbol}${formatted} ${currencyCode}`;
        }
        return `${meta.symbol}${formatted}`;
    }

    async updateRate(currencyCode, rateInINR) {
        if (this.rates[currencyCode]) {
            this.rates[currencyCode] = parseFloat(rateInINR);
            await window.db.setSetting('customRates', this.rates);
        }
    }
}

window.currency = new CurrencyEngine();
