const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const Order = require('../models/Order');
const auth = require('../middleware/auth');

// Get analytics data
router.get('/revenue', auth, async (req, res) => {
    try {
        const { period = 'daily' } = req.query;
        
        const now = new Date();
        let startDate;
        
        switch(period) {
            case 'daily':
                startDate = new Date(now.setHours(0, 0, 0, 0));
                break;
            case 'weekly':
                startDate = new Date(now.setDate(now.getDate() - 7));
                break;
            case 'monthly':
                startDate = new Date(now.setMonth(now.getMonth() - 1));
                break;
            case 'yearly':
                startDate = new Date(now.setFullYear(now.getFullYear() - 1));
                break;
            default:
                startDate = new Date(now.setHours(0, 0, 0, 0));
        }
        
        // Get all transactions in the period for this company
        const transactions = await Transaction.find({
            companyId: req.companyId,
            createdAt: { $gte: startDate }
        });
        
        // Get all closed orders in the period and sum their travel expenses for this company
        const closedOrders = await Order.find({
            companyId: req.companyId,
            status: 'closed',
            closedAt: { $gte: startDate }
        });
        
        const travelExpenses = closedOrders.reduce((sum, order) => {
            return sum + (order.travelExpenses || 0);
        }, 0);
        
        // Calculate revenue and expenses
        let revenue = 0;
        let shopExpenses = 0;
        let salaryExpenses = 0;
        
        transactions.forEach(transaction => {
            if (transaction.type === 'pay' && transaction.customerId) {
                // Customer paid us - this is revenue
                revenue += transaction.amount;
            } else if (transaction.type === 'receive' && !transaction.customerId) {
                // Shop expenses (not customer credit) - this is expense
                shopExpenses += transaction.amount;
            } else if (transaction.type === 'salary') {
                salaryExpenses += transaction.amount;
            }
        });
        
        // Total expenses = shop expenses + travel expenses (customer credit is NOT an expense)
        const expenses = shopExpenses + travelExpenses;
        const netProfit = revenue - expenses - salaryExpenses;
        
        res.json({
            period,
            revenue,
            expenses,
            shopExpenses,
            travelExpenses,
            salaryExpenses,
            netProfit,
            totalTransactions: transactions.length
        });
        
    } catch (err) {
        console.error('Error fetching analytics:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
