'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from 'react';

import { ImageOption } from '@/components/common/image-option/image-option';
import { MinusIcon } from '@/components/common/icons/minus-icon';
import { PlusIcon } from '@/components/common/icons/plus-icon';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { RadioGroup } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DEFAULT_IMAGE_COUNT, DEFAULT_IMAGE_SRC } from '@/services/club';
import { ALLOWED_IMAGE_EXTENSION_LIST, ALLOWED_IMAGE_TYPE_LIST, MAX_UPLOAD_SIZE_BYTES } from '@/services/file';
import { cropImageToJpeg } from '@/shared/lib/image/crop-image-to-jpeg';
import { clampCropOffset, isSmallImage, toCropRect } from '@/shared/lib/image/crop-rect';
import { decodeImageFile } from '@/shared/lib/image/decode-image-file';
import { isAllowedImageFile } from '@/shared/lib/image/is-allowed-image-file';

import {
  CLUB_IMAGE_DIALOG_TEXT,
  CLUB_IMAGE_FIELD_RULE,
  CLUB_REGISTER_TEXT,
  CROP_AREA,
  CROP_FRAME,
  ZOOM_PERCENT,
} from '../constants';
import type { ClubImageDialogProps } from '../types';
import { ImageCropArea } from './image-crop-area';

type ClubImageDialogTab = 'defaultImage' | 'upload';

const DEFAULT_IMAGE_ID_LIST = Array.from({ length: DEFAULT_IMAGE_COUNT }, (_, index) => index + 1);

const ACCEPT = [...ALLOWED_IMAGE_TYPE_LIST, ...ALLOWED_IMAGE_EXTENSION_LIST].join(',');

const INITIAL_OFFSET = { x: 0, y: 0 };

const styles = {
  tabs: 'gap-5',
  tabContent: 'flex flex-col gap-5',
  coverGrid: 'grid-cols-2 gap-4',
  representativeGrid: 'grid-cols-4 gap-2 md:gap-4',
  coverOption: 'aspect-[24/7] w-full',
  representativeOption: 'aspect-square w-full',
  caption: 'text-label-13-regular text-text-tertiary',
  preview: 'flex flex-col gap-2',
  previewLabel: 'text-label-13-semibold text-text-secondary',
  previewCaption: 'text-caption-12-regular text-text-tertiary',
  coverPreviewImage: 'relative aspect-[592/173] w-full overflow-hidden rounded-md bg-bg-muted',
  representativePreviewRow: 'flex items-center gap-5',
  representativePreviewImage: 'relative size-24 shrink-0 overflow-hidden rounded-md bg-bg-muted',
  representativePreviewName: 'min-w-0 truncate text-label-18-bold text-text-primary',
  previewFill: 'object-cover',
  canvas: 'absolute inset-0 size-full',
  dropzone:
    'flex aspect-[592/300] w-full flex-col items-center justify-center gap-3 rounded-md border-[1.5px] border-dashed border-border-strong bg-bg-subtle',
  dropGuide: 'text-body-14-regular text-text-secondary',
  selectFile: 'before:absolute before:inset-x-0 before:-inset-y-0.5',
  zoomRow: 'flex items-center gap-3',
  zoomIcon: 'shrink-0 text-text-secondary',
  zoomValue: 'shrink-0 text-label-13-medium text-text-secondary',
  danger: 'text-label-13-regular text-text-danger',
};

export function ClubImageDialog({
  fieldKey,
  fieldValue,
  clubName,
  isUploading,
  onDefaultImageSave,
  onUploadSave,
  onUploadFail,
  onClose,
}: ClubImageDialogProps) {
  const rule = CLUB_IMAGE_FIELD_RULE[fieldKey];
  const frame = CROP_FRAME[fieldKey];
  const isCover = fieldKey === 'coverImage';
  const title = isCover ? CLUB_REGISTER_TEXT.COVER_IMAGE : CLUB_REGISTER_TEXT.REPRESENTATIVE_IMAGE;

  const [tab, setTab] = useState<ClubImageDialogTab>('defaultImage');
  const [selectedDefaultImageId, setSelectedDefaultImageId] = useState(fieldValue.value.defaultImageId);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  const [isFileInvalid, setIsFileInvalid] = useState(false);
  const [zoomPercent, setZoomPercent] = useState<number>(ZOOM_PERCENT.MIN);
  const [offset, setOffset] = useState(INITIAL_OFFSET);
  const [isCropping, setIsCropping] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  // 디코딩 중에 다른 파일을 고르거나 닫으면 늦게 끝난 결과를 버려야 한다
  const decodeSeqRef = useRef(0);
  const isBusy = isUploading || isCropping;

  useEffect(() => () => bitmap?.close(), [bitmap]);
  useEffect(
    () => () => {
      decodeSeqRef.current += 1;
    },
    []
  );

  const cropState = bitmap
    ? {
        source: { width: bitmap.width, height: bitmap.height },
        area: CROP_AREA,
        frame,
        zoom: zoomPercent / 100,
        offset,
      }
    : null;
  const cropRect = cropState ? toCropRect(cropState) : null;
  const isSmall = cropRect !== null && isSmallImage(cropRect, rule.minLongSidePx);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !bitmap || !cropRect) return;
    const { width, height } = canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, cropRect.x, cropRect.y, cropRect.width, cropRect.height, 0, 0, canvas.width, canvas.height);
  }, [tab, bitmap, cropRect?.x, cropRect?.y, cropRect?.width, cropRect?.height]);

  const handleFileSelect = async (file: File) => {
    decodeSeqRef.current += 1;
    const seq = decodeSeqRef.current;
    setBitmap(null);
    setSourceFile(null);
    setZoomPercent(ZOOM_PERCENT.MIN);
    setOffset(INITIAL_OFFSET);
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
      setBitmap(decoded);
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
    if (value === 'defaultImage' || value === 'upload') setTab(value);
  };

  const handleZoomChange = (nextZoomPercent: number) => {
    setZoomPercent(nextZoomPercent);
    if (cropState) setOffset(clampCropOffset({ ...cropState, zoom: nextZoomPercent / 100 }));
  };

  const handleSave = async () => {
    if (tab === 'defaultImage') {
      if (selectedDefaultImageId !== null) onDefaultImageSave(selectedDefaultImageId);
      return;
    }
    if (!bitmap || !cropRect || !sourceFile) return;
    setIsCropping(true);
    try {
      const file = await cropImageToJpeg({
        source: bitmap,
        cropRect,
        ratio: rule.ratio,
        maxLongSidePx: rule.maxLongSidePx,
      });
      onUploadSave(file, sourceFile.name);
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

  const isSaveEnabled = tab === 'defaultImage' ? selectedDefaultImageId !== null : bitmap !== null && !isFileInvalid;
  const defaultPreviewSrc =
    selectedDefaultImageId !== null ? DEFAULT_IMAGE_SRC[selectedDefaultImageId][fieldKey] : fieldValue.previewUri;

  const renderPreview = (picture: ReactNode) =>
    isCover ? (
      <div className={styles.preview}>
        <p className={styles.previewLabel}>{CLUB_IMAGE_DIALOG_TEXT.COVER_PREVIEW_LABEL}</p>
        <div className={styles.coverPreviewImage}>{picture}</div>
        <p className={styles.previewCaption}>{CLUB_IMAGE_DIALOG_TEXT.COVER_PREVIEW_CAPTION}</p>
      </div>
    ) : (
      <div className={styles.preview}>
        <p className={styles.previewLabel}>{CLUB_IMAGE_DIALOG_TEXT.REPRESENTATIVE_PREVIEW_LABEL}</p>
        <div className={styles.representativePreviewRow}>
          <div className={styles.representativePreviewImage}>{picture}</div>
          <p className={styles.representativePreviewName}>
            {clubName.trim() || CLUB_IMAGE_DIALOG_TEXT.CLUB_NAME_FALLBACK}
          </p>
        </div>
        <p className={styles.previewCaption}>{CLUB_IMAGE_DIALOG_TEXT.REPRESENTATIVE_PREVIEW_CAPTION}</p>
      </div>
    );

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        onEscapeKeyDown={preventWhileBusy}
        onPointerDownOutside={preventWhileBusy}
      >
        <DialogHeader closeLabel={CLUB_IMAGE_DIALOG_TEXT.CLOSE} isCloseDisabled={isBusy}>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <Tabs value={tab} onValueChange={handleTabChange} className={styles.tabs}>
          <TabsList>
            <TabsTrigger value="defaultImage" disabled={isBusy}>
              {CLUB_IMAGE_DIALOG_TEXT.TAB_DEFAULT_IMAGE}
            </TabsTrigger>
            <TabsTrigger value="upload" disabled={isBusy}>
              {CLUB_IMAGE_DIALOG_TEXT.TAB_UPLOAD}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="defaultImage" className={styles.tabContent}>
            <RadioGroup
              value={selectedDefaultImageId === null ? '' : String(selectedDefaultImageId)}
              onValueChange={(value) => setSelectedDefaultImageId(Number(value))}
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
              {fieldValue.value.defaultImageId !== null
                ? CLUB_IMAGE_DIALOG_TEXT.CURRENT_DEFAULT_IMAGE(fieldValue.value.defaultImageId)
                : CLUB_IMAGE_DIALOG_TEXT.CURRENT_UPLOADED_IMAGE}
            </p>
            {renderPreview(
              <Image
                src={defaultPreviewSrc}
                alt=""
                fill
                sizes={isCover ? '592px' : '96px'}
                unoptimized={defaultPreviewSrc.startsWith('blob:')}
                className={styles.previewFill}
              />
            )}
          </TabsContent>
          <TabsContent value="upload" className={styles.tabContent}>
            {bitmap ? (
              <>
                <ImageCropArea
                  bitmap={bitmap}
                  fieldKey={fieldKey}
                  zoom={zoomPercent / 100}
                  offset={offset}
                  onOffsetChange={setOffset}
                />
                <div className={styles.zoomRow}>
                  <MinusIcon className={styles.zoomIcon} aria-hidden="true" />
                  <Slider
                    min={ZOOM_PERCENT.MIN}
                    max={ZOOM_PERCENT.MAX}
                    step={ZOOM_PERCENT.STEP}
                    value={[zoomPercent]}
                    onValueChange={([value]) => handleZoomChange(value)}
                    disabled={isBusy}
                    aria-label={CLUB_IMAGE_DIALOG_TEXT.ZOOM_LABEL}
                  />
                  <PlusIcon className={styles.zoomIcon} aria-hidden="true" />
                  <span className={styles.zoomValue}>{CLUB_IMAGE_DIALOG_TEXT.ZOOM_VALUE(zoomPercent)}</span>
                </div>
                {isSmall && <p className={styles.caption}>{CLUB_IMAGE_DIALOG_TEXT.SMALL_IMAGE}</p>}
                <p className={styles.caption}>{CLUB_IMAGE_DIALOG_TEXT.FACE_GUIDE}</p>
                {renderPreview(<canvas ref={previewCanvasRef} className={styles.canvas} aria-hidden="true" />)}
              </>
            ) : (
              <>
                <div className={styles.dropzone} onDragOver={(event) => event.preventDefault()} onDrop={handleDrop}>
                  <p className={styles.dropGuide}>{CLUB_IMAGE_DIALOG_TEXT.DROP_GUIDE}</p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    className={styles.selectFile}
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
          <Button type="button" size="lg" disabled={!isSaveEnabled} isPending={isBusy} onClick={() => void handleSave()}>
            {CLUB_IMAGE_DIALOG_TEXT.SAVE}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
