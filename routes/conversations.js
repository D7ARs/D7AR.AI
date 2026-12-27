import express from 'express';
import { db } from '../services/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const items = db.listConversations(req.user.id);
  res.json({ conversations: items });
});

router.post('/', (req, res) => {
  const { title, toolId } = req.body || {};
  const conv = db.createConversation(req.user.id, title || 'محادثة جديدة', toolId || 'chat');
  res.status(201).json({ conversation: conv });
});

router.patch('/:id', (req, res) => {
  const { title, messages } = req.body || {};
  const patch = {};
  if (typeof title === 'string') patch.title = title.trim();
  if (Array.isArray(messages)) patch.messages = messages;
  const updated = db.updateConversation(req.user.id, req.params.id, patch);
  if (!updated) return res.status(404).json({ error: 'Conversation not found.' });
  res.json({ conversation: updated });
});

router.delete('/:id', (req, res) => {
  const ok = db.deleteConversation(req.user.id, req.params.id);
  if (!ok) return res.status(404).json({ error: 'Conversation not found.' });
  res.json({ ok: true });
});

router.delete('/', (req, res) => {
  db.clearConversations(req.user.id);
  res.json({ ok: true });
});

export default router;
