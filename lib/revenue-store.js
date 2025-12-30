import { Storage } from './storage';

const REVENUE_KEY = 'sa_revenue_transactions';
const DEALS_KEY = 'sa_brand_deals';

export const RevenueStore = {
    getTransactions() {
        if (typeof window === 'undefined') return [];
        return Storage.get(REVENUE_KEY, []);
    },

    addTransaction(transaction) {
        if (typeof window === 'undefined') return;
        const transactions = this.getTransactions();
        const newTransaction = {
            ...transaction,
            id: Date.now().toString(),
            createdAt: new Date().toISOString()
        };
        transactions.push(newTransaction);
        Storage.set(REVENUE_KEY, transactions);
    },

    deleteTransaction(id) {
        if (typeof window === 'undefined') return;
        const transactions = this.getTransactions();
        const filtered = transactions.filter(t => t.id !== id);
        Storage.set(REVENUE_KEY, filtered);
    },

    getDeals() {
        if (typeof window === 'undefined') return [];
        return Storage.get(DEALS_KEY, []);
    },

    addDeal(deal) {
        if (typeof window === 'undefined') return;
        const deals = this.getDeals();
        const newDeal = {
            ...deal,
            id: Date.now().toString(),
            createdAt: new Date().toISOString()
        };
        deals.push(newDeal);
        Storage.set(DEALS_KEY, deals);
    },

    updateDeal(id, updatedDeal) {
        if (typeof window === 'undefined') return;
        const deals = this.getDeals();
        const index = deals.findIndex(d => d.id === id);
        if (index !== -1) {
            deals[index] = { ...deals[index], ...updatedDeal };
            Storage.set(DEALS_KEY, deals);
        }
    },

    deleteDeal(id) {
        if (typeof window === 'undefined') return;
        const deals = this.getDeals();
        const filtered = deals.filter(d => d.id !== id);
        Storage.set(DEALS_KEY, filtered);
    },

    getStats() {
        if (typeof window === 'undefined') return { total: 0, monthly: 0, recurring: 0 };

        const transactions = this.getTransactions();
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        let total = 0;
        let monthly = 0;
        let recurring = 0;

        transactions.forEach(t => {
            const amount = Number(t.amount) || 0;
            total += amount;

            const tDate = new Date(t.date);
            if (tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear) {
                monthly += amount;
            }

            if (t.type === 'recurring') {
                recurring += amount;
            }
        });

        return { total, monthly, recurring };
    }
};
