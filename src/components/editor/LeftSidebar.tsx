import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeSlash,
  FilePlus,
  Image as ImageIcon,
  Lock,
  LockOpen,
  Plus,
  Shapes,
  SquaresFour,
  Stack,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
import { PageSurface } from '../PageRenderer';
import type {
  EditorialAsset,
  EditorialElement,
  EditorialPage,
  PublicationTemplate,
} from '../../types';

export type LeftSidebarTab = 'pages' | 'layers' | 'assets' | 'insert' | 'templates';

export function LeftSidebar({
  tab,
  onChangeTab,
  pages,
  activePageId,
  elements,
  selectedIds,
  assets,
  templates,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
  onSelectLayer,
  onToggleLock,
  onToggleHidden,
  onReorderLayer,
  onDeleteLayer,
  onUploadAsset,
  onInsertAsset,
  onDeleteAsset,
  onInsertPreset,
  onApplyTemplatePage,
}: {
  tab: LeftSidebarTab;
  onChangeTab: (t: LeftSidebarTab) => void;
  pages: EditorialPage[];
  activePageId: string;
  elements: EditorialElement[];
  selectedIds: string[];
  assets: EditorialAsset[];
  templates: PublicationTemplate[];
  onSelectPage: (id: string) => void;
  onAddPage: () => void;
  onDuplicatePage: (id: string) => void;
  onDeletePage: (id: string) => void;
  onMovePage: (id: string, dir: -1 | 1) => void;
  onSelectLayer: (id: string, additive: boolean) => void;
  onToggleLock: (id: string) => void;
  onToggleHidden: (id: string) => void;
  onReorderLayer: (id: string, dir: 'up' | 'down') => void;
  onDeleteLayer: (id: string) => void;
  onUploadAsset: (file: File) => Promise<void>;
  onInsertAsset: (asset: EditorialAsset) => void;
  onDeleteAsset: (id: string) => void;
  onInsertPreset: (preset: string) => void;
  onApplyTemplatePage: (tpl: PublicationTemplate, mode: 'replace' | 'append') => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const activePageElements = [...elements]
    .filter((e) => e.pageId === activePageId)
    .sort((a, b) => b.zIndex - a.zIndex);

  const tabs: { id: LeftSidebarTab; label: string; icon: typeof Stack }[] = [
    { id: 'pages', label: 'Pages', icon: FilePlus },
    { id: 'layers', label: 'Layers', icon: Stack },
    { id: 'assets', label: 'Assets', icon: ImageIcon },
    { id: 'insert', label: 'Library', icon: Shapes },
    { id: 'templates', label: 'Templates', icon: SquaresFour },
  ];

  const handleUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
