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
  }

  if (element.type === 'image') {
    const zoom = s.cropZoom ?? 1;
    const posX = s.cropX ?? 50;
    const posY = s.cropY ?? 50;
    const filters = [
      s.grayscale ? `grayscale(${s.grayscale}%)` : '',
      s.contrast !== undefined && s.contrast !== 100 ? `contrast(${s.contrast}%)` : '',
      s.brightness !== undefined && s.brightness !== 100 ? `brightness(${s.brightness}%)` : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div
        className="w-full h-full relative box-border bg-[#D7D0C3]"
        style={{
          ...maskClipPath(s.maskKind, s.borderRadius),
          opacity,
          border: s.borderWidth
            ? `${s.borderWidth}px ${s.borderStyle ?? 'solid'} ${s.borderColor ?? '#24231F'}`
            : 'none',
          boxShadow: shadowStyle,
        }}
      >
        {element.assetUrl ? (
          <img
            src={element.assetUrl}
            alt={element.assetAlt || element.name}
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full block select-none"
            style={{
              objectFit: s.objectFit ?? 'cover',
              objectPosition: `${posX}% ${posY}%`,
              transform: zoom !== 1 ? `scale(${zoom})` : undefined,
              filter: filters || undefined,
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center caption-4 text-[#524F49] px-2 text-center">
            Image frame
          </div>
        )}
      </div>
    );
  }

  // Text-based elements (heading, text, quote, caption, folio)
  const padX = s.paddingX ?? s.padding ?? 0;
  const padY = s.paddingY ?? s.padding ?? 0;
  const hasCols = (s.textColumns ?? 1) > 1;

  return (
    <div
      className="w-full h-full box-border overflow-hidden"
      style={{
        backgroundColor: s.backgroundColor || 'transparent',
        border: s.borderWidth
          ? `${s.borderWidth}px ${s.borderStyle ?? 'solid'} ${s.borderColor ?? '#24231F'}`
          : 'none',
        borderRadius: s.borderRadius ? `${s.borderRadius}px` : undefined,
        padding: `${padY}px ${padX}px`,
        opacity,
        fontFamily: s.fontFamily ? `'${s.fontFamily}', Manrope, sans-serif` : `'Manrope', sans-serif`,
        fontSize: `${s.fontSize ?? 14}px`,
        fontWeight: s.fontWeight ?? 400,
        lineHeight: s.lineHeight ?? 1.4,
        letterSpacing: s.letterSpacing !== undefined ? `${s.letterSpacing}em` : undefined,
        textAlign: s.textAlign ?? 'left',
        textTransform: s.textTransform ?? 'none',
        color: s.color ?? '#24231F',
        boxShadow: shadowStyle,
      }}
    >
      {element.type === 'quote' ? (
        <div className="flex flex-col h-full justify-between">
          <div>
            <div className="w-8 h-[2px] bg-[#D6533D] mb-3" />
            <div className="whitespace-pre-wrap break-words">{element.content}</div>
          </div>
          {s.attribution && (
            <div className="mt-3 text-[11px] font-semibold tracking-wide text-[#D6533D]">
              {s.attribution}
            </div>
          )}
        </div>
      ) : (
        <div
          className={`whitespace-pre-wrap break-words ${s.dropCap ? 'editorial-drop-cap' : ''}`}
          style={
            hasCols
              ? {
                  columnCount: s.textColumns,
                  columnGap: `${s.textColumnGap ?? 20}px`,
                }
              : undefined
          }
        >
          {element.content}
        </div>
      )}
    </div>
  );
}

export const PageSurface = React.forwardRef<
  HTMLDivElement,
  {
    page: EditorialPage;
    elements: EditorialElement[];
    scale?: number;
    className?: string;
  }
>(function PageSurface({ page, elements, scale = 1, className = '' }, ref) {
  const sorted = [...elements]
    .filter((el) => !el.hidden)
    .sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div
      style={{
        width: `${page.width * scale}px`,
        height: `${page.height * scale}px`,
        position: 'relative',
        overflow: 'hidden',
      }}
      className={className}
    >
      <div
        ref={ref}
        style={{
          width: `${page.width}px`,
          height: `${page.height}px`,
          backgroundColor: page.backgroundColor,
          transform: scale !== 1 ? `scale(${scale})` : undefined,
          transformOrigin: 'top left',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {sorted.map((el) => (
          <div
            key={el.id}
            style={{
              position: 'absolute',
              left: `${el.x}px`,
              top: `${el.y}px`,
              width: `${el.width}px`,
              height: `${el.height}px`,
              transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
              zIndex: el.zIndex,
            }}
          >
            <EditorialElementView element={el} />
          </div>
        ))}
      </div>
    </div>
  );
});
