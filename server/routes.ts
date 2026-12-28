import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type Router, type Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import {
  attachOptionalUser,
  clearSessionCookie,
  createSession,
  emitSessionCookie,
  hashPassword,
  requireAuth,
  revokeSession,
  toPublicUser,
  verifyCsrfOnMutation,
  verifyPassword,
  type AuthedRequest,
  type StoredUser,
} from './auth';
import { BUILT_IN_ASSETS, BUILT_IN_DESIGN_SYSTEM, BUILT_IN_TEMPLATES } from './seed';
import {
  ensureDirectories,
  readJsonFile,
  resolveSafeFile,
  STORE_FILES,
  UPLOADS_DIR,
  writeJsonFile,
} from './store';
import {
  DEFAULT_GRID,
  PAGE_FORMATS,
  type ActivityItem,
  type DesignSystem,
  type EditorialAsset,
  type EditorialElement,
  type EditorialPage,
  type Publication,
  type PublicationBundle,
  type PublicationTemplate,
  type UserPreferences,
} from '../src/types';

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function initSeedFiles(): void {
  ensureDirectories();
  const templates = readJsonFile<PublicationTemplate[]>(STORE_FILES.templates, []);
  if (templates.length === 0) {
    void writeJsonFile(STORE_FILES.templates, BUILT_IN_TEMPLATES);
  }
  const assets = readJsonFile<EditorialAsset[]>(STORE_FILES.assets, []);
  const hasBuiltIns = assets.some((a) => a.isBuiltIn);
  if (!hasBuiltIns) {
    const merged = [...BUILT_IN_ASSETS, ...assets.filter((a) => !a.isBuiltIn)];
    void writeJsonFile(STORE_FILES.assets, merged);
  }
}

async function logActivity(
  userId: string,
  action: string,
  targetType: ActivityItem['targetType'],
  targetName: string,
  targetId?: string
): Promise<void> {
  const list = readJsonFile<ActivityItem[]>(STORE_FILES.activity, []);
  list.unshift({
    id: makeId('act'),
    userId,
    action,
    targetType,
    targetId,
    targetName,
    createdAt: nowIso(),
  });
  await writeJsonFile(STORE_FILES.activity, list.slice(0, 400));
}

async function instantiateTemplateForUser(
  userId: string,
  template: PublicationTemplate,
  customTitle?: string
): Promise<{ publication: Publication; pages: EditorialPage[]; elements: EditorialElement[] }> {
  const ts = nowIso();
  const pubId = makeId('pub');
  const publications = readJsonFile<Publication[]>(STORE_FILES.publications, []);
  const pages = readJsonFile<EditorialPage[]>(STORE_FILES.pages, []);
  const elements = readJsonFile<EditorialElement[]>(STORE_FILES.elements, []);

  const newPages: EditorialPage[] = [];
  const newElements: EditorialElement[] = [];

  template.pages.forEach((pSeed, idx) => {
    const pageId = makeId('pg');
    newPages.push({
      id: pageId,
      publicationId: pubId,
      name: pSeed.name,
      order: idx,
      isCover: pSeed.isCover,
      width: pSeed.width,
      height: pSeed.height,
      widthMm: pSeed.widthMm,
      heightMm: pSeed.heightMm,
      backgroundColor: pSeed.backgroundColor,
      grid: { ...pSeed.grid },
      guides: [],
      createdAt: ts,
      updatedAt: ts,
    });

    pSeed.elements.forEach((elSeed) => {
      newElements.push({
        ...elSeed,
        id: makeId('el'),
        pageId,
        publicationId: pubId,
        style: { ...elSeed.style },
        createdAt: ts,
        updatedAt: ts,
      });
    });
  });

  const publication: Publication = {
    id: pubId,
    userId,
    title: customTitle || template.name,
    subtitle: `${template.category} Edition`,
    category: template.category,
    formatId: template.formatId,
    issueNumber: '01',
    publishDate: ts.slice(0, 10),
    status: 'Draft',
    description: template.description,
    coverPageId: newPages[0]?.id,
    createdAt: ts,
    updatedAt: ts,
  };

  publications.unshift(publication);
  pages.push(...newPages);
  elements.push(...newElements);

  await writeJsonFile(STORE_FILES.publications, publications);
  await writeJsonFile(STORE_FILES.pages, pages);
  await writeJsonFile(STORE_FILES.elements, elements);

  return { publication, pages: newPages, elements: newElements };
}

async function seedStarterWorkspace(userId: string): Promise<void> {
  const ts = nowIso();
  const allPrefs = readJsonFile<UserPreferences[]>(STORE_FILES.preferences, []);
  if (!allPrefs.some((p) => p.userId === userId)) {
    allPrefs.push({
      userId,
      theme: 'light',
      defaultFormatId: 'magazine-a4',
      showGridByDefault: true,
      showRulersByDefault: true,
      snapEnabled: true,
      snapThreshold: 6,
      autosaveSeconds: 4,
      updatedAt: ts,
    });
    await writeJsonFile(STORE_FILES.preferences, allPrefs);
  }

  const allSystems = readJsonFile<DesignSystem[]>(STORE_FILES.designSystems, []);
  if (!allSystems.some((d) => d.userId === userId)) {
    allSystems.push({
      ...BUILT_IN_DESIGN_SYSTEM,
      id: makeId('ds'),
      userId,
      createdAt: ts,
      updatedAt: ts,
    });
    await writeJsonFile(STORE_FILES.designSystems, allSystems);
  }

  await instantiateTemplateForUser(userId, BUILT_IN_TEMPLATES[0], 'Kraft Issue 14');
  await instantiateTemplateForUser(userId, BUILT_IN_TEMPLATES[1], 'The Civic Chronicle');
  await logActivity(userId, 'Created workspace with starter editions', 'account', 'LayoutLab Studio');
}

function defaultPrefsFor(userId: string): UserPreferences {
  return {
    userId,
    theme: 'light',
    defaultFormatId: 'magazine-a4',
    showGridByDefault: true,
    showRulersByDefault: true,
    snapEnabled: true,
    snapThreshold: 6,
    autosaveSeconds: 4,
    updatedAt: nowIso(),
  };
}

const ALLOWED_MIME = new Map<string, string>([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      ensureDirectories();
      cb(null, UPLOADS_DIR);
    },
    filename: (_req, file, cb) => {
      const ext = ALLOWED_MIME.get(file.mimetype) ?? '.bin';
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(new Error('Only PNG, JPEG, WebP, and GIF images are supported.'));
      return;
    }
    cb(null, true);
  },
});

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
