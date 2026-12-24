'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';

import { ImageOption } from '@/components/common/image-option/image-option';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RadioGroup } from '@/components/ui/radio-group';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useReturnFocus } from '@/hooks/use-return-focus';
import { DEFAULT_IMAGE_COUNT, DEFAULT_IMAGE_SRC, type ClubImage, type ClubImageFieldKey } from '@/services/club';
import { ALLOWED_IMAGE_EXTENSION_LIST, ALLOWED_IMAGE_TYPE_LIST, MAX_UPLOAD_SIZE_BYTES } from '@/services/file';
import { decodeImageFile } from '@/shared/lib/image/decode-image-file';
import { isAllowedImageFile } from '@/shared/lib/image/is-allowed-image-file';

import { CLUB_IMAGE_DIALOG_TEXT, CLUB_IMAGE_FIELD_TEXT } from '../../constants';
import { useImageCrop } from '../../use-image-crop';
import { ClubImagePhotoPanel, type PhotoSelection } from '../club-image-photo-panel/club-image-photo-panel';
import { ClubImagePreview } from '../club-image-preview/club-image-preview';
import { ImageCropPanel } from '../image-crop-panel/image-crop-panel';

export interface ClubImageDialogProps {
  fieldKey: ClubImageFieldKey;
  clubImage: ClubImage;
  // 올린 사진을 쓰는 칸의 그림 주소다. 기본 이미지를 쓰는 칸에서는 보지 않는다
  previewUri: string;
  clubName: string;
  // 아래 둘은 이미 있는 모임의 이미지를 바꿀 때만 준다. 숨기지 않은 사진이 있으면 [사진첩에서] 탭을 둔다
  clubId?: number;
  photoSelectable?: boolean;
  isSaving: boolean;
  // 팝업을 둔 채 올린 사진의 저장이 실패할 때마다 1 씩 올린다. 실패하면 닫는 화면은 주지 않는다
  uploadFailedCount?: number;
  onDefaultImageSave: (defaultImageId: number) => void;
  onUploadSave: (file: Blob, filename: string) => void;
  onUploadFail: () => void;
  onClose: () => void;
  onFocusReturn?: () => void;
}

type ClubImageDialogTab = 'defaultImage' | 'photo' | 'upload';

const DEFAULT_IMAGE_ID_LIST = Array.from({ length: DEFAULT_IMAGE_COUNT }, (_, index) => index + 1);

const ACCEPT = [...ALLOWED_IMAGE_TYPE_LIST, ...ALLOWED_IMAGE_EXTENSION_LIST].join(',');

// 사진첩의 보기용에는 파일 이름이 없다
const PHOTO_FILE_NAME = 'photo.jpg';

const styles = {
  tabs: 'gap-5',
  tabContent: 'flex flex-col gap-5',
  coverGrid: 'grid-cols-2 gap-4',
  representativeGrid: 'grid-cols-4 gap-2 md:gap-4',
  coverOption: 'aspect-[24/7] w-full',
  representativeOption: 'aspect-square w-full',
  caption: 'text-label-13-regular text-text-tertiary',
  previewFill: 'object-cover',
  dropzone:
    'flex aspect-[592/300] w-full flex-col items-center justify-center gap-3 rounded-md border-[1.5px] border-dashed border-border-strong bg-bg-subtle',
  dropGuide: 'text-body-14-regular text-text-secondary',
  danger: 'text-label-13-regular text-text-danger',
};

export function ClubImageDialog({
  fieldKey,
  clubImage,
  previewUri,
  clubName,
  clubId,
  photoSelectable = false,
  isSaving,
  uploadFailedCount = 0,
  onDefaultImageSave,
  onUploadSave,
  onUploadFail,
  onClose,
  onFocusReturn,
}: ClubImageDialogProps) {
  const isCover = fieldKey === 'coverImage';
  const title = CLUB_IMAGE_FIELD_TEXT[fieldKey];

  // 팝업을 연 뒤에 사진이 생기거나 없어져도 탭이 늘거나 줄지 않게 여는 때의 값을 지킨다
  const [photoClubId] = useState(photoSelectable ? clubId : undefined);
  const [tab, setTab] = useState<ClubImageDialogTab>('defaultImage');
  const [selectedDefaultImageId, setSelectedDefaultImageId] = useState(clubImage.defaultImageId);
  const [photoSelection, setPhotoSelection] = useState<PhotoSelection | null>(null);
  const photoCrop = useImageCrop(fieldKey);
  const uploadCrop = useImageCrop(fieldKey);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [isFileInvalid, setIsFileInvalid] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [uploadFailedTab, setUploadFailedTab] = useState<ClubImageDialogTab | null>(null);
  const [handledUploadFailedCount, setHandledUploadFailedCount] = useState(uploadFailedCount);
  const selectFileButtonRef = useRef<HTMLButtonElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // 디코딩 중에 다른 파일을 고르거나 닫으면 늦게 끝난 결과를 버려야 한다
  const decodeSeqRef = useRef(0);
  const isBusy = isSaving || isCropping;
  const rememberSaveButton = useReturnFocus(isBusy, () => selectFileButtonRef.current?.focus({ preventScroll: true }));

  // 실패 문구가 다시 고르라고 하므로 자르던 사진을 비워 [파일 고르기] 나 사진첩 격자가 있는 상태로 돌린다
  if (handledUploadFailedCount !== uploadFailedCount) {
    setHandledUploadFailedCount(uploadFailedCount);
    setUploadFailedTab(tab);
    if (tab === 'photo') {
      photoCrop.changeBitmap(null);
    } else {
      uploadCrop.changeBitmap(null);
      setSourceFile(null);
    }
  }

  // 자르던 영역이 사라지면 대화상자가 초점을 자기 상자로 먼저 옮겨 초점을 잃은 것으로 보이지 않으므로 여기서 직접 옮긴다
  useEffect(() => {
    if (uploadFailedTab === 'upload') selectFileButtonRef.current?.focus({ preventScroll: true });
  }, [uploadFailedTab]);

  useEffect(
    () => () => {
      decodeSeqRef.current += 1;
    },
    []
  );

  const handleFileSelect = async (file: File) => {
    decodeSeqRef.current += 1;
    const seq = decodeSeqRef.current;
    setUploadFailedTab(null);
    uploadCrop.changeBitmap(null);
    setSourceFile(null);
    const isAllowed = isAllowedImageFile(file, {
      maxSizeBytes: MAX_UPLOAD_SIZE_BYTES,
      typeList: ALLOWED_IMAGE_TYPE_LIST,
      extensionList: ALLOWED_IMAGE_EXTENSION_LIST,
    });
    setIsFileInvalid(!isAllowed);
    if (!isAllowed) return;
    try {
      const decoded = await decodeImageFile(file);
      if (seq !== decodeSeqRef.current) return decoded.close();
      uploadCrop.changeBitmap(decoded);
      setSourceFile(file);
    } catch {
      if (seq === decodeSeqRef.current) setIsFileInvalid(true);
    }
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void handleFileSelect(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) void handleFileSelect(file);
  };

  const handleTabChange = (value: string) => {
    if (value === 'defaultImage' || value === 'photo' || value === 'upload') setTab(value);
  };

  const handlePhotoSelectionChange = (selection: PhotoSelection | null) => {
    setUploadFailedTab(null);
    setPhotoSelection(selection);
  };

  const handleSave = async () => {
    setUploadFailedTab(null);
    if (tab === 'defaultImage') {
      if (selectedDefaultImageId !== null) onDefaultImageSave(selectedDefaultImageId);
      return;
    }
    const crop = tab === 'photo' ? photoCrop : uploadCrop;
    const filename = tab === 'photo' ? PHOTO_FILE_NAME : sourceFile?.name;
    if (!crop.bitmap || filename === undefined) return;
    setIsCropping(true);
    try {
      onUploadSave(await crop.cropToJpeg(), filename);
    } catch {
      onUploadFail();
    } finally {
      setIsCropping(false);
    }
  };

  // 올리는 동안은 끝나야 닫힌다. 닫기를 막지 않으면 진행 중 업로드를 취소하는 동작을 따로 정해야 한다
  const handleOpenChange = (open: boolean) => {
    if (!open && !isBusy) onClose();
  };

  const preventWhileBusy = (event: Event) => {
    if (isBusy) event.preventDefault();
  };

  // 여는 버튼이 이 팝업 밖에 있어 라이브러리가 초점을 되돌릴 트리거가 없다
  const handleCloseAutoFocus = (event: Event) => {
    if (onFocusReturn === undefined) return;
    event.preventDefault();
    onFocusReturn();
  };

  const isSaveEnabledByTab: Readonly<Record<ClubImageDialogTab, boolean>> = {
    defaultImage: selectedDefaultImageId !== null,
    photo: photoCrop.bitmap !== null,
    upload: uploadCrop.bitmap !== null && !isFileInvalid,
  };
  const defaultPreviewSrc =
    selectedDefaultImageId !== null ? DEFAULT_IMAGE_SRC[selectedDefaultImageId][fieldKey] : previewUri;

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        onEscapeKeyDown={preventWhileBusy}
        onPointerDownOutside={preventWhileBusy}
        onCloseAutoFocus={handleCloseAutoFocus}
      >
        <DialogHeader closeLabel={CLUB_IMAGE_DIALOG_TEXT.CLOSE} isCloseDisabled={isBusy}>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <Tabs value={tab} onValueChange={handleTabChange} className={styles.tabs}>
          <TabsList>
            <TabsTrigger value="defaultImage" disabled={isBusy}>
              {CLUB_IMAGE_DIALOG_TEXT.TAB_DEFAULT_IMAGE}
            </TabsTrigger>
            {photoClubId !== undefined && (
              <TabsTrigger value="photo" disabled={isBusy}>
                {CLUB_IMAGE_DIALOG_TEXT.TAB_PHOTO}
              </TabsTrigger>
            )}
            <TabsTrigger value="upload" disabled={isBusy}>
              {CLUB_IMAGE_DIALOG_TEXT.TAB_UPLOAD}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="defaultImage" className={styles.tabContent}>
            <RadioGroup
              value={selectedDefaultImageId === null ? '' : String(selectedDefaultImageId)}
              onValueChange={(value) => setSelectedDefaultImageId(Number(value))}
              disabled={isBusy}
              aria-label={title}
              className={isCover ? styles.coverGrid : styles.representativeGrid}
            >
              {DEFAULT_IMAGE_ID_LIST.map((defaultImageId) => (
                <ImageOption
                  key={defaultImageId}
                  value={String(defaultImageId)}
                  src={DEFAULT_IMAGE_SRC[defaultImageId][fieldKey]}
                  alt={CLUB_IMAGE_DIALOG_TEXT.DEFAULT_IMAGE_OPTION(defaultImageId)}
                  sizes={isCover ? '288px' : '136px'}
                  className={isCover ? styles.coverOption : styles.representativeOption}
                />
              ))}
            </RadioGroup>
            <p className={styles.caption}>
              {clubImage.defaultImageId !== null
                ? CLUB_IMAGE_DIALOG_TEXT.CURRENT_DEFAULT_IMAGE(clubImage.defaultImageId)
                : CLUB_IMAGE_DIALOG_TEXT.CURRENT_UPLOADED_IMAGE}
            </p>
            <ClubImagePreview fieldKey={fieldKey} clubName={clubName}>
              <Image
                src={defaultPreviewSrc}
                alt=""
                fill
                sizes={isCover ? '592px' : '96px'}
                unoptimized={selectedDefaultImageId === null}
                className={styles.previewFill}
              />
            </ClubImagePreview>
          </TabsContent>
          {photoClubId !== undefined && (
            <TabsContent value="photo" className={styles.tabContent}>
              <ClubImagePhotoPanel
                clubId={photoClubId}
                fieldKey={fieldKey}
                clubName={clubName}
                crop={photoCrop}
                selection={photoSelection}
                isDisabled={isBusy}
                isUploadFailed={uploadFailedTab === 'photo'}
                onSelectionChange={handlePhotoSelectionChange}
              />
            </TabsContent>
          )}
          <TabsContent value="upload" className={styles.tabContent}>
            {uploadCrop.bitmap ? (
              <ImageCropPanel
                crop={uploadCrop}
                bitmap={uploadCrop.bitmap}
                fieldKey={fieldKey}
                clubName={clubName}
                isDisabled={isBusy}
              />
            ) : (
              <>
                <div className={styles.dropzone} onDragOver={(event) => event.preventDefault()} onDrop={handleDrop}>
                  <p className={styles.dropGuide}>{CLUB_IMAGE_DIALOG_TEXT.DROP_GUIDE}</p>
                  <Button
                    ref={selectFileButtonRef}
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {CLUB_IMAGE_DIALOG_TEXT.SELECT_FILE}
                  </Button>
                </div>
                {isFileInvalid && (
                  <p role="alert" className={styles.danger}>
                    {CLUB_IMAGE_DIALOG_TEXT.FILE_INVALID}
                  </p>
                )}
                {uploadFailedTab === 'upload' && (
                  <p role="alert" className={styles.danger}>
                    {CLUB_IMAGE_DIALOG_TEXT.IMAGE_UPLOAD_FAILED}
                  </p>
                )}
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPT}
              aria-label={CLUB_IMAGE_DIALOG_TEXT.FILE_INPUT_LABEL}
              className="sr-only"
              tabIndex={-1}
              onChange={handleFileInputChange}
            />
          </TabsContent>
        </Tabs>
        <DialogFooter>
          <Button type="button" variant="secondary" size="lg" disabled={isBusy} onClick={onClose}>
            {CLUB_IMAGE_DIALOG_TEXT.CANCEL}
          </Button>
          <Button
            type="button"
            size="lg"
            disabled={!isSaveEnabledByTab[tab]}
            isPending={isBusy}
            onClick={(event) => {
              rememberSaveButton(event);
              void handleSave();
            }}
          >
            {CLUB_IMAGE_DIALOG_TEXT.SAVE}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
