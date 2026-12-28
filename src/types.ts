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

