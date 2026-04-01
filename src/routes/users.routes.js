const express = require('express');
const { z } = require('zod');
const db = require('../db/schema');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

const router = express.Router();

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  role: z.enum(['viewer', 'analyst', 'admin']).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

// GET /api/users — admin only
router.get('/', authenticate, requireRole('admin'), (req, res) => {
  const users = db.prepare(
    'SELECT id, name, email, role, status, created_at FROM users'
  ).all();
  res.json(users);
});

// GET /api/users/:id — admin only
router.get('/:id', authenticate, requireRole('admin'), (req, res) => {
  const user = db.prepare(
    'SELECT id, name, email, role, status, created_at FROM users WHERE id = ?'
  ).get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// PATCH /api/users/:id — admin only
router.patch('/:id', authenticate, requireRole('admin'), (req, res) => {
  const result = updateSchema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ error: result.error.flatten() });

  const { name, role, status } = result.data;
  const fields = [];
  const values = [];

  if (name)   { fields.push('name = ?');   values.push(name); }
  if (role)   { fields.push('role = ?');   values.push(role); }
  if (status) { fields.push('status = ?'); values.push(status); }

  if (fields.length === 0) return res.status(400).json({ error: 'Nothing to update' });

  values.push(req.params.id);
  db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  res.json({ message: 'User updated' });
});
// GET /api/users/me — any logged in user
router.get('/me', authenticate, (req, res) => {
  const user = db.prepare(
    'SELECT id, name, email, role, status, created_at FROM users WHERE id = ?'
  ).get(req.user.id);
  res.json(user);
});
module.exports = router;