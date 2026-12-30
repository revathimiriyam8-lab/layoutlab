import React from 'react';
import type { EditorialElement, EditorialPage, MaskKind } from '../types';

export function maskClipPath(mask?: MaskKind, borderRadius?: number): React.CSSProperties {
  switch (mask) {
    case 'circle':
      return { borderRadius: '9999px', overflow: 'hidden' };
    case 'pill':
      return { borderRadius: '9999px', overflow: 'hidden' };
    case 'rounded':
      return { borderRadius: `${borderRadius ?? 16}px`, overflow: 'hidden' };
    case 'arch':
      return { borderRadius: '9999px 9999px 0 0', overflow: 'hidden' };
    case 'diamond':
      return { clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)', overflow: 'hidden' };
    default:
      return borderRadius ? { borderRadius: `${borderRadius}px`, overflow: 'hidden' } : { overflow: 'hidden' };
  }
}

export function EditorialElementView({ element }: { element: EditorialElement }) {
  const s = element.style;
  const opacity = s.opacity ?? 1;
  const shadowStyle =
    s.shadow === 'lift'
      ? '0 14px 32px rgba(36, 35, 31, 0.18)'
      : s.shadow === 'subtle'
      ? '0 4px 12px rgba(36, 35, 31, 0.10)'
      : 'none';

  if (element.type === 'shape' || element.type === 'frame') {
    const borderRadius =
      s.shapeKind === 'ellipse' || s.shapeKind === 'pill'
        ? '9999px'
        : s.shapeKind === 'arch'
        ? '9999px 9999px 0 0'
        : `${s.borderRadius ?? 0}px`;
    const clipPath =
      s.shapeKind === 'diamond' ? 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' : undefined;

    if (s.shapeKind === 'double-rule') {
      return (
        <div className="w-full h-full flex flex-col justify-center gap-[3px]" style={{ opacity }}>
          <div style={{ height: 2, backgroundColor: s.backgroundColor || '#24231F', width: '100%' }} />
          <div style={{ height: 1, backgroundColor: s.backgroundColor || '#24231F', width: '100%' }} />
        </div>
      );
    }

    return (
      <div
        className="w-full h-full box-border"
        style={{
          backgroundColor: s.backgroundColor ?? (element.type === 'frame' ? 'transparent' : '#D6533D'),
          border: s.borderWidth
            ? `${s.borderWidth}px ${s.borderStyle ?? 'solid'} ${s.borderColor ?? '#24231F'}`
            : element.type === 'frame'
            ? `1px ${s.borderStyle ?? 'solid'} ${s.borderColor ?? '#24231F'}`
            : 'none',
          borderRadius,
          clipPath,
          opacity,
          boxShadow: shadowStyle,
        }}
      />
    );
  }

  if (element.type === 'line') {
    const isVert = s.lineDirection === 'vertical' || element.height > element.width;
    const thickness = Math.max(1, s.strokeWidth ?? (isVert ? element.width : element.height));
    return (
      <div className="w-full h-full flex items-center justify-center" style={{ opacity }}>
        <div
          style={{
            backgroundColor: s.backgroundColor || s.borderColor || '#24231F',
            width: isVert ? `${thickness}px` : '100%',
            height: isVert ? '100%' : `${thickness}px`,
          }}
        />
      </div>
    );
