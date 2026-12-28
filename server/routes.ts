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
