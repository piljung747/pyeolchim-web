// 백엔드가 경로를 바꿨을 때 고칠 곳이 하나여야 하므로 경로는 여기에만 쓴다
export const FILE_API = {
  TUS: '/v1/files/tus',
  PUBLIC: (fileId: string) => `/v1/files/public/${fileId}`,
  PHOTO: (fileId: string) => `/v1/files/photos/${fileId}`,
  PHOTO_THUMBNAIL: (fileId: string) => `/v1/files/photos/${fileId}/thumbnail`,
} as const;

export const FILE_ERROR_CODE = {
  FILE_NOT_FOUND: '300004',
} as const;

export const MAX_UPLOAD_SIZE_BYTES = 10_485_760;

export const MAX_PHOTO_UPLOAD_SIZE_BYTES = 20_971_520;

// 허용 형식이 JPG · PNG · HEIC 뿐이라 .heif · image/heif 는 받지 않는다
export const ALLOWED_IMAGE_TYPE_LIST: readonly string[] = ['image/jpeg', 'image/png', 'image/heic'];

export const ALLOWED_IMAGE_EXTENSION_LIST: readonly string[] = ['.jpg', '.jpeg', '.png', '.heic'];

export const ALLOWED_PROFILE_IMAGE_TYPE_LIST: readonly string[] = ['image/jpeg', 'image/png'];

export const ALLOWED_PROFILE_IMAGE_EXTENSION_LIST: readonly string[] = ['.jpg', '.jpeg', '.png'];

export const REPRESENTATIVE_IMAGE_RATIO = { width: 1, height: 1 } as const;

export const COVER_IMAGE_RATIO = { width: 24, height: 7 } as const;

export const MAX_REPRESENTATIVE_IMAGE_LONG_SIDE_PX = 1024;

export const MAX_COVER_IMAGE_LONG_SIDE_PX = 2048;

export const MAX_PHOTO_PREVIEW_LONG_SIDE_PX = 2048;

export const MAX_PROFILE_IMAGE_LONG_SIDE_PX = 512;

export const MIN_REPRESENTATIVE_IMAGE_LONG_SIDE_PX = 400;

export const MIN_COVER_IMAGE_LONG_SIDE_PX = 800;
