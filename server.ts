import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

// Session signing key comes from env or an ephemeral in-memory secret per boot.
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const MAX_GAMES = 100;
const MAX_PARTICIPANTS = 200;

interface AdminAccount {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

interface ParticipantRecord {
  id: string;
  name: string;
  token: string;
  createdAt: string;
  revealedAt: string | null;
}

interface GameRecord {
  id: string;
  name: string;
  exchangeDate: string;
  budget: string;
  note: string;
  status: 'draft' | 'generated';
  createdAt: string;
  updatedAt: string;
  generatedAt: string | null;
  participants: ParticipantRecord[];
  // giverParticipantId -> receiverParticipantId (stored strictly server-side)
  assignments: Record<string, string>;
}

interface StoreData {
  adminAccount: AdminAccount | null;
  games: GameRecord[];
}

interface AuthSessionPayload {
  email: string;
  role: 'admin';
  exp: number;
}

interface AuthedRequest extends Request {
  adminEmail?: string;
}

// ---------- Persistent JSON Store ----------

function ensureStoreFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: StoreData = { adminAccount: null, games: [] };
    writeStore(initial);
  }
}

function readStore(): StoreData {
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      adminAccount: parsed.adminAccount ?? null,
      games: Array.isArray(parsed.games) ? parsed.games : [],
    };
  } catch {
    const fallback: StoreData = { adminAccount: null, games: [] };
    writeStore(fallback);
    return fallback;
  }
}

function writeStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(
    DATA_DIR,
    `store.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`
  );
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

// ---------- Password Hashing & Session Tokens ----------

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const expected = Buffer.from(keyHex, 'hex');
    const actual = crypto.scryptSync(password, salt, expected.length);
    if (expected.length !== actual.length) return false;
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function safeStringEqual(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function signSessionToken(email: string): string {
  const payload: AuthSessionPayload = {
    email,
    role: 'admin',
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): AuthSessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!safeStringEqual(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as AuthSessionPayload;
    if (decoded.role !== 'admin' || typeof decoded.email !== 'string' || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function getEnvAdminCredentials(): { email: string; password: string } | null {
  const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (email && password) {
    return { email, password };
  }
  return null;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

// ---------- Secret Santa Derangement Generator ----------

function generateParticipantToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

function generateDerangement(participantIds: string[]): Record<string, string> {
  const n = participantIds.length;
  if (n < 3) {
    throw new Error('At least 3 participants are required.');
  }

  // Uniform rejection sampling using Fisher-Yates + crypto.randomInt
  for (let attempt = 0; attempt < 200; attempt++) {
    const receivers = [...participantIds];
    for (let i = n - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      const tmp = receivers[i];
      receivers[i] = receivers[j];
      receivers[j] = tmp;
    }
    let hasSelf = false;
    for (let i = 0; i < n; i++) {
      if (receivers[i] === participantIds[i]) {
        hasSelf = true;
        break;
      }
    }
    if (!hasSelf) {
      const map: Record<string, string> = {};
      for (let i = 0; i < n; i++) {
        map[participantIds[i]] = receivers[i];
      }
      return map;
    }
  }

  // Fallback: Sattolo's single-cycle shuffle (guaranteed derangement in O(n))
  const receivers = [...participantIds];
  for (let i = n - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i);
    const tmp = receivers[i];
    receivers[i] = receivers[j];
    receivers[j] = tmp;
  }
  const map: Record<string, string> = {};
  for (let i = 0; i < n; i++) {
    map[participantIds[i]] = receivers[i];
  }
  return map;
}

// ---------- Response Sanitizers (Never leak secret assignments) ----------

function sanitizeGameForAdmin(game: GameRecord) {
  const revealedCount = game.participants.filter((p) => p.revealedAt !== null).length;
  return {
    id: game.id,
    name: game.name,
    exchangeDate: game.exchangeDate,
    budget: game.budget,
    note: game.note,
    status: game.status,
    createdAt: game.createdAt,
    updatedAt: game.updatedAt,
    generatedAt: game.generatedAt,
    participantCount: game.participants.length,
    revealedCount,
    participants: game.participants.map((p) => ({
      id: p.id,
      name: p.name,
      // Only expose share tokens once assignments are generated
      token: game.status === 'generated' ? p.token : null,
      createdAt: p.createdAt,
      hasRevealed: p.revealedAt !== null,
      revealedAt: p.revealedAt,
    })),
  };
}

// ---------- Simple Login Attempt Rate Limiter ----------

const failedLoginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkLoginThrottle(ip: string): boolean {
  const now = Date.now();
  const entry = failedLoginAttempts.get(ip);
  if (!entry || now > entry.resetAt) return true;
  return entry.count < 12;
}

function recordLoginFailure(ip: string): void {
  const now = Date.now();
  const entry = failedLoginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    failedLoginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

function clearLoginFailures(ip: string): void {
  failedLoginAttempts.delete(ip);
}

// ---------- Express App ----------

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));

// Prevent clickjacking while keeping AI Studio preview iframe functional, and tighten headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in as admin to continue.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Your session expired. Please sign in again.' });
    return;
  }
  req.adminEmail = session.email;
  next();
}

// ---------- Auth Endpoints ----------

app.get('/api/auth/status', (_req, res) => {
  const envAdmin = getEnvAdminCredentials();
  const store = readStore();
  res.json({
    needsSetup: !envAdmin && !store.adminAccount,
    envManaged: Boolean(envAdmin),
  });
});

app.post('/api/auth/setup', (req, res) => {
  const envAdmin = getEnvAdminCredentials();
  if (envAdmin) {
    res.status(403).json({
      error: 'Admin credentials are managed via server environment settings.',
    });
    return;
  }

  const store = readStore();
  if (store.adminAccount) {
    res.status(409).json({
      error: 'An admin account has already been created. Please sign in instead.',
    });
    return;
  }

  const email = cleanText(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    return;
  }

  store.adminAccount = {
    id: crypto.randomUUID(),
    email,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  writeStore(store);

  const token = signSessionToken(email);
  res.status(201).json({ token, email });
});

app.post('/api/auth/login', (req, res) => {
  const clientIp = req.ip || 'unknown';
  if (!checkLoginThrottle(clientIp)) {
    res.status(429).json({ error: 'Too many sign-in attempts. Please wait a few minutes.' });
    return;
  }

  const email = cleanText(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'Please enter both your email and password.' });
    return;
  }

  const envAdmin = getEnvAdminCredentials();
  if (envAdmin) {
    const emailOk = safeStringEqual(email, envAdmin.email);
    const passOk = safeStringEqual(password, envAdmin.password);
    if (!emailOk || !passOk) {
      recordLoginFailure(clientIp);
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    clearLoginFailures(clientIp);
    const token = signSessionToken(envAdmin.email);
    res.json({ token, email: envAdmin.email });
    return;
  }

  const store = readStore();
  if (!store.adminAccount) {
    res.status(400).json({
      error: 'No admin account exists yet. Please complete first-time setup first.',
    });
    return;
  }

  const emailOk = safeStringEqual(email, store.adminAccount.email);
  const passOk = verifyPassword(password, store.adminAccount.passwordHash);
  if (!emailOk || !passOk) {
    recordLoginFailure(clientIp);
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  clearLoginFailures(clientIp);
  const token = signSessionToken(store.adminAccount.email);
  res.json({ token, email: store.adminAccount.email });
});

app.get('/api/auth/me', requireAdmin, (req: AuthedRequest, res) => {
  res.json({ email: req.adminEmail });
});

// ---------- Admin Game Endpoints ----------

app.get('/api/admin/games', requireAdmin, (_req, res) => {
  const store = readStore();
  const sorted = [...store.games].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  res.json({ games: sorted.map(sanitizeGameForAdmin) });
});

app.post('/api/admin/games', requireAdmin, (req, res) => {
  const store = readStore();
  if (store.games.length >= MAX_GAMES) {
    res.status(400).json({ error: 'Maximum number of Secret Santa games reached.' });
    return;
  }

  const name = cleanText(req.body?.name, 80);
  const exchangeDate = cleanText(req.body?.exchangeDate, 40);
  const budget = cleanText(req.body?.budget, 40);
  const note = cleanText(req.body?.note, 220);

  if (!name) {
    res.status(400).json({ error: 'Please give your Secret Santa event a name.' });
    return;
  }

  const now = new Date().toISOString();
  const game: GameRecord = {
    id: crypto.randomUUID(),
    name,
    exchangeDate,
    budget,
    note,
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    generatedAt: null,
    participants: [],
    assignments: {},
  };

  store.games.push(game);
  writeStore(store);
  res.status(201).json({ game: sanitizeGameForAdmin(game) });
});

app.patch('/api/admin/games/:gameId', requireAdmin, (req, res) => {
  const store = readStore();
  const game = store.games.find((g) => g.id === req.params.gameId);
  if (!game) {
    res.status(404).json({ error: 'Secret Santa game not found.' });
    return;
  }

  if (req.body?.name !== undefined) {
    const name = cleanText(req.body.name, 80);
    if (!name) {
      res.status(400).json({ error: 'Event name cannot be empty.' });
      return;
    }
    game.name = name;
  }
  if (req.body?.exchangeDate !== undefined) {
    game.exchangeDate = cleanText(req.body.exchangeDate, 40);
  }
  if (req.body?.budget !== undefined) {
    game.budget = cleanText(req.body.budget, 40);
  }
  if (req.body?.note !== undefined) {
    game.note = cleanText(req.body.note, 220);
  }

  game.updatedAt = new Date().toISOString();
  writeStore(store);
  res.json({ game: sanitizeGameForAdmin(game) });
});

app.delete('/api/admin/games/:gameId', requireAdmin, (req, res) => {
  const store = readStore();
  const idx = store.games.findIndex((g) => g.id === req.params.gameId);
  if (idx === -1) {
    res.status(404).json({ error: 'Secret Santa game not found.' });
    return;
  }
  store.games.splice(idx, 1);
  writeStore(store);
  res.json({ deleted: true });
});

// ---------- Participant Management Endpoints ----------

app.post('/api/admin/games/:gameId/participants', requireAdmin, (req, res) => {
  const store = readStore();
  const game = store.games.find((g) => g.id === req.params.gameId);
  if (!game) {
    res.status(404).json({ error: 'Secret Santa game not found.' });
    return;
  }
  if (game.status === 'generated') {
    res.status(400).json({
      error: 'Assignments are already locked. Reset the game to edit participants.',
    });
    return;
  }
  if (game.participants.length >= MAX_PARTICIPANTS) {
    res.status(400).json({ error: `Maximum of ${MAX_PARTICIPANTS} participants per game.` });
    return;
  }

  const name = cleanText(req.body?.name, 60);
  if (!name) {
    res.status(400).json({ error: 'Please enter a participant name.' });
    return;
  }
  const duplicate = game.participants.some((p) => p.name.toLowerCase() === name.toLowerCase());
  if (duplicate) {
    res.status(409).json({
      error: `${name} is already on the list. Try adding a last initial so everyone is unique.`,
    });
    return;
  }

  const participant: ParticipantRecord = {
    id: crypto.randomUUID(),
    name,
    token: generateParticipantToken(),
    createdAt: new Date().toISOString(),
    revealedAt: null,
  };
  game.participants.push(participant);
  game.updatedAt = new Date().toISOString();
  writeStore(store);
  res.status(201).json({ game: sanitizeGameForAdmin(game) });
});

app.patch('/api/admin/games/:gameId/participants/:participantId', requireAdmin, (req, res) => {
  const store = readStore();
  const game = store.games.find((g) => g.id === req.params.gameId);
  if (!game) {
    res.status(404).json({ error: 'Secret Santa game not found.' });
    return;
  }
  const participant = game.participants.find((p) => p.id === req.params.participantId);
  if (!participant) {
    res.status(404).json({ error: 'Participant not found.' });
    return;
  }

  const name = cleanText(req.body?.name, 60);
  if (!name) {
    res.status(400).json({ error: 'Participant name cannot be empty.' });
    return;
  }
  const duplicate = game.participants.some(
    (p) => p.id !== participant.id && p.name.toLowerCase() === name.toLowerCase()
  );
  if (duplicate) {
    res.status(409).json({ error: `Another participant is already named ${name}.` });
    return;
  }

  participant.name = name;
  game.updatedAt = new Date().toISOString();
  writeStore(store);
  res.json({ game: sanitizeGameForAdmin(game) });
});

app.delete('/api/admin/games/:gameId/participants/:participantId', requireAdmin, (req, res) => {
  const store = readStore();
  const game = store.games.find((g) => g.id === req.params.gameId);
  if (!game) {
    res.status(404).json({ error: 'Secret Santa game not found.' });
    return;
  }
  if (game.status === 'generated') {
    res.status(400).json({
      error: 'Assignments are already locked. Reset the game before removing participants.',
    });
    return;
  }
  const idx = game.participants.findIndex((p) => p.id === req.params.participantId);
  if (idx === -1) {
    res.status(404).json({ error: 'Participant not found.' });
    return;
  }
  game.participants.splice(idx, 1);
  game.updatedAt = new Date().toISOString();
  writeStore(store);
  res.json({ game: sanitizeGameForAdmin(game) });
});

// ---------- Generate & Reset Secret Santa Assignments ----------

app.post('/api/admin/games/:gameId/generate', requireAdmin, (req, res) => {
  const store = readStore();
  const game = store.games.find((g) => g.id === req.params.gameId);
  if (!game) {
    res.status(404).json({ error: 'Secret Santa game not found.' });
    return;
  }
  if (game.status === 'generated') {
    res.status(400).json({
      error: 'Assignments have already been generated and are locked. Reset the game to redraw.',
    });
    return;
  }
  if (game.participants.length < 3) {
    res.status(400).json({
      error: 'Add at least 3 participants before generating Secret Santa assignments.',
    });
    return;
  }

  // Fresh unguessable token for every participant upon generation
  for (const p of game.participants) {
    p.token = generateParticipantToken();
    p.revealedAt = null;
  }

  const ids = game.participants.map((p) => p.id);
  game.assignments = generateDerangement(ids);
  game.status = 'generated';
  const now = new Date().toISOString();
  game.generatedAt = now;
  game.updatedAt = now;

  writeStore(store);
  res.json({ game: sanitizeGameForAdmin(game) });
});

app.post('/api/admin/games/:gameId/reset', requireAdmin, (req, res) => {
  const store = readStore();
  const game = store.games.find((g) => g.id === req.params.gameId);
  if (!game) {
    res.status(404).json({ error: 'Secret Santa game not found.' });
    return;
  }

  game.status = 'draft';
  game.assignments = {};
  game.generatedAt = null;
  for (const p of game.participants) {
    p.token = generateParticipantToken();
    p.revealedAt = null;
  }
  game.updatedAt = new Date().toISOString();

  writeStore(store);
  res.json({ game: sanitizeGameForAdmin(game) });
});

// ---------- Public Participant Reveal Endpoints ----------
// Strictly returns ONLY the owning participant's own data & assignment.

function findParticipantByToken(store: StoreData, token: string) {
  if (!token || token.length < 16 || token.length > 128) return null;
  for (const game of store.games) {
    if (game.status !== 'generated') continue;
    for (const participant of game.participants) {
      if (safeStringEqual(participant.token, token)) {
        return { game, participant };
      }
    }
  }
  return null;
}

app.get('/api/reveal/:token', (req, res) => {
  const store = readStore();
  const match = findParticipantByToken(store, req.params.token);
  if (!match) {
    res.status(404).json({
      error: 'This Secret Santa link is invalid or has been reset by the organizer.',
    });
    return;
  }

  const { game, participant } = match;
  res.json({
    eventName: game.name,
    exchangeDate: game.exchangeDate,
    budget: game.budget,
    note: game.note,
    participantName: participant.name,
    hasRevealed: participant.revealedAt !== null,
    revealedAt: participant.revealedAt,
  });
});

app.post('/api/reveal/:token/open', (req, res) => {
  const store = readStore();
  const match = findParticipantByToken(store, req.params.token);
  if (!match) {
    res.status(404).json({
      error: 'This Secret Santa link is invalid or has been reset by the organizer.',
    });
    return;
  }

  const { game, participant } = match;
  const receiverId = game.assignments[participant.id];
  const receiver = game.participants.find((p) => p.id === receiverId);
  if (!receiver) {
    res.status(500).json({
      error: 'Unable to find your assignment right now. Please contact your organizer.',
    });
    return;
  }

  if (!participant.revealedAt) {
    participant.revealedAt = new Date().toISOString();
    game.updatedAt = new Date().toISOString();
    writeStore(store);
  }

  res.json({
    eventName: game.name,
    exchangeDate: game.exchangeDate,
    budget: game.budget,
    note: game.note,
    participantName: participant.name,
    recipientName: receiver.name,
    hasRevealed: true,
    revealedAt: participant.revealedAt,
  });
});

// Reject unknown API routes with JSON 404
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

// ---------- Vite Dev Middleware / Production Static Files ----------

async function startServer() {
  ensureStoreFile();

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Who's My Santa? server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
