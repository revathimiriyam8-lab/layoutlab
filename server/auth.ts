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
