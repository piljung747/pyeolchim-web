import { getSessionChangeCount } from '@/services/auth';
import { isClubClosedError, isClubMemberRequiredError } from '@/services/club';
import { ALLOWED_IMAGE_EXTENSION_LIST, ALLOWED_IMAGE_TYPE_LIST, MAX_PHOTO_UPLOAD_SIZE_BYTES } from '@/services/file';
import {
  isPhotoCountExceededError,
  isPhotoRegisterRejectedError,
  MAX_UPLOAD_PHOTO_COUNT,
  type PhotoRegisterRequest,
} from '@/services/photo';
import { isAllowedImageFile } from '@/shared/lib/image/is-allowed-image-file';
import type { PreviewJpeg } from '@/shared/lib/image/to-preview-jpeg';

import type { PhotoUploadQueueParams, PhotoUploadResult, PhotoUploadState, SelectedPhotoItem } from './types';

const ALLOWED_PHOTO_RULE = {
  maxSizeBytes: MAX_PHOTO_UPLOAD_SIZE_BYTES,
  typeList: ALLOWED_IMAGE_TYPE_LIST,
  extensionList: ALLOWED_IMAGE_EXTENSION_LIST,
};

export const INITIAL_PHOTO_UPLOAD_STATE: PhotoUploadState = {
  photoList: [],
  excludedCount: 0,
  limitCount: null,
  isUploading: false,
  hasUnknownResult: false,
  isPhotoCountExceeded: false,
  registeredPhotoCount: 0,
};

export const isUploadFailed = ({ selectedPhotoStat }: SelectedPhotoItem): boolean =>
  selectedPhotoStat === 'UPLOAD_FAILED';

const isSameFile = (a: File, b: File): boolean =>
  a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

// 푸는 줄과 올리는 줄이 함께 돈다. 둘 다 한 장씩이고, 올릴 차례에 아직 풀지 않은 사진은 풀릴 때까지 기다린다
export const createPhotoUploadQueue = ({
  toPreviewJpeg,
  uploadFile,
  registerPhoto,
  onStateChange,
}: PhotoUploadQueueParams) => {
  const unknownResultBodyMap = new Map<number, PhotoRegisterRequest>();
  let state = INITIAL_PHOTO_UPLOAD_STATE;
  let lastPreviewJpegPromise: Promise<unknown> = Promise.resolve();
  let lastSelectedPhotoId = 0;
  let meetingId: number | null = null;
  let photoIdList: number[] = [];
  let sessionChangeCount = getSessionChangeCount();
  let excludedCountBeforeUpload = 0;
  let isClosed = false;

  const setState = (patch: Partial<PhotoUploadState>) => {
    if (isClosed) return;
    state = { ...state, ...patch };
    onStateChange(state);
  };

  // 갱신한 토큰도 401 이면 그 사진만 실패지만, 세션이 끝났으면 로그인 화면으로 가므로 이어서 올리지 않는다
  const isStopError = (error: unknown): boolean =>
    isClubClosedError(error) || isClubMemberRequiredError(error) || getSessionChangeCount() !== sessionChangeCount;

  const updatePhoto = (selectedPhotoId: number, patch: Partial<SelectedPhotoItem>) =>
    setState({
      photoList: state.photoList.map((photo) =>
        photo.selectedPhotoId === selectedPhotoId ? { ...photo, ...patch } : photo
      ),
    });

  const getPhotoListWithout = (selectedPhotoId: number) =>
    state.photoList.filter((photo) => photo.selectedPhotoId !== selectedPhotoId);

  const isSelected = (selectedPhotoId: number): boolean =>
    !isClosed && state.photoList.some((photo) => photo.selectedPhotoId === selectedPhotoId);

  const decode = async (selectedPhotoId: number, file: File): Promise<PreviewJpeg | null> => {
    if (!isSelected(selectedPhotoId)) return null;
    const previewJpeg = await toPreviewJpeg(file).catch(() => null);
    if (!isSelected(selectedPhotoId)) return null;
    if (previewJpeg !== null) updatePhoto(selectedPhotoId, { previewJpeg });
    else setState({ photoList: getPhotoListWithout(selectedPhotoId), excludedCount: state.excludedCount + 1 });
    return previewJpeg;
  };

  const selectFiles = (fileList: readonly File[], remainingPhotoCount: number): void => {
    const allowedFileList = fileList.filter((file) => isAllowedImageFile(file, ALLOWED_PHOTO_RULE));
    const keptPhotoList = state.photoList.filter((photo) => !isUploadFailed(photo));
    const newFileList = allowedFileList.filter(
      (file, index) =>
        !keptPhotoList.some((photo) => isSameFile(photo.file, file)) &&
        allowedFileList.findIndex((other) => isSameFile(other, file)) === index
    );
    const limitCount = Math.min(MAX_UPLOAD_PHOTO_COUNT, remainingPhotoCount);
    const addableCount = Math.max(0, limitCount - keptPhotoList.length);
    const newPhotoList = newFileList.slice(0, addableCount).map((file): SelectedPhotoItem => {
      lastSelectedPhotoId += 1;
      const selectedPhotoId = lastSelectedPhotoId;
      const previewJpegPromise = lastPreviewJpegPromise.then(() => decode(selectedPhotoId, file));
      lastPreviewJpegPromise = previewJpegPromise;
      return {
        selectedPhotoId,
        file,
        previewJpegPromise,
        previewJpeg: null,
        selectedPhotoStat: null,
        progressPercent: 0,
      };
    });
    setState({
      photoList: [...keptPhotoList, ...newPhotoList],
      excludedCount: fileList.length - allowedFileList.length,
      limitCount: newFileList.length > addableCount ? limitCount : null,
    });
  };

  const deleteSelectedPhoto = (selectedPhotoId: number): void =>
    setState({ photoList: getPhotoListWithout(selectedPhotoId), excludedCount: 0, limitCount: null });

  const uploadFiles = async (
    { selectedPhotoId, file }: SelectedPhotoItem,
    { blob }: PreviewJpeg
  ): Promise<Pick<PhotoRegisterRequest, 'originalFileId' | 'previewFileId'> | null> => {
    const updateProgress = (uploadedSizeBytes: number) =>
      updatePhoto(selectedPhotoId, { progressPercent: (uploadedSizeBytes / (file.size + blob.size)) * 100 });
    try {
      const originalFileId = await uploadFile({
        file,
        filename: file.name,
        filePurpose: 'CLUB_PHOTO_ORIGINAL',
        onProgress: ({ uploadedSizeBytes }) => updateProgress(uploadedSizeBytes),
      });
      if (isClosed) return null;
      const previewFileId = await uploadFile({
        file: blob,
        filename: file.name,
        filePurpose: 'CLUB_PHOTO_PREVIEW',
        onProgress: ({ uploadedSizeBytes }) => updateProgress(file.size + uploadedSizeBytes),
      });
      return { originalFileId, previewFileId };
    } catch (error) {
      if (isStopError(error)) throw error;
      return null;
    }
  };

  const register = async (selectedPhotoId: number, body: PhotoRegisterRequest): Promise<void> => {
    try {
      const { photoId } = await registerPhoto(body);
      photoIdList.push(photoId);
      unknownResultBodyMap.delete(selectedPhotoId);
      setState({ registeredPhotoCount: state.registeredPhotoCount + 1 });
      updatePhoto(selectedPhotoId, { selectedPhotoStat: 'UPLOADED' });
    } catch (error) {
      if (isStopError(error)) throw error;
      if (!isPhotoRegisterRejectedError(error)) {
        unknownResultBodyMap.set(selectedPhotoId, body);
        return updatePhoto(selectedPhotoId, { selectedPhotoStat: 'UNKNOWN_RESULT' });
      }
      unknownResultBodyMap.delete(selectedPhotoId);
      updatePhoto(selectedPhotoId, { selectedPhotoStat: 'UPLOAD_FAILED' });
      if (isPhotoCountExceededError(error)) setState({ isPhotoCountExceeded: true });
    }
  };

  const uploadPhotos = async (photoUploadReqId: string): Promise<void> => {
    for (const photo of state.photoList) {
      const { selectedPhotoId } = photo;
      if (state.isPhotoCountExceeded) {
        updatePhoto(selectedPhotoId, { selectedPhotoStat: 'UPLOAD_FAILED' });
        continue;
      }
      const previewJpeg = await photo.previewJpegPromise;
      if (isClosed) return;
      if (!previewJpeg) continue;
      updatePhoto(selectedPhotoId, { selectedPhotoStat: 'UPLOADING' });
      const uploadedFile = await uploadFiles(photo, previewJpeg);
      if (isClosed) return;
      if (uploadedFile === null) {
        updatePhoto(selectedPhotoId, { selectedPhotoStat: 'UPLOAD_FAILED' });
        continue;
      }
      await register(selectedPhotoId, {
        photoUploadReqId,
        meetingId,
        ...uploadedFile,
        previewWidthPx: previewJpeg.widthPx,
        previewHeightPx: previewJpeg.heightPx,
      });
      if (isClosed) return;
    }
  };

  // 가득 찼다고 거부돼도 멈추지 않는다. 나머지는 이미 등록된 사진일 수 있다
  const retryUnknownResults = async (): Promise<void> => {
    for (const [selectedPhotoId, body] of [...unknownResultBodyMap]) {
      await register(selectedPhotoId, body);
      if (isClosed) return;
    }
    if (unknownResultBodyMap.size === 0) return;
    setState({ photoList: state.photoList.filter((photo) => photo.selectedPhotoStat !== 'UPLOADED') });
  };

  const run = async (task: () => Promise<void>): Promise<PhotoUploadResult> => {
    let stopError: unknown = null;
    sessionChangeCount = getSessionChangeCount();
    setState({ isUploading: true, hasUnknownResult: false });
    try {
      await task();
    } catch (error) {
      stopError = error;
    }
    const failedCount = state.photoList.filter(isUploadFailed).length;
    const hasUnknownResult = unknownResultBodyMap.size > 0;
    const hasExcludedPhoto = state.excludedCount > excludedCountBeforeUpload;
    const isAllUploaded = photoIdList.length > 0 && failedCount === 0 && !hasUnknownResult;
    const isClosing = stopError !== null || (isAllUploaded && !hasExcludedPhoto);
    // 뺀 사진 없이 모두 올라가면 사진첩을 다시 받고 닫을 때까지, 멈추면 바로 닫을 때까지 잠근 채로 둔다
    if (!isClosing) {
      setState({
        photoList: hasUnknownResult ? state.photoList : state.photoList.filter(isUploadFailed),
        isUploading: false,
        hasUnknownResult,
      });
    }
    return {
      meetingId,
      photoIdList,
      hasExcludedPhoto,
      failedCount,
      hasUnknownResult,
      isPhotoCountExceeded: state.isPhotoCountExceeded,
      stopError,
    };
  };

  const upload = (selectedMeetingId: number | null): Promise<PhotoUploadResult> => {
    meetingId = selectedMeetingId;
    photoIdList = [];
    excludedCountBeforeUpload = state.excludedCount;
    setState({
      photoList: state.photoList.map((photo) => ({ ...photo, selectedPhotoStat: 'WAITING' })),
      limitCount: null,
    });
    return run(() => uploadPhotos(crypto.randomUUID()));
  };

  return {
    selectFiles,
    deleteSelectedPhoto,
    upload,
    retry: () => run(retryUnknownResults),
    getIsUploading: () => state.isUploading,
    getIsClosed: () => isClosed,
    setIsClosed: (value: boolean) => {
      isClosed = value;
    },
  };
};
