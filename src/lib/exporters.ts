import { jsPDF } from 'jspdf';
import { toPng } from 'html-to-image';
import type { EditorialElement, EditorialPage, PublicationBundle } from '../types';
import { slugifyFilename } from './api';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapLines(text: string, maxChars: number): string[] {
  const result: string[] = [];
  for (const para of text.split('\n')) {
    if (!para.trim()) {
      result.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const w of words) {
      if ((current + ' ' + w).trim().length <= maxChars) {
        current = (current + ' ' + w).trim();
      } else {
        if (current) result.push(current);
        current = w;
      }
    }
    if (current) result.push(current);
  }
  return result;
}

/**
 * Exports a single EditorialPage as genuine editable vector SVG.
 * Preserves real <text>, <rect>, <ellipse>, <line>, <clipPath>, and <image> nodes.
 */
export function buildPageSvgString(page: EditorialPage, pageElements: EditorialElement[]): string {
  const visible = [...pageElements]
    .filter((el) => !el.hidden)
    .sort((a, b) => a.zIndex - b.zIndex);

  const defs: string[] = [];
  const body: string[] = [];

  body.push(`<rect x="0" y="0" width="${page.width}" height="${page.height}" fill="${escapeXml(page.backgroundColor)}" />`);

  visible.forEach((el) => {
    const s = el.style;
    const opacity = s.opacity ?? 1;
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const transform = el.rotation ? ` transform="rotate(${el.rotation} ${cx} ${cy})"` : '';

    if (el.type === 'shape' || el.type === 'frame') {
      const fill = s.backgroundColor || (el.type === 'frame' ? 'none' : '#D6533D');
      const stroke = s.borderColor || (el.type === 'frame' ? '#24231F' : 'none');
      const sw = s.borderWidth ?? (el.type === 'frame' ? 1 : 0);
      if (s.shapeKind === 'ellipse') {
        body.push(
          `<ellipse cx="${cx}" cy="${cy}" rx="${el.width / 2}" ry="${el.height / 2}" fill="${escapeXml(fill)}" stroke="${escapeXml(stroke)}" stroke-width="${sw}" opacity="${opacity}"${transform} />`
        );
      } else {
        const rx = s.shapeKind === 'pill' ? Math.min(el.width, el.height) / 2 : (s.borderRadius ?? 0);
        body.push(
          `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${rx}" fill="${escapeXml(fill)}" stroke="${escapeXml(stroke)}" stroke-width="${sw}" opacity="${opacity}"${transform} />`
        );
      }
      return;
    }

    if (el.type === 'line') {
      const color = s.backgroundColor || s.borderColor || '#24231F';
      const sw = s.strokeWidth ?? Math.max(1, Math.min(el.width, el.height));
      if (s.lineDirection === 'vertical' || el.height > el.width) {
        body.push(`<line x1="${cx}" y1="${el.y}" x2="${cx}" y2="${el.y + el.height}" stroke="${escapeXml(color)}" stroke-width="${sw}" opacity="${opacity}"${transform} />`);
      } else {
        body.push(`<line x1="${el.x}" y1="${cy}" x2="${el.x + el.width}" y2="${cy}" stroke="${escapeXml(color)}" stroke-width="${sw}" opacity="${opacity}"${transform} />`);
      }
      return;
    }

    if (el.type === 'image' && el.assetUrl) {
      const absUrl = el.assetUrl.startsWith('http')
