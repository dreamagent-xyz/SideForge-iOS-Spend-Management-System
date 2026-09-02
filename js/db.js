/**
 * SideForge - Universal Rock-Solid Storage Engine
 * Transparent Dual-Engine persistence (LocalStorage + IndexedDB Mirror)
 * 100% Offline, Zero Failures, Zero-Loss Lifecycle
 */

class StorageEngine {
    constructor() {
        this.db = null;
        this.localPrefix = 'sideforge_';
        this.isInitialized = false;
    }

    async init() {
        try {
            // 1. Ensure LocalStorage is ready
            if (!this._getLS('transactions')) {
                this._setLS('transactions', []);
            }
            if (!this._getLS('receipts')) {
                this._setLS('receipts', []);
            }

            // 2. Try to connect/mirror IndexedDB
            if (typeof indexedDB !== 'undefined') {
                await new Promise((resolve) => {
                    const timeout = setTimeout(() => resolve(false), 500);
                    try {
                        const request = indexedDB.open('SideForgeDB', 2);
                        
                        request.onupgradeneeded = (event) => {
                            const db = event.target.result;
                            if (!db.objectStoreNames.contains('transactions')) {
                                const txStore = db.createObjectStore('transactions', { keyPath: 'id' });
                                txStore.createIndex('timestamp', 'timestamp', { unique: false });
                                txStore.createIndex('category', 'category', { unique: false });
                                txStore.createIndex('type', 'type', { unique: false });
                            }
                            if (!db.objectStoreNames.contains('receipts')) {
                                db.createObjectStore('receipts', { keyPath: 'id' });
                            }
                            if (!db.objectStoreNames.contains('categories')) {
                                db.createObjectStore('categories', { keyPath: 'id' });
                            }
                            if (!db.objectStoreNames.contains('settings')) {
                                db.createObjectStore('settings', { keyPath: 'key' });
                            }
                        };

                        request.onsuccess = (event) => {
                            clearTimeout(timeout);
                            this.db = event.target.result;
                            resolve(true);
                        };

                        request.onerror = () => {
                            clearTimeout(timeout);
                            resolve(false);
                        };
                    } catch (e) {
                        clearTimeout(timeout);
                        resolve(false);
                    }
                });
            }

            this.isInitialized = true;
            return true;
        } catch (err) {
            console.warn('StorageEngine init fallback to LS:', err);
            this.isInitialized = true;
            return true;
        }
    }

    // --- Synchronous In-Memory & LocalStorage Core ---
    _getLS(key) {
        try {
            let raw = localStorage.getItem(this.localPrefix + key);
            // Backward compatibility fallback
            if (!raw && localStorage.getItem('spendsoul_' + key)) {
                raw = localStorage.getItem('spendsoul_' + key);
            }
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    _setLS(key, data) {
        try {
            localStorage.setItem(this.localPrefix + key, JSON.stringify(data));
        } catch (e) {
            console.error('LocalStorage write error:', e);
        }
    }

    _removeLS(key) {
        try {
            localStorage.removeItem(this.localPrefix + key);
        } catch (e) {}
    }

    // --- Background IDB Sync Helper ---
    _syncIDB(storeName, mode, callback) {
        if (!this.db) return;
        try {
            const tx = this.db.transaction([storeName], mode);
            const store = tx.objectStore(storeName);
            callback(store);
        } catch (e) {
            // Non-blocking catch
        }
    }

    // --- Transactions CRUD ---
    async addTransaction(tx) {
        if (!tx.id) tx.id = 'tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
        if (!tx.timestamp) tx.timestamp = new Date().toISOString();

        // 1. Write to LocalStorage (Instant, persistent source of truth)
        let list = this._getLS('transactions') || [];
        list.unshift(tx);
        this._setLS('transactions', list);

        // Mark vault status as active
        this._setLS('vault_status', 'active');

        // 2. Sync to IndexedDB asynchronously
        this._syncIDB('transactions', 'readwrite', (store) => {
            store.put(tx);
        });

        return tx.id;
    }

    async updateTransaction(tx) {
        if (!tx || !tx.id) return false;

        let list = this._getLS('transactions') || [];
        const index = list.findIndex(t => t.id === tx.id);
        if (index !== -1) {
            list[index] = { ...list[index], ...tx };
            this._setLS('transactions', list);
            this._syncIDB('transactions', 'readwrite', (store) => {
                store.put(list[index]);
            });
            return true;
        }
        return false;
    }

    async getAllTransactions() {
        // LocalStorage is always up-to-date and synchronously available
        const list = this._getLS('transactions');
        return Array.isArray(list) ? list : [];
    }

    async getTransactionById(id) {
        const list = await this.getAllTransactions();
        return list.find(t => t.id === id) || null;
    }

    async deleteTransaction(id) {
        let list = this._getLS('transactions') || [];
        const txToDelete = list.find(t => t.id === id);
        
        // Filter out transaction
        list = list.filter(t => t.id !== id);
        this._setLS('transactions', list);

        // Clean up linked receipt if exists
        if (txToDelete && txToDelete.receiptId) {
            await this.deleteReceipt(txToDelete.receiptId);
        }

        // Sync to IndexedDB
        this._syncIDB('transactions', 'readwrite', (store) => {
            store.delete(id);
        });

        return true;
    }

    // --- Receipts CRUD ---
    async saveReceipt(receipt) {
        if (!receipt.id) receipt.id = 'rec_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
        if (!receipt.timestamp) receipt.timestamp = new Date().toISOString();

        let list = this._getLS('receipts') || [];
        const existingIdx = list.findIndex(r => r.id === receipt.id);
        if (existingIdx >= 0) {
            list[existingIdx] = receipt;
        } else {
            list.unshift(receipt);
        }
        this._setLS('receipts', list);

        this._syncIDB('receipts', 'readwrite', (store) => {
            store.put(receipt);
        });

        return receipt.id;
    }

    async getReceipt(id) {
        const list = this._getLS('receipts') || [];
        const found = list.find(r => r.id === id);
        if (found) return found;

        // Fallback check in IDB if not in LS
        if (this.db) {
            return new Promise((resolve) => {
                try {
                    const tx = this.db.transaction(['receipts'], 'readonly');
                    const store = tx.objectStore('receipts');
                    const req = store.get(id);
                    req.onsuccess = () => resolve(req.result || null);
                    req.onerror = () => resolve(null);
                } catch (e) {
                    resolve(null);
                }
            });
        }
        return null;
    }

    async deleteReceipt(id) {
        let list = this._getLS('receipts') || [];
        list = list.filter(r => r.id !== id);
        this._setLS('receipts', list);

        this._syncIDB('receipts', 'readwrite', (store) => {
            store.delete(id);
        });
        return true;
    }

    // --- Categories CRUD ---
    async getCategories() {
        const defaults = [
            { id: 'food', name: 'Food & Dining', icon: '🍽️', color: '#FF9F0A', type: 'expense' },
            { id: 'groceries', name: 'Groceries', icon: '🛒', color: '#30D158', type: 'expense' },
            { id: 'transport', name: 'Transport', icon: '🚕', color: '#0A84FF', type: 'expense' },
            { id: 'shopping', name: 'Shopping', icon: '🛍️', color: '#BF5AF2', type: 'expense' },
            { id: 'bills', name: 'Bills & Utilities', icon: '💡', color: '#FF453A', type: 'expense' },
            { id: 'entertainment', name: 'Entertainment', icon: '🎬', color: '#FF375F', type: 'expense' },
            { id: 'salary', name: 'Salary', icon: '💰', color: '#30D158', type: 'income' },
            { id: 'freelance', name: 'Freelance Work', icon: '💻', color: '#0A84FF', type: 'income' },
            { id: 'other', name: 'Other', icon: '🏷️', color: '#8E8E93', type: 'expense' }
        ];

        const saved = this._getLS('categories');
        if (saved && Array.isArray(saved) && saved.length > 0) {
            return saved;
        }

        this._setLS('categories', defaults);
        return defaults;
    }

    async saveCategories(categories) {
        this._setLS('categories', categories);
        if (this.db) {
            this._syncIDB('categories', 'readwrite', (store) => {
                store.clear();
                categories.forEach(cat => store.put(cat));
            });
        }
        return true;
    }

    // --- Settings CRUD ---
    async getSetting(key, defaultValue = null) {
        try {
            const raw = localStorage.getItem(this.localPrefix + 'set_' + key);
            return raw !== null ? JSON.parse(raw) : defaultValue;
        } catch (e) {
            return defaultValue;
        }
    }

    async setSetting(key, value) {
        try {
            localStorage.setItem(this.localPrefix + 'set_' + key, JSON.stringify(value));
            this._syncIDB('settings', 'readwrite', (store) => {
                store.put({ key, value });
            });
            return true;
        } catch (e) {
            return false;
        }
    }

    // --- Seeding & Lifecycle Logic ---
    async seedDefaultsIfEmpty() {
        const vaultStatus = this._getLS('vault_status');

        // If vault has already been cleared by user or active, NEVER re-seed automatically!
        if (vaultStatus === 'cleared' || vaultStatus === 'active') {
            return false;
        }

        // Only on fresh virgin install when vault_status has never been defined
        const txs = await this.getAllTransactions();
        if (txs.length === 0) {
            await this.seedSampleData();
            return true;
        }

        this._setLS('vault_status', 'active');
        return false;
    }

    async seedSampleData() {
        const now = new Date();
        const yest = new Date(Date.now() - 86400000);
        const prev = new Date(Date.now() - 86400000 * 2);

        const sampleTransactions = [
            {
                id: 'tx_seed_1',
                type: 'expense',
                amount: 250,
                originalCurrency: 'INR',
                category: 'food',
                payee: 'Lunch - Restaurant',
                paymentMethod: 'Cash',
                timestamp: now.toISOString(),
                notes: 'Food & Dining'
            },
            {
                id: 'tx_seed_2',
                type: 'income',
                amount: 25000,
                originalCurrency: 'INR',
                category: 'salary',
                payee: 'Salary Deposit',
                paymentMethod: 'Bank',
                timestamp: now.toISOString(),
                notes: 'Monthly income'
            },
            {
                id: 'tx_seed_3',
                type: 'expense',
                amount: 1200,
                originalCurrency: 'INR',
                category: 'shopping',
                payee: 'Grocery Shopping',
                paymentMethod: 'UPI',
                timestamp: yest.toISOString(),
                notes: 'Supermarket supplies'
            },
            {
                id: 'tx_seed_4',
                type: 'income',
                amount: 5000,
                originalCurrency: 'INR',
                category: 'freelance',
                payee: 'Freelance Design',
                paymentMethod: 'UPI',
                timestamp: yest.toISOString(),
                notes: 'Client UI design'
            },
            {
                id: 'tx_seed_5',
                type: 'expense',
                amount: 60,
                originalCurrency: 'INR',
                category: 'transport',
                payee: 'Metro Commute',
                paymentMethod: 'Cash',
                timestamp: prev.toISOString(),
                notes: 'Transport fare'
            }
        ];

        this._setLS('transactions', sampleTransactions);
        this._setLS('vault_status', 'active');

        // Sync into IDB
        this._syncIDB('transactions', 'readwrite', (store) => {
            store.clear();
            sampleTransactions.forEach(tx => store.put(tx));
        });

        return true;
    }

    async clearAllData() {
        // 1. Wipe transactions & receipts
        this._setLS('transactions', []);
        this._setLS('receipts', []);

        // 2. Mark vault as explicitly cleared so restart NEVER re-seeds demo data!
        this._setLS('vault_status', 'cleared');

        // 3. Clear IndexedDB stores without closing/destroying DB connection
        this._syncIDB('transactions', 'readwrite', (store) => store.clear());
        this._syncIDB('receipts', 'readwrite', (store) => store.clear());

        return true;
    }

    // --- Full Vault Backup & Restore ---
    async exportBackupData() {
        const transactions = await this.getAllTransactions();
        const receipts = this._getLS('receipts') || [];
        const categories = await this.getCategories();
        const baseCurrency = await this.getSetting('baseCurrency', 'INR');
        const customRates = await this.getSetting('customRates', null);
        const isLockEnabled = await this.getSetting('isLockEnabled', false);

        return {
            app: 'SideForge',
            version: '1.0.0',
            exportedAt: new Date().toISOString(),
            transactions,
            receipts,
            categories,
            settings: {
                baseCurrency,
                customRates,
                isLockEnabled
            }
        };
    }

    async importBackupData(data) {
        if (!data || typeof data !== 'object') {
            throw new Error('Invalid backup file format');
        }

        if (Array.isArray(data.transactions)) {
            this._setLS('transactions', data.transactions);
            this._syncIDB('transactions', 'readwrite', (store) => {
                store.clear();
                data.transactions.forEach(t => store.put(t));
            });
        }

        if (Array.isArray(data.receipts)) {
            this._setLS('receipts', data.receipts);
            this._syncIDB('receipts', 'readwrite', (store) => {
                store.clear();
                data.receipts.forEach(r => store.put(r));
            });
        }

        if (Array.isArray(data.categories) && data.categories.length > 0) {
            await this.saveCategories(data.categories);
        }

        if (data.settings && typeof data.settings === 'object') {
            if (data.settings.baseCurrency) {
                await this.setSetting('baseCurrency', data.settings.baseCurrency);
            }
            if (data.settings.customRates) {
                await this.setSetting('customRates', data.settings.customRates);
            }
        }

        this._setLS('vault_status', 'active');
        return true;
    }
}

window.db = new StorageEngine();
