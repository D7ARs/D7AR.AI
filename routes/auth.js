import express from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../services/db.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = express.Router();

function sanitizeUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    avatarUrl: user.avatarUrl || '',
    preferences: user.preferences,
    createdAt: user.createdAt
  };
}

router.post('/register', async (req, res) => {
  const { username, email, password } = req.body || {};
  if (!username || !email || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'Username, valid email, and password (min 6 chars) are required.' });
  }
  if (db.findUserByEmail(email)) {
    return res.status(409).json({ error: 'Email is already registered.' });
  }
  const passwordHash = await bcrypt.hash(String(password), 12);
  const user = db.createUser({ username: String(username), email: String(email), passwordHash });
  const token = signToken(user);
  return res.status(201).json({ token, user: sanitizeUser(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const user = db.findUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }
  const ok = await bcrypt.compare(String(password), user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }
  const token = signToken(user);
  return res.json({ token, user: sanitizeUser(user) });
});

router.get('/me', requireAuth, (req, res) => {
  const user = db.findUserById(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  return res.json({ user: sanitizeUser(user) });
});

router.patch('/me', requireAuth, (req, res) => {
  const { username, avatarUrl, preferences } = req.body || {};
  const patch = {};
  if (typeof username === 'string' && username.trim()) patch.username = username.trim();
  if (typeof avatarUrl === 'string') patch.avatarUrl = avatarUrl.trim();
  if (preferences && typeof preferences === 'object') patch.preferences = preferences;

  const updated = db.updateUser(req.user.id, patch);
  if (!updated) return res.status(404).json({ error: 'User not found.' });
  return res.json({ user: sanitizeUser(updated) });
});

router.delete('/data', requireAuth, (req, res) => {
  db.deleteUserData(req.user.id);
  return res.json({ ok: true });
});

export default router;
