/**
 * SideForge — Rock-Solid Application Controller
 * Instant touch responsiveness, infallible event delegation, zero-crash architecture
 */

class AppController {
    constructor() {
        this.currentView = 'home';
        this.categories = [];
        this.currentPeriod = 'thisMonth';
        this.txFilterType = 'all';
        this.searchQuery = '';
        this.pendingReceipt = null;
        this.selectedTxId = null;
    }

    init() {
        console.log('SideForge AppController initializing...');

        // 1. BIND ALL UI EVENTS IMMEDIATELY (SYNCHRONOUS)
        // Must run first before any async I/O so buttons are never dead!
        this.bindEvents();

        // 2. Initialize background services asynchronously
        this.initAsyncServices();
    }

    async initAsyncServices() {
        try {
            await window.db.init();
            await window.currency.init();
            await window.db.seedDefaultsIfEmpty();
            this.categories = await window.db.getCategories();

            this.populateCategoryDropdowns();
            this.populateCurrencySelect();

            // Refresh data on current view
            await this.refreshHomeView();
        } catch (err) {
            console.error('Async init error (graceful fallback active):', err);
            // Even if anything fails, render with available data
            await this.refreshHomeView();
        }
    }

    triggerHaptic() {
        try {
            if (navigator.vibrate) navigator.vibrate(10);
        } catch (e) {}
    }

    bindEvents() {
        // --- 1. ROBUST GLOBAL EVENT DELEGATION FOR ALL CLICKS & TOUCHES ---
        const handleInteraction = async (e) => {
            const target = e.target;

            // Nav Item Switcher
            const navBtn = target.closest('.nav-item');
            if (navBtn) {
                const view = navBtn.getAttribute('data-view');
                if (view) {
                    this.switchView(view);
                    return;
                }
            }

            // Center Nav Add Button
            if (target.closest('#navCenterAddBtn')) {
                this.switchView('add');
                return;
            }

            // Back to Home buttons
            if (target.closest('.btn-back-home')) {
                this.switchView('home');
                return;
            }

            // Home View Details -> Food Screen
            if (target.closest('#btnHomeViewFood')) {
                this.switchView('food');
                return;
            }

            // Dashboard Period Switcher (Month | Last | All)
            const dashPeriod = target.closest('.dash-period-btn');
            if (dashPeriod) {
                document.querySelectorAll('.dash-period-btn').forEach(b => b.classList.remove('active'));
                dashPeriod.classList.add('active');
                this.currentPeriod = dashPeriod.getAttribute('data-period') || 'thisMonth';
                this.triggerHaptic();
                this.refreshHomeView();
                return;
            }

            // Food Period Switcher
            const foodPeriod = target.closest('.food-period-btn');
            if (foodPeriod) {
                document.querySelectorAll('.food-period-btn').forEach(b => b.classList.remove('active'));
                foodPeriod.classList.add('active');
                this.currentPeriod = foodPeriod.getAttribute('data-period') || 'thisMonth';
                this.triggerHaptic();
                this.refreshFoodView();
                return;
            }

            // Analytics Period Switcher
            const analyticsPeriod = target.closest('.analytics-period-btn');
            if (analyticsPeriod) {
                document.querySelectorAll('.analytics-period-btn').forEach(b => b.classList.remove('active'));
                analyticsPeriod.classList.add('active');
                this.currentPeriod = analyticsPeriod.getAttribute('data-period') || 'thisMonth';
                this.triggerHaptic();
                this.refreshAnalyticsView();
                return;
            }

            // Filter Chips (All, Income, Expenses, Food)
            const chip = target.closest('.filter-chip');
            if (chip) {
                document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                this.txFilterType = chip.getAttribute('data-type') || 'all';
                this.triggerHaptic();
                this.renderGroupedTransactions();
                return;
            }

            // Quick Add Food Entry button
            if (target.closest('#btnQuickAddFood')) {
                this.switchView('add');
                this.setAddType('expense');
                const catSelect = document.getElementById('addCategory');
                if (catSelect) catSelect.value = 'food';
                return;
            }

            // Filters Modal
            if (target.closest('#btnOpenFiltersModal')) {
                document.getElementById('modalSearchFilters')?.classList.remove('hidden');
                return;
            }
            if (target.closest('#btnCloseFilterModal')) {
                document.getElementById('modalSearchFilters')?.classList.add('hidden');
                return;
            }

            // Lightbox Close
            if (target.closest('#closeReceiptPreviewBtn')) {
                window.receipts?.closePreview();
                return;
            }

            // Transaction Detail Row Click (Opens Detail Modal)
            const txRow = target.closest('.tx-row[data-tx-id]');
            if (txRow && !target.closest('.cursor-pointer-receipt')) {
                const txId = txRow.getAttribute('data-tx-id');
                if (txId) {
                    this.showTxDetailModal(txId);
                    return;
                }
            }

            // Attached Receipt Click in Detail Modal
            if (target.closest('#btnViewAttachedReceipt')) {
                if (this.selectedTxId) {
                    const tx = await window.db.getTransactionById(this.selectedTxId);
                    if (tx && tx.receiptId) {
                        window.receipts?.openPreview(tx.receiptId);
                    }
                }
                return;
            }

            // Close Transaction Detail Modal
            if (target.closest('#btnCloseTxDetailModal') || target.closest('#btnCloseTxDetailBottom')) {
                this.closeTxDetailModal();
                return;
            }
        };

        // Attach to document body for immediate capture
        document.body.addEventListener('click', handleInteraction);

        // --- 2. SEARCH INPUT LISTENERS ---
        document.getElementById('homeSearchInput')?.addEventListener('input', (e) => {
            this.searchQuery = e.target.value.toLowerCase();
            this.renderHomeRecentList();
        });

        document.getElementById('txListSearchInput')?.addEventListener('input', (e) => {
            this.searchQuery = e.target.value.toLowerCase();
            this.renderGroupedTransactions();
        });

        // --- 3. ADD TRANSACTION: EXPENSE / INCOME TOGGLES ---
        document.getElementById('toggleAddExpense')?.addEventListener('click', () => this.setAddType('expense'));
        document.getElementById('toggleAddIncome')?.addEventListener('click', () => this.setAddType('income'));

        // Receipt Attachment File
        document.getElementById('addReceiptFile')?.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file && window.receipts) {
                this.pendingReceipt = await window.receipts.processFile(file);
                const status = document.getElementById('addReceiptStatus');
                const nameEl = document.getElementById('addReceiptFileName');
                if (status && nameEl) {
                    nameEl.textContent = this.pendingReceipt.fileName;
                    status.classList.remove('hidden');
                }
            }
        });

        // Add Transaction Submit
        document.getElementById('formAddTransaction')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.saveNewTransaction();
        });

        // Modal Filter Reset & Apply
        document.getElementById('btnResetFilters')?.addEventListener('click', () => {
            document.getElementById('modalFilterKeyword').value = '';
            document.getElementById('modalFilterCategory').value = 'all';
            document.getElementById('modalFilterPaymentMode').value = 'all';
            document.getElementById('modalFilterType').value = 'all';
            document.getElementById('modalSearchFilters')?.classList.add('hidden');
            this.renderGroupedTransactions();
        });

        document.getElementById('btnApplyFilters')?.addEventListener('click', () => {
            document.getElementById('modalSearchFilters')?.classList.add('hidden');
            this.renderGroupedTransactions();
        });

        // --- 4. MORE / SETTINGS ACTIONS ---
        document.getElementById('moreCurrencySelect')?.addEventListener('change', async (e) => {
            if (window.currency) await window.currency.setBaseCurrency(e.target.value);
            this.refreshCurrentView();
        });

        document.getElementById('btnMoreExportCSV')?.addEventListener('click', () => {
            window.security?.exportToCSV();
        });

        // Full JSON Backup Export
        document.getElementById('btnMoreExportJSON')?.addEventListener('click', async () => {
            try {
                this.triggerHaptic();
                await window.security?.exportFullJSONBackup();
                this.showToast('Vault Backup Exported', '#10B981');
            } catch (e) {
                this.showToast('Export failed', '#EF4444');
            }
        });

        // Full JSON Backup Restore
        const importFileInput = document.getElementById('inputImportBackupFile');
        document.getElementById('btnMoreImportJSON')?.addEventListener('click', () => {
            this.triggerHaptic();
            importFileInput?.click();
        });

        importFileInput?.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file && window.security) {
                try {
                    await window.security.importFullJSONBackup(file);
                    this.showToast('Vault Restored Successfully', '#10B981');
                    this.categories = await window.db.getCategories();
                    this.populateCategoryDropdowns();
                    this.populateCurrencySelect();
                    await this.refreshHomeView();
                } catch (err) {
                    this.showToast('Invalid backup file', '#EF4444');
                }
                e.target.value = '';
            }
        });

        // Demo Data Reload Modal
        document.getElementById('btnMoreResetDemo')?.addEventListener('click', () => {
            this.triggerHaptic();
            document.getElementById('modalResetDemoConfirm')?.classList.remove('hidden');
        });

        document.getElementById('btnCancelResetDemoNow')?.addEventListener('click', () => {
            this.triggerHaptic();
            document.getElementById('modalResetDemoConfirm')?.classList.add('hidden');
        });

        document.getElementById('btnConfirmResetDemoNow')?.addEventListener('click', async () => {
            this.triggerHaptic();
            document.getElementById('modalResetDemoConfirm')?.classList.add('hidden');
            if (window.db) {
                await window.db.seedSampleData();
            }
            this.showToast('Sample Demo Data Loaded', '#3B82F6');
            await this.refreshHomeView();
            this.switchView('home');
        });

        // Clear All Data Confirmation
        document.getElementById('btnClearAllData')?.addEventListener('click', () => {
            this.triggerHaptic();
            document.getElementById('modalClearDataConfirm')?.classList.remove('hidden');
        });

        document.getElementById('btnCancelClearNow')?.addEventListener('click', () => {
            this.triggerHaptic();
            document.getElementById('modalClearDataConfirm')?.classList.add('hidden');
        });

        document.getElementById('btnConfirmClearNow')?.addEventListener('click', async () => {
            this.triggerHaptic();
            document.getElementById('modalClearDataConfirm')?.classList.add('hidden');
            if (window.db) {
                await window.db.clearAllData();
            }
            this.showToast('All Vault Data Cleared', '#EF4444');
            await this.refreshHomeView();
            this.switchView('home');
        });

        // Delete Single Transaction Button inside Detail Modal
        document.getElementById('btnDeleteCurrentTx')?.addEventListener('click', async () => {
            if (this.selectedTxId && window.db) {
                this.triggerHaptic();
                await window.db.deleteTransaction(this.selectedTxId);
                this.closeTxDetailModal();
                this.showToast('Transaction Deleted', '#EF4444');
                this.refreshCurrentView();
            }
        });
    }

    // --- TRANSACTION DETAIL MODAL ---
    async showTxDetailModal(txId) {
        this.selectedTxId = txId;
        const tx = await window.db.getTransactionById(txId);
        if (!tx) return;

        this.triggerHaptic();

        const catMap = {};
        this.categories.forEach(c => catMap[c.id] = c);
        const cat = catMap[tx.category] || { name: tx.category || 'Other', icon: '🏷️' };

        const baseCurr = window.currency ? window.currency.getBaseCurrency() : 'INR';
        const formattedAmount = window.currency ? window.currency.format(tx.amount, baseCurr) : `₹${Number(tx.amount).toFixed(2)}`;
        const isExp = tx.type === 'expense';

        const modal = document.getElementById('modalTxDetail');
        const typeBadge = document.getElementById('txDetailTypeBadge');
        const amountEl = document.getElementById('txDetailAmount');
        const origAmountEl = document.getElementById('txDetailOrigAmount');
        const payeeEl = document.getElementById('txDetailPayee');
        const categoryEl = document.getElementById('txDetailCategory');
        const dateTimeEl = document.getElementById('txDetailDateTime');
        const paymentModeEl = document.getElementById('txDetailPaymentMode');
        const notesEl = document.getElementById('txDetailNotes');
        const notesRow = document.getElementById('txDetailNotesRow');
        const receiptRow = document.getElementById('txDetailReceiptRow');

        if (typeBadge) {
            typeBadge.textContent = isExp ? 'Expense' : 'Income';
            typeBadge.className = `text-xs font-semibold px-2.5 py-0.5 rounded-full inline-block mb-1 ${isExp ? 'text-red' : 'text-green'}`;
            typeBadge.style.backgroundColor = isExp ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.15)';
        }

        if (amountEl) {
            amountEl.textContent = `${isExp ? '-' : '+'}${formattedAmount}`;
            amountEl.className = `text-3xl font-bold ${isExp ? 'text-red' : 'text-green'}`;
        }

        if (origAmountEl) {
            if (tx.originalCurrency && tx.originalCurrency !== baseCurr) {
                origAmountEl.textContent = `Original: ${window.currency.format(tx.amount, tx.originalCurrency, true)}`;
                origAmountEl.classList.remove('hidden');
            } else {
                origAmountEl.classList.add('hidden');
            }
        }

        if (payeeEl) payeeEl.textContent = tx.payee || (isExp ? 'Expense' : 'Income Deposit');
        if (categoryEl) categoryEl.textContent = `${cat.icon} ${cat.name}`;

        if (dateTimeEl) {
            const d = new Date(tx.timestamp);
            dateTimeEl.textContent = `${d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })} at ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
        }

        if (paymentModeEl) paymentModeEl.textContent = tx.paymentMethod || 'Cash';

        if (notesRow && notesEl) {
            if (tx.notes && tx.notes.trim()) {
                notesEl.textContent = tx.notes.trim();
                notesRow.classList.remove('hidden');
            } else {
                notesRow.classList.add('hidden');
            }
        }

        if (receiptRow) {
            if (tx.receiptId) {
                receiptRow.classList.remove('hidden');
            } else {
                receiptRow.classList.add('hidden');
            }
        }

        modal?.classList.remove('hidden');
    }

    closeTxDetailModal() {
        document.getElementById('modalTxDetail')?.classList.add('hidden');
        this.selectedTxId = null;
    }

    showToast(message, bgColor = '#2563EB') {
        const toast = document.getElementById('appToast');
        const msgEl = document.getElementById('appToastMsg');
        if (!toast || !msgEl) return;

        msgEl.textContent = message;
        toast.style.backgroundColor = bgColor;
        toast.classList.remove('hidden');
        toast.style.opacity = '1';

        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.classList.add('hidden'), 260);
        }, 2200);
    }

    setAddType(type) {
        this.triggerHaptic();
        const toggleExp = document.getElementById('toggleAddExpense');
        const toggleInc = document.getElementById('toggleAddIncome');
        const submitBtn = document.getElementById('btnSubmitAdd');

        if (type === 'expense') {
            if (toggleExp) {
                toggleExp.style.backgroundColor = 'var(--color-red)';
                toggleExp.style.color = 'white';
                toggleExp.classList.add('active');
            }
            if (toggleInc) {
                toggleInc.style.backgroundColor = '#1e1e24';
                toggleInc.style.color = 'var(--text-secondary)';
                toggleInc.classList.remove('active');
            }
            if (submitBtn) {
                submitBtn.className = 'btn-danger mt-3';
                submitBtn.textContent = 'Save Transaction';
            }
            this.populateCategoryDropdowns('expense');
        } else {
            if (toggleInc) {
                toggleInc.style.backgroundColor = 'var(--color-green)';
                toggleInc.style.color = '#000000';
                toggleInc.classList.add('active');
            }
            if (toggleExp) {
                toggleExp.style.backgroundColor = '#1e1e24';
                toggleExp.style.color = 'var(--text-secondary)';
                toggleExp.classList.remove('active');
            }
            if (submitBtn) {
                submitBtn.className = 'btn-primary mt-3';
                submitBtn.style.backgroundColor = 'var(--color-green)';
                submitBtn.style.color = '#000000';
                submitBtn.textContent = 'Save Income';
            }
            this.populateCategoryDropdowns('income');
        }
    }

    switchView(viewName) {
        this.triggerHaptic();
        this.currentView = viewName;

        // Hide all views
        document.querySelectorAll('.app-view').forEach(v => v.classList.add('hidden'));

        // Show target view
        const target = document.getElementById(`view_${viewName}`);
        if (target) {
            target.classList.remove('hidden');
            target.classList.add('view-animate');
        }

        // Update Bottom Nav bar
        document.querySelectorAll('.bottom-nav-bar .nav-item').forEach(item => {
            const isMatch = item.getAttribute('data-view') === viewName;
            item.classList.toggle('active', isMatch);
        });

        window.scrollTo({ top: 0, behavior: 'instant' });
        this.refreshCurrentView();
    }

    refreshCurrentView() {
        if (this.currentView === 'home') this.refreshHomeView();
        else if (this.currentView === 'transactions') this.renderGroupedTransactions();
        else if (this.currentView === 'add') this.prepareAddView();
        else if (this.currentView === 'analytics') this.refreshAnalyticsView();
        else if (this.currentView === 'food') this.refreshFoodView();
    }

    populateCategoryDropdowns(type = 'expense') {
        const selects = [document.getElementById('addCategory'), document.getElementById('modalFilterCategory')];
        const cats = this.categories.length > 0 ? this.categories : [
            { id: 'food', name: 'Food & Dining', icon: '🍽️', type: 'expense' },
            { id: 'groceries', name: 'Groceries', icon: '🛒', type: 'expense' },
            { id: 'transport', name: 'Transport', icon: '🚕', type: 'expense' },
            { id: 'shopping', name: 'Shopping', icon: '🛍️', type: 'expense' },
            { id: 'bills', name: 'Bills & Utilities', icon: '💡', type: 'expense' },
            { id: 'salary', name: 'Salary', icon: '💰', type: 'income' },
            { id: 'freelance', name: 'Freelance Work', icon: '💻', type: 'income' },
            { id: 'other', name: 'Other', icon: '🏷️', type: 'expense' }
        ];

        selects.forEach(select => {
            if (!select) return;
            const isModal = select.id === 'modalFilterCategory';
            select.innerHTML = isModal ? '<option value="all">All Categories</option>' : '';

            const filtered = isModal ? cats : cats.filter(c => c.type === type || !c.type);
            filtered.forEach(cat => {
                const opt = document.createElement('option');
                opt.value = cat.id;
                opt.textContent = `${cat.icon} ${cat.name}`;
                select.appendChild(opt);
            });
        });
    }

    populateCurrencySelect() {
        const select = document.getElementById('moreCurrencySelect');
        if (select && window.currency) select.value = window.currency.getBaseCurrency();
    }

    // --- HOME VIEW ---
    async refreshHomeView() {
        try {
            const summary = window.analytics ? await window.analytics.getSummary(this.currentPeriod) : { netSavings: 0, totalIncome: 0, totalExpense: 0, foodTotal: 0 };
            const baseCurr = window.currency ? window.currency.getBaseCurrency() : 'INR';
            const fmt = (v) => window.currency ? window.currency.format(v, baseCurr) : `₹${Number(v).toFixed(2)}`;

            const netEl = document.getElementById('homeNetBalance');
            const incEl = document.getElementById('homeTotalIncome');
            const expEl = document.getElementById('homeTotalExpense');
            const foodEl = document.getElementById('homeFoodTotal');

            if (netEl) netEl.textContent = fmt(summary.netSavings);
            if (incEl) incEl.textContent = fmt(summary.totalIncome);
            if (expEl) expEl.textContent = fmt(summary.totalExpense);
            if (foodEl) foodEl.textContent = fmt(summary.foodTotal || 0);

            await this.renderHomeRecentList();
        } catch (e) {
            console.error('Home refresh error:', e);
        }
    }

    async renderHomeRecentList() {
        const container = document.getElementById('homeRecentTxList');
        if (!container) return;

        let allTx = window.db ? await window.db.getAllTransactions() : [];
        allTx.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        if (this.searchQuery) {
            allTx = allTx.filter(t => 
                (t.payee && t.payee.toLowerCase().includes(this.searchQuery)) ||
                (t.notes && t.notes.toLowerCase().includes(this.searchQuery)) ||
                (t.category && t.category.toLowerCase().includes(this.searchQuery))
            );
        }

        if (allTx.length === 0) {
            container.innerHTML = `<div class="py-8 text-center text-xs text-muted">No transactions found.</div>`;
            return;
        }

        const catMap = {};
        this.categories.forEach(c => catMap[c.id] = c);
        const baseCurr = window.currency ? window.currency.getBaseCurrency() : 'INR';
        const fmt = (v) => window.currency ? window.currency.format(v, baseCurr) : `₹${Number(v).toFixed(2)}`;

        let html = '';
        for (const tx of allTx.slice(0, 10)) {
            const cat = catMap[tx.category] || { name: tx.category || 'Other', icon: '🏷️' };
            const isExp = tx.type === 'expense';
            const formatted = fmt(tx.amount);

            html += `
                <div class="tx-row cursor-pointer" data-tx-id="${tx.id}">
                    <div class="flex items-center gap-3">
                        <div class="tx-icon-box">${cat.icon}</div>
                        <div>
                            <div class="text-sm font-semibold text-white">${tx.payee || cat.name}</div>
                            <div class="text-[11px] text-muted flex items-center gap-2 mt-0.5">
                                <span>${cat.name}</span>
                                <span class="px-1.5 py-0.2 rounded text-[10px] bg-white/10 text-secondary">${tx.paymentMethod || 'Cash'}</span>
                                ${tx.receiptId ? '<span class="text-blue text-[10px]">📎</span>' : ''}
                            </div>
                        </div>
                    </div>
                    <div class="text-right">
                        <div class="text-sm font-bold ${isExp ? 'text-red' : 'text-green'}">
                            ${isExp ? '-' : '+'}${formatted}
                        </div>
                    </div>
                </div>
            `;
        }

        container.innerHTML = html;
    }

    // --- TRANSACTIONS LIST SCREEN ---
    async renderGroupedTransactions() {
        const container = document.getElementById('fullTransactionsGroupedList');
        if (!container) return;

        let allTx = window.db ? await window.db.getAllTransactions() : [];
        allTx.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        if (this.txFilterType === 'income') allTx = allTx.filter(t => t.type === 'income');
        else if (this.txFilterType === 'expense') allTx = allTx.filter(t => t.type === 'expense');
        else if (this.txFilterType === 'food') allTx = allTx.filter(t => t.category === 'food');

        if (this.searchQuery) {
            allTx = allTx.filter(t => 
                (t.payee && t.payee.toLowerCase().includes(this.searchQuery)) ||
                (t.notes && t.notes.toLowerCase().includes(this.searchQuery)) ||
                (t.category && t.category.toLowerCase().includes(this.searchQuery))
            );
        }

        if (allTx.length === 0) {
            container.innerHTML = `<div class="ui-card py-12 text-center text-xs text-muted">No transactions matching filters.</div>`;
            return;
        }

        const groups = {};
        allTx.forEach(tx => {
            const date = new Date(tx.timestamp);
            const todayStr = new Date().toDateString();
            const yest = new Date(Date.now() - 86400000).toDateString();
            const txDateStr = date.toDateString();

            let label = date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
            if (txDateStr === todayStr) label = `Today - ${label}`;
            else if (txDateStr === yest) label = `Yesterday - ${label}`;

            if (!groups[label]) groups[label] = [];
            groups[label].push(tx);
        });

        const catMap = {};
        this.categories.forEach(c => catMap[c.id] = c);
        const baseCurr = window.currency ? window.currency.getBaseCurrency() : 'INR';
        const fmt = (v) => window.currency ? window.currency.format(v, baseCurr) : `₹${Number(v).toFixed(2)}`;

        let html = '';
        for (const [dateLabel, txList] of Object.entries(groups)) {
            html += `
                <div class="mb-4">
                    <div class="text-xs font-semibold text-secondary mb-2 px-1">${dateLabel}</div>
                    <div class="ui-card p-3">
            `;

            for (const tx of txList) {
                const cat = catMap[tx.category] || { name: tx.category || 'Other', icon: '🏷️' };
                const isExp = tx.type === 'expense';
                const formatted = fmt(tx.amount);
                const receiptTag = tx.receiptId ? ` <span class="text-[11px] text-blue cursor-pointer-receipt" onclick="event.stopPropagation(); window.receipts?.openPreview('${tx.receiptId}')">📎</span>` : '';

                html += `
                    <div class="tx-row cursor-pointer" data-tx-id="${tx.id}">
                        <div class="flex items-center gap-3">
                            <div class="tx-icon-box">${cat.icon}</div>
                            <div>
                                <div class="text-sm font-semibold text-white flex items-center">${tx.payee || cat.name}${receiptTag}</div>
                                <div class="text-[11px] text-muted flex items-center gap-2 mt-0.5">
                                    <span>${cat.name}</span>
                                    <span class="px-1.5 py-0.2 rounded text-[10px] bg-white/10 text-secondary">${tx.paymentMethod || 'Cash'}</span>
                                </div>
                            </div>
                        </div>
                        <div class="text-right">
                            <div class="text-sm font-bold ${isExp ? 'text-red' : 'text-green'}">
                                ${isExp ? '-' : '+'}${formatted}
                            </div>
                        </div>
                    </div>
                `;
            }

            html += `
                    </div>
                </div>
            `;
        }

        container.innerHTML = html;
    }

    // --- ADD VIEW ---
    prepareAddView() {
        document.getElementById('formAddTransaction')?.reset();
        const dateInput = document.getElementById('addDate');
        if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
        document.getElementById('addReceiptStatus')?.classList.add('hidden');
        this.pendingReceipt = null;
        this.setAddType('expense');
    }

    async saveNewTransaction() {
        const amount = parseFloat(document.getElementById('addAmount').value);
        if (isNaN(amount) || amount <= 0) {
            this.showToast('Please enter a valid amount', '#EF4444');
            return;
        }

        const isExpense = document.getElementById('toggleAddExpense')?.classList.contains('active');
        const type = isExpense ? 'expense' : 'income';
        const category = document.getElementById('addCategory').value;
        const payee = document.getElementById('addPayee').value.trim();
        const dateVal = document.getElementById('addDate').value;
        const paymentMode = document.getElementById('addPaymentMode').value;
        const notes = document.getElementById('addNotes').value.trim();

        let receiptId = null;
        if (this.pendingReceipt && window.db) {
            await window.db.saveReceipt(this.pendingReceipt);
            receiptId = this.pendingReceipt.id;
        }

        const timestamp = dateVal ? new Date(dateVal).toISOString() : new Date().toISOString();

        const tx = {
            type,
            amount,
            originalCurrency: window.currency ? window.currency.getBaseCurrency() : 'INR',
            category,
            payee: payee || (category === 'food' ? 'Food & Dining' : (type === 'income' ? 'Income Deposit' : 'Expense')),
            paymentMethod: paymentMode,
            timestamp,
            receiptId,
            notes
        };

        if (window.db) await window.db.addTransaction(tx);
        this.triggerHaptic();
        this.showToast(isExpense ? 'Expense Recorded' : 'Income Recorded', isExpense ? '#EF4444' : '#10B981');
        this.switchView('home');
    }

    // --- FOOD & DINING VIEW ---
    async refreshFoodView() {
        const summary = window.analytics ? await window.analytics.getSummary(this.currentPeriod) : { foodTotal: 0, foodTransactions: [] };
        const baseCurr = window.currency ? window.currency.getBaseCurrency() : 'INR';
        const fmt = (v) => window.currency ? window.currency.format(v, baseCurr) : `₹${Number(v).toFixed(2)}`;

        const totalEl = document.getElementById('foodPeriodTotal');
        if (totalEl) totalEl.textContent = fmt(summary.foodTotal || 0);

        const listContainer = document.getElementById('foodEntriesList');
        if (!listContainer) return;

        const foodTxs = summary.foodTransactions || [];
        if (foodTxs.length === 0) {
            listContainer.innerHTML = `
                <div class="py-8 text-center text-xs text-muted">
                    No food entries yet.<br>Start adding your food expenses!
                </div>
            `;
            return;
        }

        let html = '';
        for (const tx of foodTxs.slice(0, 10)) {
            const dateStr = new Date(tx.timestamp).toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
            html += `
                <div class="tx-row cursor-pointer" data-tx-id="${tx.id}">
                    <div class="flex items-center gap-3">
                        <div class="tx-icon-box">🍽️</div>
                        <div>
                            <div class="text-sm font-semibold text-white">${tx.payee}</div>
                            <div class="text-[11px] text-muted">${dateStr} • ${tx.paymentMethod || 'Cash'}</div>
                        </div>
                    </div>
                    <div class="text-sm font-bold text-red">
                        -${fmt(tx.amount)}
                    </div>
                </div>
            `;
        }
        listContainer.innerHTML = html;
    }

    // --- ANALYTICS VIEW ---
    async refreshAnalyticsView() {
        const summary = window.analytics ? await window.analytics.getSummary(this.currentPeriod) : { totalExpense: 0, categoryTotals: {} };
        const baseCurr = window.currency ? window.currency.getBaseCurrency() : 'INR';
        const fmt = (v) => window.currency ? window.currency.format(v, baseCurr) : `₹${Number(v).toFixed(2)}`;

        const expEl = document.getElementById('analyticsTotalExpense');
        if (expEl) expEl.textContent = fmt(summary.totalExpense);

        const catMap = {};
        this.categories.forEach(c => catMap[c.id] = c);

        const legendItems = window.analytics ? window.analytics.renderDonutChart('analyticsDonut', summary.categoryTotals, catMap) : [];
        const listContainer = document.getElementById('analyticsCategoriesList');
        if (listContainer) {
            if (!legendItems || legendItems.length === 0) {
                listContainer.innerHTML = `<div class="py-6 text-center text-xs text-muted">No transactions found for this period.</div>`;
            } else {
                listContainer.innerHTML = legendItems.map(item => `
                    <div class="flex items-center justify-between py-2 border-b last:border-0" style="border-color: rgba(255,255,255,0.05);">
                        <span class="flex items-center gap-2 text-xs">
                            <span class="w-2.5 h-2.5 rounded-full" style="background-color: ${item.color}"></span>
                            <span class="text-white">${item.icon} ${item.name}</span>
                        </span>
                        <span class="text-xs font-bold text-secondary">${fmt(item.amount)} (${item.percentage}%)</span>
                    </div>
                `).join('');
            }
        }
    }
}

// Instantiate and initialize immediately
window.app = new AppController();
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.app.init());
} else {
    window.app.init();
}
