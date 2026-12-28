import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const dbPath = path.resolve(process.env.DB_PATH || './data/d7ar.db.json');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const defaultData = {
  users: [],
  conversations: [],
  videos: []
};

function readDb() {
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify(defaultData, null, 2), 'utf-8');
    return structuredClone(defaultData);
  }
  try {
    const raw = fs.readFileSync(dbPath, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
      videos: Array.isArray(parsed.videos) ? parsed.videos : []
    };
  } catch {
    return structuredClone(defaultData);
  }
}

function writeDb(data) {
  const tmp = `${dbPath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmp, dbPath);
}

export const db = {
  getUsers() {
    return readDb().users;
  },
  findUserByEmail(email) {
    const normalized = String(email || '').trim().toLowerCase();
    return readDb().users.find(u => u.email === normalized) || null;
  },
  findUserById(id) {
    return readDb().users.find(u => u.id === id) || null;
  },
  createUser({ username, email, passwordHash, avatarUrl = '' }) {
    const data = readDb();
    const user = {
      id: crypto.randomUUID(),
      username: username.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      avatarUrl,
      preferences: {
        language: 'ar',
        fontSize: 'md',
        animations: true,
        effects: true,
        sounds: false
      },
      createdAt: new Date().toISOString()
    };
    data.users.push(user);
    writeDb(data);
    return user;
  },
  updateUser(id, patch) {
    const data = readDb();
    const idx = data.users.findIndex(u => u.id === id);
    if (idx === -1) return null;
    data.users[idx] = {
      ...data.users[idx],
      ...patch,
      preferences: patch.preferences
        ? { ...data.users[idx].preferences, ...patch.preferences }
        : data.users[idx].preferences,
      updatedAt: new Date().toISOString()
    };
    writeDb(data);
    return data.users[idx];
  },
  deleteUserData(userId) {
    const data = readDb();
    data.conversations = data.conversations.filter(c => c.userId !== userId);
    data.videos = data.videos.filter(v => v.userId !== userId);
    writeDb(data);
  },
  listConversations(userId) {
    return readDb().conversations
      .filter(c => c.userId === userId)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  },
  getConversation(userId, convId) {
    return readDb().conversations.find(c => c.userId === userId && c.id === convId) || null;
  },
  createConversation(userId, title = 'محادثة جديدة', toolId = 'chat') {
    const data = readDb();
    const now = new Date().toISOString();
    const conv = {
      id: crypto.randomUUID(),
      userId,
      title,
      toolId,
      messages: [],
      createdAt: now,
      updatedAt: now
    };
    data.conversations.push(conv);
    writeDb(data);
    return conv;
  },
  updateConversation(userId, convId, patch) {
    const data = readDb();
    const idx = data.conversations.findIndex(c => c.userId === userId && c.id === convId);
    if (idx === -1) return null;
    data.conversations[idx] = {
      ...data.conversations[idx],
      ...patch,
      updatedAt: new Date().toISOString()
    };
    writeDb(data);
    return data.conversations[idx];
  },
  deleteConversation(userId, convId) {
    const data = readDb();
    const before = data.conversations.length;
    data.conversations = data.conversations.filter(c => !(c.userId === userId && c.id === convId));
    writeDb(data);
    return data.conversations.length < before;
  },
  clearConversations(userId) {
    const data = readDb();
    data.conversations = data.conversations.filter(c => c.userId !== userId);
    writeDb(data);
  },
  saveVideoJob(userId, job) {
    const data = readDb();
    const record = {
      id: job.id || crypto.randomUUID(),
      userId,
      ...job,
      createdAt: new Date().toISOString()
    };
    data.videos.unshift(record);
    writeDb(data);
    return record;
  },
  listVideos(userId) {
    return readDb().videos.filter(v => v.userId === userId);
  }
};
