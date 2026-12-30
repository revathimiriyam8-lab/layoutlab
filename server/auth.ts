import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { readJsonFile, STORE_FILES, writeJsonFile } from './store';
import type { UserProfile } from '../src/types';

export interface StoredUser extends UserProfile {
  passwordHash: string;
  passwordSalt: string;
}

export interface StoredSession {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export const SESSION_COOKIE_NAME = 'll_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function parseCookies(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = decodeURIComponent(part.slice(idx + 1).trim());
    out[key] = value;
  }
  return out;
}

export function toPublicUser(user: StoredUser): UserProfile {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    studioName: user.studioName,
    isGuest: user.isGuest,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();

  const sessions = readJsonFile<StoredSession[]>(STORE_FILES.sessions, []);
  const pruned = sessions.filter((s) => new Date(s.expiresAt).getTime() > Date.now());
  pruned.push({
    tokenHash,
    userId,
    createdAt: now.toISOString(),
    expiresAt,
  });
  await writeJsonFile(STORE_FILES.sessions, pruned);
  return token;
}

export async function revokeSession(token: string): Promise<void> {
  const tokenHash = hashSessionToken(token);
  const sessions = readJsonFile<StoredSession[]>(STORE_FILES.sessions, []);
  const remaining = sessions.filter((s) => s.tokenHash !== tokenHash);
  await writeJsonFile(STORE_FILES.sessions, remaining);
}

export function emitSessionCookie(res: Response, token: string): void {
  const maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000);
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${maxAgeSeconds}`
  );
}

export function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`
  );
}

export interface AuthedRequest extends Request {
  user?: UserProfile;
  sessionToken?: string;
}

export function verifyCsrfOnMutation(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }
  const requestedWith = req.get('X-Requested-With');
  if (requestedWith === 'LayoutLab') {
    return next();
  }
  const origin = req.get('Origin');
  const host = req.get('X-Forwarded-Host') || req.get('Host');
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        return next();
      }
    } catch {
      res.status(403).json({ error: 'Request origin could not be verified.' });
      return;
    }
  }
  const fetchSite = req.get('Sec-Fetch-Site');
  if (!origin && (!fetchSite || fetchSite === 'same-origin' || fetchSite === 'none')) {
    return next();
  }
  res.status(403).json({ error: 'Cross origin request blocked. Reload the page and try again.' });
}

export function attachOptionalUser(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const cookies = parseCookies(req.headers.cookie);
  const bearer = req.get('Authorization')?.replace(/^Bearer\s+/i, '').trim();
  const token = bearer || cookies[SESSION_COOKIE_NAME];

  if (!token) {
    return next();
  }

  const tokenHash = hashSessionToken(token);
  const sessions = readJsonFile<StoredSession[]>(STORE_FILES.sessions, []);
  const session = sessions.find(
    (s) => s.tokenHash === tokenHash && new Date(s.expiresAt).getTime() > Date.now()
  );

  if (!session) {
    return next();
  }

  const users = readJsonFile<StoredUser[]>(STORE_FILES.users, []);
  const user = users.find((u) => u.id === session.userId);
  if (user) {
    req.user = toPublicUser(user);
    req.sessionToken = token;
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Please sign in to access your LayoutLab workspace.' });
    return;
  }
  next();
}
