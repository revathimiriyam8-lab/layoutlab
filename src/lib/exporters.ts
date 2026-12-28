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
        ? el.assetUrl
        : `${window.location.origin}${el.assetUrl}`;
      const clipId = `clip-${el.id}`;
      if (s.maskKind === 'circle') {
        defs.push(`<clipPath id="${clipId}"><ellipse cx="${cx}" cy="${cy}" rx="${el.width / 2}" ry="${el.height / 2}" /></clipPath>`);
      } else if (s.maskKind === 'rounded') {
        defs.push(`<clipPath id="${clipId}"><rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${s.borderRadius ?? 16}" /></clipPath>`);
      } else if (s.maskKind === 'arch') {
        const r = el.width / 2;
        defs.push(`<clipPath id="${clipId}"><path d="M ${el.x} ${el.y + r} A ${r} ${r} 0 0 1 ${el.x + el.width} ${el.y + r} L ${el.x + el.width} ${el.y + el.height} L ${el.x} ${el.y + el.height} Z" /></clipPath>`);
      } else {
        defs.push(`<clipPath id="${clipId}"><rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" /></clipPath>`);
      }
      const preserve = s.objectFit === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice';
      body.push(
        `<g clip-path="url(#${clipId})" opacity="${opacity}"${transform}><image href="${escapeXml(absUrl)}" x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" preserveAspectRatio="${preserve}" /></g>`
      );
      return;
    }

    // Editable text elements
    const fontFamily = s.fontFamily || 'Manrope';
    const fontSize = s.fontSize ?? 14;
    const fontWeight = s.fontWeight ?? 400;
    const lineHeight = s.lineHeight ?? 1.4;
    const color = s.color || '#24231F';
    const textAlign = s.textAlign || 'left';
    const anchor = textAlign === 'center' ? 'middle' : textAlign === 'right' ? 'end' : 'start';
    const tx = textAlign === 'center' ? cx : textAlign === 'right' ? el.x + el.width : el.x;
    const padX = s.paddingX ?? s.padding ?? 0;
    const padY = s.paddingY ?? s.padding ?? 0;

    if (s.backgroundColor && s.backgroundColor !== 'transparent') {
      body.push(`<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${s.borderRadius ?? 0}" fill="${escapeXml(s.backgroundColor)}" opacity="${opacity}"${transform} />`);
    }

    const avgCharWidth = fontSize * 0.52;
    const maxChars = Math.max(8, Math.floor((el.width - padX * 2) / avgCharWidth));
    const displayText = s.textTransform === 'uppercase' ? el.content.toUpperCase() : el.content;
    const lines = wrapLines(displayText, maxChars);

    const tspans = lines
      .map((line, i) => {
        const dy = i === 0 ? 0 : fontSize * lineHeight;
        return `<tspan x="${tx + (textAlign === 'left' ? padX : textAlign === 'right' ? -padX : 0)}" dy="${dy}">${escapeXml(line || ' ')}</tspan>`;
      })
      .join('');

    body.push(
      `<text x="${tx}" y="${el.y + padY + fontSize}" font-family="${escapeXml(fontFamily)}, sans-serif" font-size="${fontSize}" font-weight="${fontWeight}" fill="${escapeXml(color)}" text-anchor="${anchor}" opacity="${opacity}"${transform}>${tspans}</text>`
    );

    if (el.type === 'quote' && s.attribution) {
      const ay = el.y + padY + fontSize + lines.length * fontSize * lineHeight + 10;
      body.push(
        `<text x="${el.x + padX}" y="${ay}" font-family="Manrope, sans-serif" font-size="11" font-weight="600" fill="#D6533D">${escapeXml(`— ${s.attribution}`)}</text>`
      );
    }
  });

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${page.width}" height="${page.height}" viewBox="0 0 ${page.width} ${page.height}">`,
    `<defs>${defs.join('')}</defs>`,
    ...body,
    `</svg>`,
  ].join('\n');
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadPageSvg(page: EditorialPage, pageElements: EditorialElement[], pubTitle: string): void {
  const svg = buildPageSvgString(page, pageElements);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  triggerBlobDownload(blob, `${slugifyFilename(pubTitle)}_${slugifyFilename(page.name)}.svg`);
}

export async function downloadNodePng(
  node: HTMLElement,
  filename: string,
  pixelRatio = 2,
  bgColor = '#E9E4DA'
): Promise<void> {
  const dataUrl = await toPng(node, {
    pixelRatio,
    cacheBust: true,
    backgroundColor: bgColor,
  });
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  triggerBlobDownload(blob, filename);
}

export async function exportPublicationPdf(options: {
  title: string;
  pages: EditorialPage[];
  getPageNode: (pageId: string) => HTMLElement | null;
  includeCropMarks?: boolean;
  onProgress?: (current: number, total: number) => void;
}): Promise<void> {
  const { title, pages, getPageNode, includeCropMarks = false, onProgress } = options;
  if (pages.length === 0) throw new Error('No pages selected for export.');

  const bleed = includeCropMarks ? 8 : 0; // mm
  const first = pages[0];
  const firstW = first.widthMm + bleed * 2;
  const firstH = first.heightMm + bleed * 2;

  const pdf = new jsPDF({
    orientation: firstW > firstH ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [firstW, firstH],
    compress: true,
  });

  for (let i = 0; i < pages.length; i++) {
    const pg = pages[i];
    onProgress?.(i + 1, pages.length);

    const wMm = pg.widthMm + bleed * 2;
    const hMm = pg.heightMm + bleed * 2;

    if (i > 0) {
      pdf.addPage([wMm, hMm], wMm > hMm ? 'landscape' : 'portrait');
    }

    const node = getPageNode(pg.id);
    if (!node) continue;

    const dataUrl = await toPng(node, {
      pixelRatio: 2,
      cacheBust: true,
      backgroundColor: pg.backgroundColor,
    });

    pdf.addImage(dataUrl, 'PNG', bleed, bleed, pg.widthMm, pg.heightMm, undefined, 'FAST');

    if (includeCropMarks) {
      pdf.setDrawColor(36, 35, 31);
      pdf.setLineWidth(0.2);
      const len = 4;
      // Top-left
      pdf.line(0, bleed, len, bleed);
      pdf.line(bleed, 0, bleed, len);
      // Top-right
      pdf.line(wMm - len, bleed, wMm, bleed);
      pdf.line(wMm - bleed, 0, wMm - bleed, len);
      // Bottom-left
      pdf.line(0, hMm - bleed, len, hMm - bleed);
      pdf.line(bleed, hMm - len, bleed, hMm);
      // Bottom-right
      pdf.line(wMm - len, hMm - bleed, wMm, hMm - bleed);
      pdf.line(wMm - bleed, hMm - len, wMm - bleed, hMm);
    }
  }

  pdf.save(`${slugifyFilename(title)}.pdf`);
}

export function downloadJsonBundle(bundle: PublicationBundle, title: string): void {
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, `${slugifyFilename(title)}.layoutlab.json`);
}
