/**
 * SideForge - Offline Analytics & Spending Breakdown Engine
 * Pure zero-dependency SVG charts, food expense spotlight, and budget monitoring
 */

class AnalyticsEngine {
    constructor() {}

    /**
     * Compute comprehensive financial summaries for a given date range or all time
     */
    async getSummary(period = 'thisMonth') {
        const transactions = await window.db.getAllTransactions();
        const baseCurr = window.currency.getBaseCurrency();
        const now = new Date();

        let filtered = transactions;

        if (period === 'thisMonth') {
            filtered = transactions.filter(tx => {
                const d = new Date(tx.timestamp);
                return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
            });
        } else if (period === 'lastMonth') {
            const lastMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
            const year = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
            filtered = transactions.filter(tx => {
                const d = new Date(tx.timestamp);
                return d.getMonth() === lastMonth && d.getFullYear() === year;
            });
        } else if (period === 'thisYear') {
            filtered = transactions.filter(tx => {
                const d = new Date(tx.timestamp);
                return d.getFullYear() === now.getFullYear();
            });
        }

        let totalIncome = 0;
        let totalExpense = 0;
        const categoryTotals = {};
        const paymentMethodTotals = {};
        const foodTransactions = [];

        for (const tx of filtered) {
            // Convert to current base currency
            const amountInBase = window.currency.convert(tx.amount, tx.originalCurrency || 'INR', baseCurr);

            if (tx.type === 'income') {
                totalIncome += amountInBase;
            } else {
                totalExpense += amountInBase;

                // Category aggregate
                const cat = tx.category || 'other';
                categoryTotals[cat] = (categoryTotals[cat] || 0) + amountInBase;

                // Payment method aggregate
                const method = tx.paymentMethod || 'Cash';
                paymentMethodTotals[method] = (paymentMethodTotals[method] || 0) + amountInBase;

                // Food specific tracking
                if (cat.toLowerCase() === 'food' || cat.toLowerCase().includes('food') || cat.toLowerCase().includes('dining')) {
                    foodTransactions.push({
                        ...tx,
                        convertedAmount: amountInBase
                    });
                }
            }
        }

        // Sort food transactions most recent first
        foodTransactions.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        const netSavings = totalIncome - totalExpense;

        return {
            period,
            baseCurrency: baseCurr,
            totalIncome,
            totalExpense,
            netSavings,
            categoryTotals,
            paymentMethodTotals,
            foodTransactions,
            foodTotal: categoryTotals['food'] || 0,
            transactionCount: filtered.length
        };
    }

    /**
     * Render SVG Donut Chart for categories
     */
    renderDonutChart(svgElementId, categoryTotals, categoriesMap) {
        const svg = document.getElementById(svgElementId);
        if (!svg) return;

        const entries = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
        const total = entries.reduce((acc, curr) => acc + curr[1], 0);

        svg.innerHTML = '';
        if (total === 0) {
            svg.innerHTML = `
                <circle cx="100" cy="100" r="70" fill="none" stroke="#2c2c2e" stroke-width="24"/>
                <text x="100" y="105" text-anchor="middle" fill="#8e8e93" font-size="13" font-family="system-ui">No Expenses</text>
            `;
            return;
        }

        const cx = 100, cy = 100, radius = 65, strokeWidth = 24;
        const circumference = 2 * Math.PI * radius;
        let cumulativeAngle = -90; // Start at top

        let slicesHTML = '';
        const legendItems = [];

        for (const [catId, amount] of entries) {
            const percentage = (amount / total);
            const strokeDasharray = `${percentage * circumference} ${circumference}`;
            const strokeDashoffset = -((cumulativeAngle + 90) / 360) * circumference;
            const cat = categoriesMap[catId] || { name: catId, color: '#999', icon: '🏷️' };

            slicesHTML += `
                <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" 
                    stroke="${cat.color || '#007AFF'}" 
                    stroke-width="${strokeWidth}" 
                    stroke-dasharray="${strokeDasharray}"
                    stroke-dashoffset="${strokeDashoffset}"
                    class="transition-all duration-300 hover:opacity-80"
                    style="cursor: pointer;"
                    data-category="${cat.name}"
                    data-amount="${amount}"
                />
            `;

            legendItems.push({
                name: cat.name,
                icon: cat.icon,
                color: cat.color || '#007AFF',
                amount,
                percentage: Math.round(percentage * 100)
            });

            cumulativeAngle += percentage * 360;
        }

        // Inner circle hole with total amount
        const formattedTotal = window.currency.format(total);
        slicesHTML += `
            <circle cx="${cx}" cy="${cy}" r="${radius - strokeWidth/2 - 2}" fill="#1c1c1e" />
            <text x="${cx}" y="${cy - 6}" text-anchor="middle" fill="#8e8e93" font-size="11" font-weight="500">Total Spent</text>
            <text x="${cx}" y="${cy + 14}" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="700">${formattedTotal}</text>
        `;

        svg.innerHTML = slicesHTML;
        return legendItems;
    }

    /**
     * Render Payment Method breakdown (UPI vs Cash vs Card)
     */
    renderPaymentMethodBars(containerId, methodTotals) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const total = Object.values(methodTotals).reduce((a, b) => a + b, 0);
        if (total === 0) {
            container.innerHTML = '<div class="text-sm text-neutral-400 text-center py-4">No payment data</div>';
            return;
        }

        const icons = {
            'UPI': '📱',
            'Cash': '💵',
            'Credit Card': '💳',
            'Debit Card': '💳',
            'Net Banking': '🏦'
        };

        const colors = {
            'UPI': '#34C759',
            'Cash': '#FF9500',
            'Credit Card': '#007AFF',
            'Debit Card': '#5856D6',
            'Net Banking': '#AF52DE'
        };

        let html = '';
        for (const [method, amount] of Object.entries(methodTotals).sort((a, b) => b[1] - a[1])) {
            const pct = Math.round((amount / total) * 100);
            const icon = icons[method] || '💸';
            const color = colors[method] || '#8E8E93';
            const formatted = window.currency.format(amount);

            html += `
                <div class="mb-3">
                    <div class="flex justify-between items-center text-xs mb-1">
                        <span class="flex items-center gap-1.5 font-medium text-neutral-200">
                            <span>${icon}</span>
                            <span>${method}</span>
                        </span>
                        <span class="text-neutral-400">${formatted} (${pct}%)</span>
                    </div>
                    <div class="w-full bg-neutral-800 rounded-full h-2 overflow-hidden">
                        <div class="h-2 rounded-full transition-all duration-500" style="width: ${pct}%; background-color: ${color}"></div>
                    </div>
                </div>
            `;
        }
        container.innerHTML = html;
    }

    /**
     * Render Food Expense Spotlight Section
     */
    renderFoodSpotlight(containerId, foodSummary) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const { foodTransactions, foodTotal } = foodSummary;
        const formattedTotal = window.currency.format(foodTotal);

        if (foodTransactions.length === 0) {
            container.innerHTML = `
                <div class="glass-card p-4 rounded-2xl text-center">
                    <span class="text-3xl block mb-2">🍽️</span>
                    <h4 class="font-semibold text-neutral-200">No Food Expenses Logged</h4>
                    <p class="text-xs text-neutral-400 mt-1">Log meals, cafes, dining, and snacks to see your food expenditure spotlight.</p>
                </div>
            `;
            return;
        }

        // Group by payee / merchant
        const payeeTotals = {};
        for (const tx of foodTransactions) {
            const payee = tx.payee || 'Unspecified Food';
            payeeTotals[payee] = (payeeTotals[payee] || 0) + tx.convertedAmount;
        }
        const topPayee = Object.entries(payeeTotals).sort((a, b) => b[1] - a[1])[0];

        let txListHTML = '';
        for (const tx of foodTransactions.slice(0, 5)) {
            const dateStr = new Date(tx.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const timeStr = new Date(tx.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
            const amountFormatted = window.currency.format(tx.convertedAmount);
            const origFormatted = tx.originalCurrency !== window.currency.getBaseCurrency() 
                ? `<span class="text-[10px] text-neutral-400 block">(${window.currency.format(tx.amount, tx.originalCurrency)})</span>` 
                : '';

            txListHTML += `
                <div class="flex items-center justify-between py-2.5 border-b border-white/5 last:border-0">
                    <div class="flex items-center gap-3">
                        <div class="w-9 h-9 rounded-xl bg-red-500/10 flex items-center justify-center text-lg">
                            🍽️
                        </div>
                        <div>
                            <div class="font-medium text-sm text-neutral-100">${tx.payee || 'Food Outing'}</div>
                            <div class="text-xs text-neutral-400 flex items-center gap-1">
                                <span>${dateStr}, ${timeStr}</span>
                                <span>•</span>
                                <span class="px-1.5 py-0.5 rounded text-[10px] bg-neutral-800 text-neutral-300">${tx.paymentMethod || 'Cash'}</span>
                                ${tx.receiptId ? '<span class="text-[10px] text-blue-400">📎 Receipt</span>' : ''}
                            </div>
                        </div>
                    </div>
                    <div class="text-right">
                        <div class="font-semibold text-sm text-red-400">-${amountFormatted}</div>
                        ${origFormatted}
                    </div>
                </div>
            `;
        }

        container.innerHTML = `
            <div class="glass-card p-4 rounded-2xl mb-4 border border-red-500/20 bg-gradient-to-br from-red-500/10 via-transparent to-transparent">
                <div class="flex justify-between items-start mb-2">
                    <div>
                        <span class="text-xs uppercase tracking-wider font-semibold text-red-400 flex items-center gap-1">
                            <span>🍽️</span> Food & Dining Total
                        </span>
                        <div class="text-2xl font-bold text-white mt-1">${formattedTotal}</div>
                    </div>
                    <div class="text-right text-xs">
                        <span class="text-neutral-400 block">${foodTransactions.length} Transactions</span>
                        ${topPayee ? `<span class="text-red-300/80 text-[11px] block mt-0.5">Top: ${topPayee[0]}</span>` : ''}
                    </div>
                </div>
            </div>

            <div class="glass-card p-4 rounded-2xl">
                <div class="flex justify-between items-center mb-3">
                    <h4 class="font-semibold text-sm text-neutral-200">Recent Food Outings</h4>
                    <span class="text-xs text-neutral-400">Who, When & How</span>
                </div>
                <div class="divide-y divide-white/5">
                    ${txListHTML}
                </div>
            </div>
        `;
    }
}

window.analytics = new AnalyticsEngine();
