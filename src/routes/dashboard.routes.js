const express = require('express');
const db = require('../db/schema');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard/summary
router.get('/summary', authenticate, (req, res) => {
  const income = db.prepare(
    "SELECT COALESCE(SUM(amount),0) as total FROM financial_records WHERE type='income' AND is_deleted=0"
  ).get().total;

  const expenses = db.prepare(
    "SELECT COALESCE(SUM(amount),0) as total FROM financial_records WHERE type='expense' AND is_deleted=0"
  ).get().total;

  const byCategory = db.prepare(
    `SELECT category, type, COALESCE(SUM(amount),0) as total
     FROM financial_records WHERE is_deleted=0
     GROUP BY category, type ORDER BY total DESC`
  ).all();

  const recent = db.prepare(
    `SELECT r.*, u.name as created_by_name FROM financial_records r
     JOIN users u ON r.created_by = u.id
     WHERE r.is_deleted=0 ORDER BY r.created_at DESC LIMIT 5`
  ).all();

  res.json({
    total_income: income,
    total_expenses: expenses,
    net_balance: income - expenses,
    by_category: byCategory,
    recent_activity: recent,
  });
});

// GET /api/dashboard/monthly-trends
router.get('/monthly-trends', authenticate, (req, res) => {
  const trends = db.prepare(
    `SELECT strftime('%Y-%m', date) as month, type, COALESCE(SUM(amount),0) as total
     FROM financial_records WHERE is_deleted=0
     GROUP BY month, type ORDER BY month DESC LIMIT 24`
  ).all();
  res.json(trends);
});

// GET /api/dashboard/weekly-trends
router.get('/weekly-trends', authenticate, (req, res) => {
  const trends = db.prepare(
    `SELECT strftime('%Y-W%W', date) as week, type, COALESCE(SUM(amount),0) as total
     FROM financial_records WHERE is_deleted=0
     GROUP BY week, type ORDER BY week DESC LIMIT 12`
  ).all();
  res.json(trends);
});

module.exports = router;