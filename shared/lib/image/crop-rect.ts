export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// area·frame·offset 은 화면(자르기 영역) 좌표, source 는 원본 픽셀이다. zoom 1 은 사진이 자르기 영역을 덮는 크기(object-fit: cover)다
interface CropAreaState {
  source: { width: number; height: number };
  area: { width: number; height: number };
  frame: CropRect;
  zoom: number;
  offset: { x: number; y: number };
}

function toDisplayScale({ source, area, zoom }: CropAreaState): number {
  return Math.max(area.width / source.width, area.height / source.height) * zoom;
}

function clampAxis(offset: number, areaLength: number, displayLength: number, frameStart: number, frameLength: number): number {
  const centeredStart = (areaLength - displayLength) / 2;
  const min = frameStart + frameLength - displayLength - centeredStart;
  const max = frameStart - centeredStart;
  return Math.min(max, Math.max(min, offset));
}

// 자르기 틀이 사진 밖으로 나가지 않게 끌기 위치를 사진 안쪽으로 되돌린다
export function clampCropOffset(state: CropAreaState): { x: number; y: number } {
  const scale = toDisplayScale(state);
  const { source, area, frame, offset } = state;
  return {
    x: clampAxis(offset.x, area.width, source.width * scale, frame.x, frame.width),
    y: clampAxis(offset.y, area.height, source.height * scale, frame.y, frame.height),
  };
}

export function toCropRect(state: CropAreaState): CropRect {
  const scale = toDisplayScale(state);
  const { source, area, frame } = state;
  const offset = clampCropOffset(state);
  const imageLeft = (area.width - source.width * scale) / 2 + offset.x;
  const imageTop = (area.height - source.height * scale) / 2 + offset.y;
  const width = Math.min(source.width, frame.width / scale);
  const height = Math.min(source.height, frame.height / scale);
  return {
    x: Math.min(source.width - width, Math.max(0, (frame.x - imageLeft) / scale)),
    y: Math.min(source.height - height, Math.max(0, (frame.y - imageTop) / scale)),
    width,
    height,
  };
}

export function toCenteredSquareCropRect({ width, height }: { width: number; height: number }): CropRect {
  const sideLength = Math.min(width, height);
  return { x: (width - sideLength) / 2, y: (height - sideLength) / 2, width: sideLength, height: sideLength };
}

export function isSmallImage(cropRect: CropRect, minLongSidePx: number): boolean {
  return Math.max(cropRect.width, cropRect.height) < minLongSidePx;
}
