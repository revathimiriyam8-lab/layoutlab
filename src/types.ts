export type ElementType =
  | 'text'
  | 'heading'
  | 'image'
  | 'shape'
  | 'line'
  | 'quote'
  | 'caption'
  | 'folio'
  | 'frame';

export type ShapeKind = 'rect' | 'ellipse' | 'pill' | 'arch' | 'diamond' | 'double-rule';

export type MaskKind = 'none' | 'rounded' | 'circle' | 'arch' | 'pill' | 'diamond';

export type PageFormatId =
  | 'magazine-a4'
  | 'us-letter'
  | 'broadsheet'
  | 'tabloid'
  | 'poster-a3'
  | 'brochure-landscape'
  | 'square-monograph'
  | 'custom';

export interface PageFormatPreset {
  id: PageFormatId;
  label: string;
  width: number;
  height: number;
  widthMm: number;
  heightMm: number;
  category: string;
}

export interface GridConfig {
  enabled: boolean;
  columns: number;
  rows: number;
  gutterX: number;
  gutterY: number;
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  marginLeft: number;
  baselineEnabled: boolean;
  baselineStep: number;
  showMargins: boolean;
  color: string;
}

export interface GuideLine {
  id: string;
  orientation: 'horizontal' | 'vertical';
  position: number;
}

export interface ElementStyle {
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: 400 | 500 | 600 | 700;
  lineHeight?: number;
  letterSpacing?: number;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  textTransform?: 'none' | 'uppercase' | 'capitalize';
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderStyle?: 'solid' | 'dashed' | 'dotted';
  borderRadius?: number;
  opacity?: number;
  padding?: number;
  paddingX?: number;
  paddingY?: number;
  textColumns?: 1 | 2 | 3;
  textColumnGap?: number;
  dropCap?: boolean;
  shapeKind?: ShapeKind;
  strokeWidth?: number;
  lineDirection?: 'horizontal' | 'vertical';
  // Image composition
  objectFit?: 'cover' | 'contain' | 'fill';
  cropZoom?: number;
  cropX?: number;
  cropY?: number;
  maskKind?: MaskKind;
  grayscale?: number;
  contrast?: number;
  brightness?: number;
  // Shadow
  shadow?: 'none' | 'subtle' | 'lift';
  // Typography preset link
  stylePresetId?: string;
  // Author/attribution for quotes
  attribution?: string;
}

export interface EditorialElement {
  id: string;
  pageId: string;
  publicationId: string;
  type: ElementType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  locked: boolean;
  hidden: boolean;
  groupId: string | null;
  content: string;
  assetUrl?: string;
  assetAlt?: string;
  style: ElementStyle;
  createdAt: string;
  updatedAt: string;
}

export interface EditorialPage {
  id: string;
  publicationId: string;
  name: string;
  order: number;
  isCover: boolean;
  width: number;
  height: number;
  widthMm: number;
  heightMm: number;
  backgroundColor: string;
  grid: GridConfig;
  guides: GuideLine[];
  createdAt: string;
  updatedAt: string;
}

export type PublicationCategory =
  | 'Magazine'
  | 'Newspaper'
  | 'Fashion'
  | 'Portfolio'
  | 'Brochure'
  | 'Report'
  | 'Poster';

export interface Publication {
  id: string;
  userId: string;
  title: string;
  subtitle: string;
  category: PublicationCategory;
  formatId: PageFormatId;
  issueNumber: string;
  publishDate: string;
  status: 'Draft' | 'In Review' | 'Ready';
  description: string;
  coverPageId?: string;
  designSystemId?: string;
  createdAt: string;
  updatedAt: string;
  pageCount?: number;
  elementCount?: number;
}

export interface ColorSwatch {
  id: string;
  name: string;
  hex: string;
  role: string;
}

export interface TypographyStylePreset {
  id: string;
  name: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: 400 | 500 | 600 | 700;
  lineHeight: number;
  letterSpacing: number;
  textTransform: 'none' | 'uppercase' | 'capitalize';
  color: string;
  sample: string;
}

export interface DesignSystem {
  id: string;
  userId: string;
  name: string;
  description: string;
  swatches: ColorSwatch[];
  typeStyles: TypographyStylePreset[];
  spacingScale: number[];
  defaultGrid: GridConfig;
  isDefault?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EditorialAsset {
  id: string;
  userId: string | null; // null means shared built-in editorial photo
  name: string;
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  alt: string;
  category: string;
  isBuiltIn?: boolean;
  createdAt: string;
}

export interface TemplatePageSeed {
  name: string;
  isCover: boolean;
  width: number;
  height: number;
  widthMm: number;
  heightMm: number;
  backgroundColor: string;
  grid: GridConfig;
  elements: Omit<EditorialElement, 'id' | 'pageId' | 'publicationId' | 'createdAt' | 'updatedAt'>[];
}

export interface PublicationTemplate {
  id: string;
  name: string;
  category: PublicationCategory;
  formatId: PageFormatId;
  description: string;
  accentColor: string;
  pageCount: number;
  coverPreviewUrl?: string;
  dimensionsLabel: string;
  pages: TemplatePageSeed[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  studioName: string;
  isGuest?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  userId: string;
  theme: 'light' | 'dark';
  defaultFormatId: PageFormatId;
  showGridByDefault: boolean;
  showRulersByDefault: boolean;
  snapEnabled: boolean;
  snapThreshold: number;
  autosaveSeconds: number;
  activeDesignSystemId?: string;
  updatedAt: string;
}

export interface ActivityItem {
  id: string;
  userId: string;
  action: string;
  targetType: 'publication' | 'page' | 'template' | 'export' | 'asset' | 'system' | 'account';
  targetId?: string;
  targetName: string;
  createdAt: string;
}

export interface PublicationBundle {
  schemaVersion: string;
  exportedAt: string;
  appName: string;
  publication: Omit<Publication, 'userId'>;
  pages: EditorialPage[];
  elements: EditorialElement[];
  designSystem?: Omit<DesignSystem, 'userId'>;
}

export type EditorTool =
  | 'select'
  | 'hand'
  | 'heading'
  | 'text'
  | 'image'
  | 'rect'
  | 'ellipse'
  | 'line'
  | 'frame'
  | 'quote'
  | 'caption';

export const PAGE_FORMATS: PageFormatPreset[] = [
  { id: 'magazine-a4', label: 'Magazine A4', width: 595, height: 842, widthMm: 210, heightMm: 297, category: 'Magazine' },
  { id: 'us-letter', label: 'US Letter', width: 612, height: 792, widthMm: 215.9, heightMm: 279.4, category: 'Report' },
  { id: 'broadsheet', label: 'Newspaper Broadsheet', width: 720, height: 1020, widthMm: 380, heightMm: 540, category: 'Newspaper' },
  { id: 'tabloid', label: 'Editorial Tabloid', width: 640, height: 900, widthMm: 280, heightMm: 400, category: 'Newspaper' },
  { id: 'poster-a3', label: 'Exhibition Poster A3', width: 660, height: 934, widthMm: 297, heightMm: 420, category: 'Poster' },
  { id: 'brochure-landscape', label: 'Landscape Brochure', width: 842, height: 595, widthMm: 297, heightMm: 210, category: 'Brochure' },
  { id: 'square-monograph', label: 'Square Monograph', width: 680, height: 680, widthMm: 240, heightMm: 240, category: 'Portfolio' },
];

export const DEFAULT_GRID: GridConfig = {
  enabled: true,
  columns: 6,
  rows: 6,
  gutterX: 16,
  gutterY: 16,
  marginTop: 40,
  marginRight: 40,
  marginBottom: 40,
  marginLeft: 40,
  baselineEnabled: false,
  baselineStep: 12,
  showMargins: true,
  color: '#D6533D',
};
