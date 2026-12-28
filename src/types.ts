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
