import fs from 'fs';
import path from 'path';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
export const BACKUP_DIR = path.resolve(DATA_DIR, 'backups');

export function ensureDirectories() {
  for (const dir of [DATA_DIR, UPLOADS_DIR, BACKUP_DIR]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

export function resolveSafeFile(baseDir: string, filename: string): string {
  const cleaned = path.basename(filename);
  const resolved = path.resolve(baseDir, cleaned);
  if (!resolved.startsWith(baseDir + path.sep)) {
    throw new Error('Invalid file path');
  }
  return resolved;
}

const writeLocks = new Map<string, Promise<void>>();

export function readJsonFile<T>(filename: string, fallback: T): T {
  ensureDirectories();
  const filePath = resolveSafeFile(DATA_DIR, filename);
  const backupPath = resolveSafeFile(BACKUP_DIR, `${filename}.bak`);

  try {
    if (!fs.existsSync(filePath)) {
      writeJsonFileSync(filename, fallback);
      return fallback;
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) {
      throw new Error('Empty JSON file');
    }
    return JSON.parse(raw) as T;
  } catch {
    // Attempt automatic recovery from backup
    try {
      if (fs.existsSync(backupPath)) {
        const bakRaw = fs.readFileSync(backupPath, 'utf-8');
        const recovered = JSON.parse(bakRaw) as T;
        writeJsonFileSync(filename, recovered);
        return recovered;
      }
    } catch {
      // Fall through to fallback
    }
    writeJsonFileSync(filename, fallback);
    return fallback;
  }
}

export function writeJsonFileSync<T>(filename: string, data: T): void {
  ensureDirectories();
  const filePath = resolveSafeFile(DATA_DIR, filename);
  const backupPath = resolveSafeFile(BACKUP_DIR, `${filename}.bak`);
  const tmpPath = resolveSafeFile(DATA_DIR, `${filename}.${process.pid}.${Date.now()}.tmp`);

  const serialized = JSON.stringify(data, null, 2);

  if (fs.existsSync(filePath)) {
    try {
      fs.copyFileSync(filePath, backupPath);
    } catch {
      // Best-effort backup
    }
  }

  fs.writeFileSync(tmpPath, serialized, 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

export async function writeJsonFile<T>(filename: string, data: T): Promise<void> {
  const prev = writeLocks.get(filename) ?? Promise.resolve();
  const next = prev
    .catch(() => undefined)
    .then(() => {
      writeJsonFileSync(filename, data);
    });
  writeLocks.set(filename, next);
  await next;
}

export const STORE_FILES = {
  users: 'users.json',
  sessions: 'sessions.json',
  publications: 'publications.json',
  pages: 'pages.json',
  elements: 'elements.json',
  templates: 'templates.json',
  assets: 'assets.json',
  preferences: 'preferences.json',
  designSystems: 'design_systems.json',
  activity: 'activity.json',
} as const;
