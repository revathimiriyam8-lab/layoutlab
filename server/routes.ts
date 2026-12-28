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
  studioName: z.string().trim().max(80).optional(),
  role: z.string().trim().max(60).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  studioName: z.string().trim().max(80).default(''),
  role: z.string().trim().max(60).default('Editorial Designer'),
});

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

const publicationCreateSchema = z.object({
  title: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().max(160).optional().default(''),
  category: z.enum(['Magazine', 'Newspaper', 'Fashion', 'Portfolio', 'Brochure', 'Report', 'Poster']).default('Magazine'),
  formatId: z.enum(['magazine-a4', 'us-letter', 'broadsheet', 'tabloid', 'poster-a3', 'brochure-landscape', 'square-monograph', 'custom']).default('magazine-a4'),
  issueNumber: z.string().trim().max(24).optional().default('01'),
  publishDate: z.string().trim().max(24).optional(),
  description: z.string().trim().max(500).optional().default(''),
  templateId: z.string().trim().optional(),
});

const elementSchema = z.object({
  id: z.string().min(1).max(80),
  pageId: z.string().min(1).max(80),
  publicationId: z.string().min(1).max(80),
  type: z.enum(['text', 'heading', 'image', 'shape', 'line', 'quote', 'caption', 'folio', 'frame']),
  name: z.string().max(120),
  x: z.number().finite().min(-4000).max(8000),
  y: z.number().finite().min(-4000).max(8000),
  width: z.number().finite().min(1).max(6000),
  height: z.number().finite().min(1).max(6000),
  rotation: z.number().finite().min(-360).max(360),
  zIndex: z.number().int().min(0).max(10000),
  locked: z.boolean(),
  hidden: z.boolean(),
  groupId: z.string().nullable(),
  content: z.string().max(20000),
  assetUrl: z.string().max(1000).optional(),
  assetAlt: z.string().max(300).optional(),
  style: z.record(z.string(), z.unknown()),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const pageSchema = z.object({
  id: z.string().min(1).max(80),
  publicationId: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  order: z.number().int().min(0).max(500),
  isCover: z.boolean(),
  width: z.number().finite().min(100).max(4000),
  height: z.number().finite().min(100).max(4000),
  widthMm: z.number().finite().min(10).max(2000),
  heightMm: z.number().finite().min(10).max(2000),
  backgroundColor: z.string().max(40),
  grid: z.object({
    enabled: z.boolean(),
    columns: z.number().int().min(1).max(24),
    rows: z.number().int().min(1).max(24),
    gutterX: z.number().finite().min(0).max(120),
    gutterY: z.number().finite().min(0).max(120),
    marginTop: z.number().finite().min(0).max(300),
    marginRight: z.number().finite().min(0).max(300),
    marginBottom: z.number().finite().min(0).max(300),
    marginLeft: z.number().finite().min(0).max(300),
    baselineEnabled: z.boolean(),
    baselineStep: z.number().finite().min(4).max(64),
    showMargins: z.boolean(),
    color: z.string().max(40),
  }),
  guides: z.array(
    z.object({
      id: z.string().max(80),
      orientation: z.enum(['horizontal', 'vertical']),
      position: z.number().finite().min(-500).max(5000),
    })
  ).max(80),
  createdAt: z.string(),
  updatedAt: z.string(),
});

function isSafeAssetUrl(url?: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/') || url.startsWith('/uploads/')) return true;
  if (url.startsWith('https://') || url.startsWith('http://')) return true;
  return false;
}

export function createApiRouter(): Router {
  initSeedFiles();
  const router = express.Router();
  router.use(attachOptionalUser);
  router.use(verifyCsrfOnMutation);

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok', app: 'LayoutLab' });
  });

  // --- Auth Routes ---
  router.get('/auth/me', (req: AuthedRequest, res) => {
    if (!req.user) {
      res.json({ user: null, preferences: null });
      return;
    }
    const allPrefs = readJsonFile<UserPreferences[]>(STORE_FILES.preferences, []);
    const preferences = allPrefs.find((p) => p.userId === req.user!.id) ?? defaultPrefsFor(req.user!.id);
    res.json({ user: req.user, preferences });
  });

  router.post('/auth/register', async (req: AuthedRequest, res: Response) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all required fields with a valid email and an 8 character password.' });
      return;
    }

    const emailNormalized = parsed.data.email.toLowerCase();
    const users = readJsonFile<StoredUser[]>(STORE_FILES.users, []);
    if (users.some((u) => u.email.toLowerCase() === emailNormalized)) {
      res.status(409).json({ error: 'An account with that email already exists. Try signing in instead.' });
      return;
    }

    const { hash, salt } = hashPassword(parsed.data.password);
    const ts = nowIso();
    const user: StoredUser = {
      id: makeId('usr'),
      name: parsed.data.name,
      email: emailNormalized,
      role: parsed.data.role || 'Editorial Designer',
      studioName: parsed.data.studioName || `${parsed.data.name.split(' ')[0]} Studio`,
      isGuest: false,
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: ts,
      updatedAt: ts,
    };

    users.push(user);
    await writeJsonFile(STORE_FILES.users, users);
    await seedStarterWorkspace(user.id);

    const token = await createSession(user.id);
    emitSessionCookie(res, token);

    const allPrefs = readJsonFile<UserPreferences[]>(STORE_FILES.preferences, []);
    const preferences = allPrefs.find((p) => p.userId === user.id) ?? defaultPrefsFor(user.id);
    res.status(201).json({ user: toPublicUser(user), preferences });
  });

  router.post('/auth/login', async (req: AuthedRequest, res: Response) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter your email address and password to continue.' });
      return;
    }

    const emailNormalized = parsed.data.email.toLowerCase();
    const users = readJsonFile<StoredUser[]>(STORE_FILES.users, []);
    const user = users.find((u) => u.email.toLowerCase() === emailNormalized);

    if (!user || !verifyPassword(parsed.data.password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Email or password does not match our records.' });
      return;
    }

    const token = await createSession(user.id);
    emitSessionCookie(res, token);

    const allPrefs = readJsonFile<UserPreferences[]>(STORE_FILES.preferences, []);
    const preferences = allPrefs.find((p) => p.userId === user.id) ?? defaultPrefsFor(user.id);
    res.json({ user: toPublicUser(user), preferences });
  });

  router.post('/auth/guest', async (_req: AuthedRequest, res: Response) => {
    const guestId = makeId('guest');
    const ts = nowIso();
    const randomPw = crypto.randomBytes(24).toString('hex');
    const { hash, salt } = hashPassword(randomPw);

    const user: StoredUser = {
      id: guestId,
      name: 'Guest Editor',
      email: `${guestId}@workspace.local`,
      role: 'Guest Designer',
      studioName: 'LayoutLab Desk',
      isGuest: true,
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: ts,
      updatedAt: ts,
    };

    const users = readJsonFile<StoredUser[]>(STORE_FILES.users, []);
    users.push(user);
    await writeJsonFile(STORE_FILES.users, users);
    await seedStarterWorkspace(user.id);

    const token = await createSession(user.id);
    emitSessionCookie(res, token);

    const allPrefs = readJsonFile<UserPreferences[]>(STORE_FILES.preferences, []);
    const preferences = allPrefs.find((p) => p.userId === user.id) ?? defaultPrefsFor(user.id);
    res.status(201).json({ user: toPublicUser(user), preferences });
  });

  router.post('/auth/logout', async (req: AuthedRequest, res: Response) => {
    if (req.sessionToken) {
      await revokeSession(req.sessionToken);
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // --- Public Templates ---
  router.get('/templates', (_req, res) => {
    const templates = readJsonFile<PublicationTemplate[]>(STORE_FILES.templates, BUILT_IN_TEMPLATES);
    res.json({ templates });
  });

  // --- Protected Profile & Preferences ---
  router.put('/profile', requireAuth, async (req: AuthedRequest, res: Response) => {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid display name.' });
      return;
    }
    const users = readJsonFile<StoredUser[]>(STORE_FILES.users, []);
    const idx = users.findIndex((u) => u.id === req.user!.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    users[idx] = {
      ...users[idx],
      name: parsed.data.name,
      studioName: parsed.data.studioName,
      role: parsed.data.role,
      updatedAt: nowIso(),
    };
    await writeJsonFile(STORE_FILES.users, users);
    await logActivity(req.user!.id, 'Updated profile settings', 'account', parsed.data.name);
    res.json({ user: toPublicUser(users[idx]) });
  });

  router.put('/profile/password', requireAuth, async (req: AuthedRequest, res: Response) => {
    if (req.user!.isGuest) {
      res.status(400).json({ error: 'Create a full account before changing a password.' });
      return;
    }
    const parsed = passwordChangeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }
    const users = readJsonFile<StoredUser[]>(STORE_FILES.users, []);
    const idx = users.findIndex((u) => u.id === req.user!.id);
    if (idx === -1 || !verifyPassword(parsed.data.currentPassword, users[idx].passwordSalt, users[idx].passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    const { hash, salt } = hashPassword(parsed.data.newPassword);
    users[idx].passwordHash = hash;
    users[idx].passwordSalt = salt;
    users[idx].updatedAt = nowIso();
    await writeJsonFile(STORE_FILES.users, users);
    await logActivity(req.user!.id, 'Updated account password', 'account', req.user!.email);
    res.json({ ok: true });
  });

  router.get('/preferences', requireAuth, (req: AuthedRequest, res) => {
    const allPrefs = readJsonFile<UserPreferences[]>(STORE_FILES.preferences, []);
    const prefs = allPrefs.find((p) => p.userId === req.user!.id) ?? defaultPrefsFor(req.user!.id);
    res.json({ preferences: prefs });
  });

  router.put('/preferences', requireAuth, async (req: AuthedRequest, res: Response) => {
    const prefsSchema = z.object({
      theme: z.enum(['light', 'dark']).optional(),
      defaultFormatId: z.enum(['magazine-a4', 'us-letter', 'broadsheet', 'tabloid', 'poster-a3', 'brochure-landscape', 'square-monograph', 'custom']).optional(),
      showGridByDefault: z.boolean().optional(),
      showRulersByDefault: z.boolean().optional(),
      snapEnabled: z.boolean().optional(),
      snapThreshold: z.number().int().min(2).max(24).optional(),
      autosaveSeconds: z.number().int().min(2).max(60).optional(),
      activeDesignSystemId: z.string().optional(),
    });
    const parsed = prefsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid preference settings.' });
      return;
    }

    const allPrefs = readJsonFile<UserPreferences[]>(STORE_FILES.preferences, []);
    const idx = allPrefs.findIndex((p) => p.userId === req.user!.id);
    const current = idx >= 0 ? allPrefs[idx] : defaultPrefsFor(req.user!.id);
    const updated: UserPreferences = {
      ...current,
      ...parsed.data,
      userId: req.user!.id,
      updatedAt: nowIso(),
    };
    if (idx >= 0) allPrefs[idx] = updated;
    else allPrefs.push(updated);
    await writeJsonFile(STORE_FILES.preferences, allPrefs);
    res.json({ preferences: updated });
  });

  // --- Dashboard Activity ---
  router.get('/activity', requireAuth, (req: AuthedRequest, res) => {
    const all = readJsonFile<ActivityItem[]>(STORE_FILES.activity, []);
    res.json({ activity: all.filter((a) => a.userId === req.user!.id).slice(0, 20) });
  });

  // --- Publications CRUD ---
  router.get('/publications', requireAuth, (req: AuthedRequest, res) => {
    const pubs = readJsonFile<Publication[]>(STORE_FILES.publications, [])
      .filter((p) => p.userId === req.user!.id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const pages = readJsonFile<EditorialPage[]>(STORE_FILES.pages, []);
    const elements = readJsonFile<EditorialElement[]>(STORE_FILES.elements, []);

    const enriched = pubs.map((pub) => {
      const pubPages = pages
        .filter((pg) => pg.publicationId === pub.id)
        .sort((a, b) => a.order - b.order);
      const cover = pubPages[0] ?? null;
      const pubEls = elements.filter((el) => el.publicationId === pub.id);
      const coverEls = cover ? pubEls.filter((el) => el.pageId === cover.id) : [];
      return {
        ...pub,
        pageCount: pubPages.length,
        elementCount: pubEls.length,
        coverPage: cover,
        coverElements: coverEls,
      };
    });

    res.json({ publications: enriched });
  });

  router.post('/publications', requireAuth, async (req: AuthedRequest, res: Response) => {
    const parsed = publicationCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid publication title.' });
      return;
    }

    if (parsed.data.templateId) {
      const templates = readJsonFile<PublicationTemplate[]>(STORE_FILES.templates, BUILT_IN_TEMPLATES);
      const tpl = templates.find((t) => t.id === parsed.data.templateId);
      if (!tpl) {
        res.status(404).json({ error: 'Selected template was not found.' });
        return;
      }
      const created = await instantiateTemplateForUser(req.user!.id, tpl, parsed.data.title);
      await logActivity(req.user!.id, `Created from ${tpl.name} template`, 'publication', created.publication.title, created.publication.id);
      res.status(201).json(created);
      return;
    }

    const fmt = PAGE_FORMATS.find((f) => f.id === parsed.data.formatId) ?? PAGE_FORMATS[0];
    const ts = nowIso();
    const pubId = makeId('pub');
    const pageId = makeId('pg');

    const publication: Publication = {
      id: pubId,
      userId: req.user!.id,
      title: parsed.data.title,
      subtitle: parsed.data.subtitle,
      category: parsed.data.category,
      formatId: fmt.id,
      issueNumber: parsed.data.issueNumber,
      publishDate: parsed.data.publishDate || ts.slice(0, 10),
      status: 'Draft',
      description: parsed.data.description,
      coverPageId: pageId,
      createdAt: ts,
      updatedAt: ts,
    };

    const coverPage: EditorialPage = {
      id: pageId,
      publicationId: pubId,
      name: 'Cover',
      order: 0,
      isCover: true,
      width: fmt.width,
      height: fmt.height,
      widthMm: fmt.widthMm,
      heightMm: fmt.heightMm,
      backgroundColor: '#E9E4DA',
      grid: { ...DEFAULT_GRID },
      guides: [],
      createdAt: ts,
      updatedAt: ts,
    };

    const starterElements: EditorialElement[] = [
      {
        id: makeId('el'),
        pageId,
        publicationId: pubId,
        type: 'folio',
        name: 'Edition Metadata',
        x: 40,
        y: 36,
        width: fmt.width - 80,
        height: 20,
        rotation: 0,
        zIndex: 1,
        locked: false,
        hidden: false,
        groupId: null,
        content: `Issue ${publication.issueNumber}   ·   ${publication.category}   ·   ${publication.publishDate}`,
        style: { fontFamily: 'Manrope', fontSize: 10, fontWeight: 500, letterSpacing: 0.04, color: '#524F49' },
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: makeId('el'),
        pageId,
        publicationId: pubId,
        type: 'line',
        name: 'Top Rule',
        x: 40,
        y: 62,
        width: fmt.width - 80,
        height: 2,
        rotation: 0,
        zIndex: 2,
        locked: false,
        hidden: false,
        groupId: null,
        content: '',
        style: { backgroundColor: '#24231F', strokeWidth: 2, lineDirection: 'horizontal' },
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: makeId('el'),
        pageId,
        publicationId: pubId,
        type: 'heading',
        name: 'Cover Title',
        x: 40,
        y: 84,
        width: fmt.width - 80,
        height: 112,
        rotation: 0,
        zIndex: 3,
        locked: false,
        hidden: false,
        groupId: null,
        content: publication.title,
        style: { fontFamily: 'Manrope', fontSize: 52, fontWeight: 700, lineHeight: 1.02, letterSpacing: -0.03, color: '#24231F' },
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: makeId('el'),
        pageId,
        publicationId: pubId,
        type: 'text',
        name: 'Cover Subtitle',
        x: 40,
        y: 204,
        width: Math.min(360, fmt.width - 80),
        height: 54,
        rotation: 0,
        zIndex: 4,
        locked: false,
        hidden: false,
        groupId: null,
        content: publication.subtitle || 'Double click any element to edit typography, position, and style directly on the page.',
        style: { fontFamily: 'Manrope', fontSize: 13, fontWeight: 400, lineHeight: 1.55, color: '#524F49' },
        createdAt: ts,
        updatedAt: ts,
      },
    ];

    const pubs = readJsonFile<Publication[]>(STORE_FILES.publications, []);
    const pages = readJsonFile<EditorialPage[]>(STORE_FILES.pages, []);
    const elements = readJsonFile<EditorialElement[]>(STORE_FILES.elements, []);

    pubs.unshift(publication);
    pages.push(coverPage);
    elements.push(...starterElements);

    await writeJsonFile(STORE_FILES.publications, pubs);
    await writeJsonFile(STORE_FILES.pages, pages);
    await writeJsonFile(STORE_FILES.elements, elements);
    await logActivity(req.user!.id, 'Created new publication', 'publication', publication.title, publication.id);

    res.status(201).json({ publication, pages: [coverPage], elements: starterElements });
  });

  router.get('/publications/:id', requireAuth, (req: AuthedRequest, res) => {
    const pubs = readJsonFile<Publication[]>(STORE_FILES.publications, []);
    const pub = pubs.find((p) => p.id === req.params.id && p.userId === req.user!.id);
    if (!pub) {
      res.status(404).json({ error: 'Publication not found.' });
      return;
    }
    const pages = readJsonFile<EditorialPage[]>(STORE_FILES.pages, [])
      .filter((pg) => pg.publicationId === pub.id)
      .sort((a, b) => a.order - b.order);
    const elements = readJsonFile<EditorialElement[]>(STORE_FILES.elements, [])
      .filter((el) => el.publicationId === pub.id);
    res.json({ publication: pub, pages, elements });
  });

  router.put('/publications/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
    const pubs = readJsonFile<Publication[]>(STORE_FILES.publications, []);
    const idx = pubs.findIndex((p) => p.id === req.params.id && p.userId === req.user!.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Publication not found.' });
      return;
    }

    const bodySchema = z.object({
      publication: z.object({
        title: z.string().trim().min(1).max(120).optional(),
        subtitle: z.string().trim().max(160).optional(),
        category: z.enum(['Magazine', 'Newspaper', 'Fashion', 'Portfolio', 'Brochure', 'Report', 'Poster']).optional(),
        issueNumber: z.string().trim().max(24).optional(),
        publishDate: z.string().trim().max(24).optional(),
        status: z.enum(['Draft', 'In Review', 'Ready']).optional(),
        description: z.string().trim().max(500).optional(),
      }).optional(),
      pages: z.array(pageSchema).min(1).max(100).optional(),
      elements: z.array(elementSchema).max(2000).optional(),
    });

    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Could not validate publication changes. Please try saving again.' });
      return;
    }

    const pubId = pubs[idx].id;
    const ts = nowIso();
    pubs[idx] = {
      ...pubs[idx],
      ...(parsed.data.publication ?? {}),
      updatedAt: ts,
    };

    if (parsed.data.pages) {
      const sanitizedPages: EditorialPage[] = parsed.data.pages.map((pg, order) => ({
        ...pg,
        publicationId: pubId,
        order,
        updatedAt: ts,
      }));
      pubs[idx].coverPageId = sanitizedPages[0]?.id;
      const allPages = readJsonFile<EditorialPage[]>(STORE_FILES.pages, []).filter((p) => p.publicationId !== pubId);
      await writeJsonFile(STORE_FILES.pages, [...allPages, ...sanitizedPages]);
    }

    if (parsed.data.elements) {
      const sanitizedEls: EditorialElement[] = parsed.data.elements.map((el) => ({
        ...el,
        publicationId: pubId,
        assetUrl: isSafeAssetUrl(el.assetUrl) ? el.assetUrl : undefined,
        style: el.style as EditorialElement['style'],
        updatedAt: ts,
      }));
      const allEls = readJsonFile<EditorialElement[]>(STORE_FILES.elements, []).filter((e) => e.publicationId !== pubId);
      await writeJsonFile(STORE_FILES.elements, [...allEls, ...sanitizedEls]);
    }

    await writeJsonFile(STORE_FILES.publications, pubs);
    res.json({ publication: pubs[idx], savedAt: ts });
  });

  router.post('/publications/:id/duplicate', requireAuth, async (req: AuthedRequest, res: Response) => {
    const pubs = readJsonFile<Publication[]>(STORE_FILES.publications, []);
    const src = pubs.find((p) => p.id === req.params.id && p.userId === req.user!.id);
    if (!src) {
      res.status(404).json({ error: 'Publication not found.' });
      return;
    }

    const allPages = readJsonFile<EditorialPage[]>(STORE_FILES.pages, []);
    const allEls = readJsonFile<EditorialElement[]>(STORE_FILES.elements, []);
    const srcPages = allPages.filter((pg) => pg.publicationId === src.id).sort((a, b) => a.order - b.order);
    const srcEls = allEls.filter((el) => el.publicationId === src.id);

    const newPubId = makeId('pub');
    const ts = nowIso();
    const pageIdMap = new Map<string, string>();
    const clonedPages: EditorialPage[] = srcPages.map((pg) => {
      const nid = makeId('pg');
      pageIdMap.set(pg.id, nid);
      return { ...pg, id: nid, publicationId: newPubId, createdAt: ts, updatedAt: ts };
    });
    const clonedEls: EditorialElement[] = srcEls.map((el) => ({
      ...el,
      id: makeId('el'),
      publicationId: newPubId,
      pageId: pageIdMap.get(el.pageId) ?? el.pageId,
      createdAt: ts,
      updatedAt: ts,
    }));

    const newPub: Publication = {
      ...src,
      id: newPubId,
      title: `${src.title} Copy`,
      status: 'Draft',
      coverPageId: clonedPages[0]?.id,
      createdAt: ts,
      updatedAt: ts,
    };

    pubs.unshift(newPub);
    await writeJsonFile(STORE_FILES.publications, pubs);
    await writeJsonFile(STORE_FILES.pages, [...allPages, ...clonedPages]);
    await writeJsonFile(STORE_FILES.elements, [...allEls, ...clonedEls]);
    await logActivity(req.user!.id, 'Duplicated publication', 'publication', newPub.title, newPub.id);

    res.status(201).json({ publication: newPub, pageCount: clonedPages.length });
  });

  router.delete('/publications/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
    const pubs = readJsonFile<Publication[]>(STORE_FILES.publications, []);
    const target = pubs.find((p) => p.id === req.params.id && p.userId === req.user!.id);
    if (!target) {
      res.status(404).json({ error: 'Publication not found.' });
      return;
    }

    await writeJsonFile(STORE_FILES.publications, pubs.filter((p) => p.id !== target.id));
    await writeJsonFile(
      STORE_FILES.pages,
      readJsonFile<EditorialPage[]>(STORE_FILES.pages, []).filter((pg) => pg.publicationId !== target.id)
    );
    await writeJsonFile(
      STORE_FILES.elements,
      readJsonFile<EditorialElement[]>(STORE_FILES.elements, []).filter((el) => el.publicationId !== target.id)
    );
    await logActivity(req.user!.id, 'Deleted publication', 'publication', target.title);
    res.json({ ok: true });
  });

  router.get('/publications/:id/export-json', requireAuth, async (req: AuthedRequest, res: Response) => {
    const pubs = readJsonFile<Publication[]>(STORE_FILES.publications, []);
    const pub = pubs.find((p) => p.id === req.params.id && p.userId === req.user!.id);
    if (!pub) {
      res.status(404).json({ error: 'Publication not found.' });
      return;
    }
    const pages = readJsonFile<EditorialPage[]>(STORE_FILES.pages, [])
      .filter((pg) => pg.publicationId === pub.id)
      .sort((a, b) => a.order - b.order);
    const elements = readJsonFile<EditorialElement[]>(STORE_FILES.elements, [])
      .filter((el) => el.publicationId === pub.id);

    const { userId: _ignored, ...pubClean } = pub;
    const bundle: PublicationBundle = {
      schemaVersion: '1.0.0',
      exportedAt: nowIso(),
      appName: 'LayoutLab',
      publication: pubClean,
      pages,
      elements,
    };

    await logActivity(req.user!.id, 'Exported editable JSON project', 'export', pub.title, pub.id);
    res.json(bundle);
  });

  router.post('/publications/import-json', requireAuth, async (req: AuthedRequest, res: Response) => {
    const importSchema = z.object({
      schemaVersion: z.string().optional(),
      publication: z.object({
        title: z.string().trim().min(1).max(120),
        subtitle: z.string().max(160).optional().default(''),
        category: z.enum(['Magazine', 'Newspaper', 'Fashion', 'Portfolio', 'Brochure', 'Report', 'Poster']).optional().default('Magazine'),
        formatId: z.enum(['magazine-a4', 'us-letter', 'broadsheet', 'tabloid', 'poster-a3', 'brochure-landscape', 'square-monograph', 'custom']).optional().default('magazine-a4'),
        issueNumber: z.string().max(24).optional().default('01'),
        publishDate: z.string().max(24).optional(),
        description: z.string().max(500).optional().default(''),
      }),
      pages: z.array(pageSchema).min(1).max(100),
      elements: z.array(elementSchema).max(2000),
    });

    const parsed = importSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid LayoutLab JSON project file. Verify the structure and try again.' });
      return;
    }

    const ts = nowIso();
    const newPubId = makeId('pub');
    const pageIdMap = new Map<string, string>();
    const newPages: EditorialPage[] = parsed.data.pages.map((pg, idx) => {
      const nid = makeId('pg');
      pageIdMap.set(pg.id, nid);
      return { ...pg, id: nid, publicationId: newPubId, order: idx, createdAt: ts, updatedAt: ts };
    });

    const newEls: EditorialElement[] = parsed.data.elements
      .filter((el) => pageIdMap.has(el.pageId))
      .map((el) => ({
        ...el,
        id: makeId('el'),
        publicationId: newPubId,
        pageId: pageIdMap.get(el.pageId)!,
        assetUrl: isSafeAssetUrl(el.assetUrl) ? el.assetUrl : undefined,
        style: el.style as EditorialElement['style'],
        createdAt: ts,
        updatedAt: ts,
      }));

    const newPub: Publication = {
      id: newPubId,
      userId: req.user!.id,
      title: parsed.data.publication.title,
      subtitle: parsed.data.publication.subtitle,
      category: parsed.data.publication.category,
      formatId: parsed.data.publication.formatId,
      issueNumber: parsed.data.publication.issueNumber,
      publishDate: parsed.data.publication.publishDate || ts.slice(0, 10),
      status: 'Draft',
      description: parsed.data.publication.description,
      coverPageId: newPages[0]?.id,
      createdAt: ts,
      updatedAt: ts,
    };

    const pubs = readJsonFile<Publication[]>(STORE_FILES.publications, []);
    const allPages = readJsonFile<EditorialPage[]>(STORE_FILES.pages, []);
    const allEls = readJsonFile<EditorialElement[]>(STORE_FILES.elements, []);

    pubs.unshift(newPub);
    await writeJsonFile(STORE_FILES.publications, pubs);
    await writeJsonFile(STORE_FILES.pages, [...allPages, ...newPages]);
    await writeJsonFile(STORE_FILES.elements, [...allEls, ...newEls]);
    await logActivity(req.user!.id, 'Imported JSON project', 'publication', newPub.title, newPub.id);

    res.status(201).json({ publication: newPub, pages: newPages, elements: newEls });
  });

  router.post('/activity/export', requireAuth, async (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      format: z.enum(['PDF', 'PNG', 'SVG', 'JSON']),
      publicationTitle: z.string().max(120),
      publicationId: z.string().max(80).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid export log request.' });
      return;
    }
    await logActivity(
      req.user!.id,
      `Exported ${parsed.data.format}`,
      'export',
      parsed.data.publicationTitle,
      parsed.data.publicationId
    );
    res.json({ ok: true });
  });

  // --- Assets Upload & Library ---
  router.get('/assets', requireAuth, (req: AuthedRequest, res) => {
    const all = readJsonFile<EditorialAsset[]>(STORE_FILES.assets, BUILT_IN_ASSETS);
    const mine = all.filter((a) => a.isBuiltIn || a.userId === req.user!.id);
    res.json({ assets: mine });
  });

  router.post('/assets/upload', requireAuth, (req: AuthedRequest, res: Response) => {
    upload.single('file')(req, res, async (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'Upload failed. Verify image format and 10 MB size limit.';
        res.status(400).json({ error: message });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Please select an image file to upload.' });
        return;
      }

      const displayName = (typeof req.body?.name === 'string' && req.body.name.trim())
        ? req.body.name.trim().slice(0, 80)
        : path.parse(req.file.originalname).name.slice(0, 80);

      const asset: EditorialAsset = {
        id: makeId('ast'),
        userId: req.user!.id,
        name: displayName,
        filename: req.file.filename,
        url: `/uploads/${req.file.filename}`,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        width: 1200,
        height: 900,
        alt: displayName,
        category: 'Uploads',
        isBuiltIn: false,
        createdAt: nowIso(),
      };

      const all = readJsonFile<EditorialAsset[]>(STORE_FILES.assets, BUILT_IN_ASSETS);
      all.unshift(asset);
      await writeJsonFile(STORE_FILES.assets, all);
      await logActivity(req.user!.id, 'Uploaded image asset', 'asset', asset.name, asset.id);

      res.status(201).json({ asset });
    });
  });

  router.delete('/assets/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
    const all = readJsonFile<EditorialAsset[]>(STORE_FILES.assets, BUILT_IN_ASSETS);
    const target = all.find((a) => a.id === req.params.id);
    if (!target || target.isBuiltIn || target.userId !== req.user!.id) {
      res.status(404).json({ error: 'Uploaded asset not found.' });
      return;
    }
    try {
      const filePath = resolveSafeFile(UPLOADS_DIR, target.filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch {
      // Ignore missing physical file
    }
    await writeJsonFile(STORE_FILES.assets, all.filter((a) => a.id !== target.id));
    res.json({ ok: true });
  });

  // --- Design Systems ---
  router.get('/design-systems', requireAuth, (req: AuthedRequest, res) => {
    const all = readJsonFile<DesignSystem[]>(STORE_FILES.designSystems, []);
    let mine = all.filter((ds) => ds.userId === req.user!.id);
    if (mine.length === 0) {
      const ts = nowIso();
      const seeded: DesignSystem = {
        ...BUILT_IN_DESIGN_SYSTEM,
        id: makeId('ds'),
        userId: req.user!.id,
        createdAt: ts,
        updatedAt: ts,
      };
      all.push(seeded);
      void writeJsonFile(STORE_FILES.designSystems, all);
      mine = [seeded];
    }
    res.json({ designSystems: mine });
  });

  router.put('/design-systems/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      name: z.string().trim().min(1).max(80),
      description: z.string().max(300).default(''),
      swatches: z.array(z.object({
        id: z.string().max(60),
        name: z.string().max(60),
        hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        role: z.string().max(100),
      })).max(24),
      typeStyles: z.array(z.object({
        id: z.string().max(60),
        name: z.string().max(60),
        fontFamily: z.string().max(60),
        fontSize: z.number().finite().min(7).max(160),
        fontWeight: z.union([z.literal(400), z.literal(500), z.literal(600), z.literal(700)]),
        lineHeight: z.number().finite().min(0.8).max(3),
        letterSpacing: z.number().finite().min(-0.1).max(0.5),
        textTransform: z.enum(['none', 'uppercase', 'capitalize']),
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        sample: z.string().max(240),
      })).max(20),
      spacingScale: z.array(z.number().int().min(0).max(200)).max(16),
      defaultGrid: pageSchema.shape.grid,
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Check your swatch colors and typography values before saving.' });
      return;
    }

    const all = readJsonFile<DesignSystem[]>(STORE_FILES.designSystems, []);
    const idx = all.findIndex((ds) => ds.id === req.params.id && ds.userId === req.user!.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Design system not found.' });
      return;
    }

    all[idx] = {
      ...all[idx],
      ...parsed.data,
      updatedAt: nowIso(),
    };
    await writeJsonFile(STORE_FILES.designSystems, all);
    await logActivity(req.user!.id, 'Updated design system', 'system', all[idx].name, all[idx].id);
    res.json({ designSystem: all[idx] });
  });

  router.post('/design-systems', requireAuth, async (req: AuthedRequest, res: Response) => {
    const name = typeof req.body?.name === 'string' && req.body.name.trim()
      ? req.body.name.trim().slice(0, 80)
      : 'Custom Editorial System';
    const ts = nowIso();
    const ds: DesignSystem = {
      ...BUILT_IN_DESIGN_SYSTEM,
      id: makeId('ds'),
      userId: req.user!.id,
      name,
      isDefault: false,
      createdAt: ts,
      updatedAt: ts,
    };
    const all = readJsonFile<DesignSystem[]>(STORE_FILES.designSystems, []);
    all.push(ds);
    await writeJsonFile(STORE_FILES.designSystems, all);
    res.status(201).json({ designSystem: ds });
  });

  router.get('/backup/workspace', requireAuth, (req: AuthedRequest, res) => {
    const pubs = readJsonFile<Publication[]>(STORE_FILES.publications, []).filter((p) => p.userId === req.user!.id);
    const pubIds = new Set(pubs.map((p) => p.id));
    const pages = readJsonFile<EditorialPage[]>(STORE_FILES.pages, []).filter((pg) => pubIds.has(pg.publicationId));
    const elements = readJsonFile<EditorialElement[]>(STORE_FILES.elements, []).filter((el) => pubIds.has(el.publicationId));
    const systems = readJsonFile<DesignSystem[]>(STORE_FILES.designSystems, []).filter((ds) => ds.userId === req.user!.id);
    const prefs = readJsonFile<UserPreferences[]>(STORE_FILES.preferences, []).find((p) => p.userId === req.user!.id);

    res.json({
      schemaVersion: '1.0.0',
      exportedAt: nowIso(),
      user: req.user,
      publications: pubs,
      pages,
      elements,
      designSystems: systems,
      preferences: prefs,
    });
  });

  return router;
}
