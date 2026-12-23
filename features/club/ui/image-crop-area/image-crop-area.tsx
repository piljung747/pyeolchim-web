'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';

import type { ClubImageFieldKey } from '@/services/club';
import { clampCropOffset } from '@/shared/lib/image/crop-rect';

import { CLUB_IMAGE_DIALOG_TEXT, CROP_AREA, CROP_FRAME } from '../../constants';

export interface ImageCropAreaProps {
  bitmap: ImageBitmap;
  fieldKey: ClubImageFieldKey;
  zoom: number;
  offset: { x: number; y: number };
  onOffsetChange: (offset: { x: number; y: number }) => void;
}

const CROP_GUIDE_TOP = 268;

const toPercent = (value: number, total: number) => `${(value / total) * 100}%`;

const styles = {
  area: 'relative aspect-[592/300] w-full cursor-grab touch-none overflow-hidden rounded-md select-none active:cursor-grabbing',
  canvas: 'absolute inset-0 size-full',
  dim: 'absolute inset-0 bg-text-primary/20',
  frame: 'absolute border-2 border-dashed border-text-on-brand',
  guide: 'absolute inset-x-0 text-center text-label-13-medium text-text-on-brand',
};

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  startOffset: { x: number; y: number };
}

// 끌기 위치는 웹 크기(592x300) 기준으로 들고, 375 폭에서는 그리는 배율만 줄인다. 그래서 자를 영역 계산은 폭과 무관하다
export function ImageCropArea({ bitmap, fieldKey, zoom, offset, onOffsetChange }: ImageCropAreaProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const [areaWidth, setAreaWidth] = useState<number>(CROP_AREA.width);
  const frame = CROP_FRAME[fieldKey];

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const observer = new ResizeObserver(([entry]) => setAreaWidth(entry.contentRect.width));
    observer.observe(area);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const pixelRatio = window.devicePixelRatio || 1;
    const viewScale = areaWidth / CROP_AREA.width;
    canvas.width = Math.round(areaWidth * pixelRatio);
    canvas.height = Math.round(CROP_AREA.height * viewScale * pixelRatio);
    const displayScale =
      Math.max(CROP_AREA.width / bitmap.width, CROP_AREA.height / bitmap.height) * zoom;
    const drawWidth = bitmap.width * displayScale;
    const drawHeight = bitmap.height * displayScale;
    context.setTransform(pixelRatio * viewScale, 0, 0, pixelRatio * viewScale, 0, 0);
    context.clearRect(0, 0, CROP_AREA.width, CROP_AREA.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(
      bitmap,
      (CROP_AREA.width - drawWidth) / 2 + offset.x,
      (CROP_AREA.height - drawHeight) / 2 + offset.y,
      drawWidth,
      drawHeight
    );
  }, [bitmap, zoom, offset.x, offset.y, areaWidth]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, startOffset: offset };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const viewScale = areaWidth / CROP_AREA.width;
    onOffsetChange(
      clampCropOffset({
        source: { width: bitmap.width, height: bitmap.height },
        area: CROP_AREA,
        frame,
        zoom,
        offset: {
          x: drag.startOffset.x + (event.clientX - drag.startX) / viewScale,
          y: drag.startOffset.y + (event.clientY - drag.startY) / viewScale,
        },
      })
    );
  };

  const handlePointerEnd = () => {
    dragRef.current = null;
  };

  return (
    <div
      ref={areaRef}
      className={styles.area}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      <div className={styles.dim} />
      <div
        className={styles.frame}
        style={{
          left: toPercent(frame.x, CROP_AREA.width),
          top: toPercent(frame.y, CROP_AREA.height),
          width: toPercent(frame.width, CROP_AREA.width),
          height: toPercent(frame.height, CROP_AREA.height),
        }}
      />
      <p className={styles.guide} style={{ top: toPercent(CROP_GUIDE_TOP, CROP_AREA.height) }}>
        {CLUB_IMAGE_DIALOG_TEXT.CROP_GUIDE}
      </p>
    </div>
  );
}
