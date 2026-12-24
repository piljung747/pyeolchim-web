import { randomUUID } from 'node:crypto';

import { expect, type Locator, type Page } from '@playwright/test';

import { buildHeaders, type ApiResponse } from './backend';
import { loginByApi, requestByApi, type ClubTestAccount } from './club';

export const PHOTO_API_PATH = {
  FILE_TUS: '/v1/files/tus',
  PHOTOS: (clubId: number) => `/v1/clubs/${clubId}/photos`,
  PHOTO: (clubId: number, photoId: number) => `/v1/clubs/${clubId}/photos/${photoId}`,
  PHOTO_HIDDEN: (clubId: number, photoId: number) => `/v1/clubs/${clubId}/photos/${photoId}/hidden`,
} as const;

export const PHOTO_ROUTE = {
  PHOTOS: (clubId: number) => `/clubs/${clubId}/photos`,
} as const;

const TUS_VERSION = '1.0.0';
const PHOTO_SIZE_PX = { width: 640, height: 480 } as const;
const MAX_UPLOAD_PHOTO_COUNT = 20;
const ALBUM_FILL_LANE_COUNT = 4;
const COLOR_TOLERANCE = 24;
const COLOR_TIMEOUT_MS = 15_000;

type Rgb = readonly [number, number, number];

const PHOTO_COLOR = {
  red: [224, 32, 32],
  green: [32, 160, 64],
  blue: [32, 64, 224],
  yellow: [240, 208, 32],
  magenta: [208, 48, 192],
  cyan: [32, 192, 208],
  orange: [240, 128, 32],
} as const satisfies Record<string, Rgb>;

export type PhotoColor = keyof typeof PHOTO_COLOR;

export const PHOTO_COLOR_LIST = Object.keys(PHOTO_COLOR) as PhotoColor[];

export const PHOTO_OVERLAY = {
  HIDDEN: { rgb: [255, 255, 255], alpha: 0.6 },
  UPLOAD_FAILED: { rgb: [0, 0, 0], alpha: 0.55 },
} as const satisfies Record<string, { rgb: Rgb; alpha: number }>;

export interface PhotoFile {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

// 사진 칸의 접근성 이름은 올린 사람과 날짜뿐이라 같은 사람의 사진을 가리지 못한다. 한 색으로 칠한 사진을 만들어 색으로 가린다
export async function drawPhotoFile(page: Page, color: PhotoColor, name = `${color}.jpg`): Promise<PhotoFile> {
  const mimeType = name.endsWith('.png') ? 'image/png' : 'image/jpeg';
  const dataUri = await page.evaluate(
    ({ rgb, type, width, height }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('2d 컨텍스트를 만들지 못했다');
      context.fillStyle = `rgb(${rgb.join(',')})`;
      context.fillRect(0, 0, width, height);
      return canvas.toDataURL(type);
    },
    { rgb: [...PHOTO_COLOR[color]], type: mimeType, ...PHOTO_SIZE_PX }
  );
  return { name, mimeType, buffer: Buffer.from(dataUri.split(',')[1], 'base64') };
}

async function readCenterRgb(target: Locator): Promise<number[]> {
  const screenshot = await target.screenshot({ animations: 'disabled', timeout: COLOR_TIMEOUT_MS });
  return target.page().evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const context = new OffscreenCanvas(1, 1).getContext('2d');
    if (!context) throw new Error('2d 컨텍스트를 만들지 못했다');
    context.drawImage(bitmap, Math.floor(bitmap.width / 2), Math.floor(bitmap.height / 2), 1, 1, 0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  }, screenshot.toString('base64'));
}

// 받은 그림이 아니라 화면에 보이는 색을 본다. 막이 덮이지 않거나 그림을 받지 못한 칸은 색이 다르다
export async function expectPhotoColor(
  target: Locator,
  color: PhotoColor,
  overlay?: (typeof PHOTO_OVERLAY)[keyof typeof PHOTO_OVERLAY]
): Promise<void> {
  const expected = PHOTO_COLOR[color].map((channel, index) =>
    overlay ? Math.round(channel * (1 - overlay.alpha) + overlay.rgb[index] * overlay.alpha) : channel
  );
  await expect(async () => {
    const shown = await readCenterRgb(target);
    const maxDiff = Math.max(...expected.map((channel, index) => Math.abs(channel - shown[index])));
    expect(maxDiff, `가운데 색이 ${color}(${expected.join(', ')}) 다. 보인 색 ${shown.join(', ')}`).toBeLessThanOrEqual(
      COLOR_TOLERANCE
    );
  }).toPass({ timeout: COLOR_TIMEOUT_MS });
}

async function uploadFileByApi(
  apiPage: Page,
  apiOrigin: string,
  accessToken: string,
  filePurpose: 'CLUB_PHOTO_ORIGINAL' | 'CLUB_PHOTO_PREVIEW',
  { name, buffer }: PhotoFile
): Promise<string> {
  const headers = { ...buildHeaders(accessToken), 'Tus-Resumable': TUS_VERSION };
  const metadata = Object.entries({ filePurpose, filename: name })
    .map(([key, value]) => `${key} ${Buffer.from(value).toString('base64')}`)
    .join(',');
  const created = await apiPage.request.post(`${apiOrigin}${PHOTO_API_PATH.FILE_TUS}`, {
    headers: { ...headers, 'Upload-Length': String(buffer.length), 'Upload-Metadata': metadata },
  });
  expect(created.status(), `${filePurpose} 업로드 생성 응답 ${await created.text()}`).toBe(201);
  const fileId = created.headers().location.split('/').pop() ?? '';
  const uploaded = await apiPage.request.patch(`${apiOrigin}${PHOTO_API_PATH.FILE_TUS}/${fileId}`, {
    data: buffer,
    headers: { ...headers, 'Content-Type': 'application/offset+octet-stream', 'Upload-Offset': '0' },
  });
  expect(uploaded.status(), `${filePurpose} 업로드 응답 ${await uploaded.text()}`).toBe(204);
  return fileId;
}

// 보기용은 JPEG 라야 해서 JPEG 만 받고 원본과 같은 파일을 쓴다. 사진첩에는 뒤에 올린 것이 앞에 온다
export async function registerPhotosByApi(
  apiPage: Page,
  uploader: ClubTestAccount,
  clubId: number,
  photoFileList: readonly PhotoFile[],
  meetingId: number | null = null
): Promise<number[]> {
  const { apiOrigin } = uploader;
  const accessToken = await loginByApi(apiPage, uploader);
  const photoUploadReqId = randomUUID();
  const photoIdList: number[] = [];
  for (const photoFile of photoFileList) {
    const response = await apiPage.request.post(`${apiOrigin}${PHOTO_API_PATH.PHOTOS(clubId)}`, {
      data: {
        photoUploadReqId,
        meetingId,
        originalFileId: await uploadFileByApi(apiPage, apiOrigin, accessToken, 'CLUB_PHOTO_ORIGINAL', photoFile),
        previewFileId: await uploadFileByApi(apiPage, apiOrigin, accessToken, 'CLUB_PHOTO_PREVIEW', photoFile),
        previewWidthPx: PHOTO_SIZE_PX.width,
        previewHeightPx: PHOTO_SIZE_PX.height,
      },
      headers: buildHeaders(accessToken),
    });
    expect(response.status(), `사진 등록 응답 ${await response.text()}`).toBe(200);
    photoIdList.push(((await response.json()) as ApiResponse<{ photoId: number }>).data.photoId);
  }
  return photoIdList;
}

export async function registerColorPhotosByApi(
  apiPage: Page,
  uploader: ClubTestAccount,
  clubId: number,
  colorList: readonly PhotoColor[],
  meetingId: number | null = null
): Promise<number[]> {
  const photoFileList = await Promise.all(colorList.map((color) => drawPhotoFile(apiPage, color)));
  return registerPhotosByApi(apiPage, uploader, clubId, photoFileList, meetingId);
}

// 같은 요청 번호로는 20장까지만 등록된다. 짧은 액세스 TTL 안에 끝나게 20장마다 다시 로그인한다
export async function fillPhotoAlbumByApi(
  apiPage: Page,
  uploader: ClubTestAccount,
  clubId: number,
  photoCount: number
): Promise<void> {
  const photoFile = await drawPhotoFile(apiPage, 'orange');
  let remainingPhotoCount = photoCount;
  const runLane = async () => {
    while (remainingPhotoCount > 0) {
      const batchPhotoCount = Math.min(MAX_UPLOAD_PHOTO_COUNT, remainingPhotoCount);
      remainingPhotoCount -= batchPhotoCount;
      await registerPhotosByApi(apiPage, uploader, clubId, Array<PhotoFile>(batchPhotoCount).fill(photoFile));
    }
  };
  await Promise.all(Array.from({ length: ALBUM_FILL_LANE_COUNT }, runLane));
}

export async function deletePhotoByApi(
  apiPage: Page,
  testAccount: ClubTestAccount,
  clubId: number,
  photoId: number
): Promise<void> {
  await requestByApi(apiPage, testAccount, 'DELETE', PHOTO_API_PATH.PHOTO(clubId, photoId));
}

export async function hidePhotoByApi(
  apiPage: Page,
  manager: ClubTestAccount,
  clubId: number,
  photoId: number
): Promise<void> {
  await requestByApi(apiPage, manager, 'PUT', PHOTO_API_PATH.PHOTO_HIDDEN(clubId, photoId), { hidden: true });
}
