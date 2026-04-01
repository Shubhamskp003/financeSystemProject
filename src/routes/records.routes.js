const express = require('express');
const { z } = require('zod');
const db = require('../db/schema');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

const router = express.Router();

const recordSchema = z.object({
  amount: z.number().positive(),
  type: z.enum(['income', 'expense']),
  category: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  notes: z.string().optional(),
});

// GET /api/records — viewer, analyst, admin
router.get('/', authenticate, (req, res) => {
  const { type, category, from, to, page = 1, limit = 10 } = req.query;
  const conditions = ['is_deleted = 0'];
  const params = [];

  if (type)     { conditions.push('type = ?');      params.push(type); }
  if (category) { conditions.push('category = ?');  params.push(category); }
  if (from)     { conditions.push('date >= ?');      params.push(from); }
  if (to)       { conditions.push('date <= ?');      params.push(to); }

  const offset = (Number(page) - 1) * Number(limit);
  const where = conditions.join(' AND ');

  const records = db.prepare(
    `SELECT r.*, u.name as created_by_name FROM financial_records r
     JOIN users u ON r.created_by = u.id
     WHERE ${where} ORDER BY date DESC LIMIT ? OFFSET ?`
  ).all(...params, Number(limit), offset);

  const total = db.prepare(
    `SELECT COUNT(*) as count FROM financial_records WHERE ${where}`
  ).get(...params).count;

  res.json({ records, total, page: Number(page), limit: Number(limit) });
});

// GET /api/records/:id
router.get('/:id', authenticate, (req, res) => {
  const record = db.prepare(
    'SELECT * FROM financial_records WHERE id = ? AND is_deleted = 0'
  ).get(req.params.id);
  if (!record) return res.status(404).json({ error: 'Record not found' });
  res.json(record);
});

// POST /api/records — analyst, admin
router.post('/', authenticate, requireRole('analyst', 'admin'), (req, res) => {
  const result = recordSchema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ error: result.error.flatten() });

  const { amount, type, category, date, notes } = result.data;
  const info = db.prepare(
    'INSERT INTO financial_records (amount, type, category, date, notes, created_by) VALUES (?,?,?,?,?,?)'
  ).run(amount, type, category, date, notes || null, req.user.id);

  res.status(201).json({ message: 'Record created', id: info.lastInsertRowid });
});

// PUT /api/records/:id — analyst, admin
router.put('/:id', authenticate, requireRole('analyst', 'admin'), (req, res) => {
  const result = recordSchema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ error: result.error.flatten() });

  const { amount, type, category, date, notes } = result.data;
  const record = db.prepare(
    'SELECT * FROM financial_records WHERE id = ? AND is_deleted = 0'
  ).get(req.params.id);
  if (!record) return res.status(404).json({ error: 'Record not found' });

  db.prepare(
    `UPDATE financial_records SET amount=?, type=?, category=?, date=?, notes=?,
     updated_at=datetime('now') WHERE id=?`
  ).run(amount, type, category, date, notes || null, req.params.id);

  res.json({ message: 'Record updated' });
});

// DELETE /api/records/:id — admin only (soft delete)
router.delete('/:id', authenticate, requireRole('admin'), (req, res) => {
  const record = db.prepare(
    'SELECT * FROM financial_records WHERE id = ? AND is_deleted = 0'
  ).get(req.params.id);
  if (!record) return res.status(404).json({ error: 'Record not found' });

  db.prepare(
    `UPDATE financial_records SET is_deleted=1, updated_at=datetime('now') WHERE id=?`
  ).run(req.params.id);

  res.json({ message: 'Record deleted' });
});

module.exports = router;