import { useRef, type ChangeEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ALLOWED_IMAGE_EXTENSION_LIST, ALLOWED_IMAGE_TYPE_LIST } from '@/services/file';
import { MAX_UPLOAD_PHOTO_COUNT, OUTSIDE_MEETING_PHOTO_TEXT, toPhotoGroupText } from '@/services/photo';

import { PHOTO_UPLOAD_DIALOG_TEXT, PHOTO_UPLOAD_ID } from './constants';
import { SelectedPhotoList } from './selected-photo-list';
import type { PhotoUploadFormProps } from './types';

const ACCEPT = [...ALLOWED_IMAGE_TYPE_LIST, ...ALLOWED_IMAGE_EXTENSION_LIST].join(',');

const OUTSIDE_MEETING_VALUE = 'outsideMeeting';

// 스크롤 상자는 바깥쪽 초점 테두리와 넓힌 누름 영역을 자른다. 팝업의 안쪽 여백과 간격을 빌려 그 자리를 둔다
const styles = {
  root: '@container relative -mx-6 -my-2 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-2 max-md:-mx-5 max-md:px-5',
  selectRow: 'flex shrink-0 items-center justify-between gap-3',
  // 그림 높이 32 는 그대로 두고 터치 타깃 44 는 투명한 의사요소로만 채운다
  select: 'before:absolute before:inset-x-0 before:-inset-y-[7px]',
  selectedCount: 'text-label-14-semibold text-text-secondary',
  // 읽어 주는 자리라 글이 없어도 남겨 두고, 그때는 간격만큼 당겨 자리를 차지하지 않게 한다
  selectGuide: '-mt-3 flex shrink-0 flex-col gap-0.5 text-label-13-regular text-text-danger empty:-mt-5',
  fixed: 'shrink-0',
  meetingSkeleton: 'h-12 rounded-md bg-bg-muted',
  meetingContent: 'max-w-(--radix-select-trigger-width)',
  meetingGuide: 'shrink-0 text-caption-12-regular text-text-tertiary',
  faceGuide: 'shrink-0 text-label-13-regular text-text-secondary',
} as const;

export function PhotoUploadForm({
  state,
  selectedCount,
  meetingList,
  selectedMeetingId,
  isSelectDisabled,
  isDialogDisabled,
  onSelect,
  onDelete,
  onMeetingChange,
}: PhotoUploadFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { photoList, excludedCount, limitCount, isUploading } = state;
  const uploadedCount = photoList.filter((photo) => photo.selectedPhotoStat === 'UPLOADED').length;

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = [...(event.target.files ?? [])];
    // 비워 두어야 뺀 사진을 다시 골라도 change 가 온다
    event.target.value = '';
    if (fileList.length > 0) onSelect(fileList);
  };

  return (
    <div className={styles.root}>
      <div className={styles.selectRow}>
        <Button
          id={PHOTO_UPLOAD_ID.SELECT}
          type="button"
          variant="secondary"
          size="sm"
          disabled={isSelectDisabled}
          className={styles.select}
          onClick={() => fileInputRef.current?.click()}
        >
          {PHOTO_UPLOAD_DIALOG_TEXT.SELECT}
        </Button>
        <span className={styles.selectedCount}>{PHOTO_UPLOAD_DIALOG_TEXT.SELECTED_COUNT(selectedCount)}</span>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ACCEPT}
          aria-label={PHOTO_UPLOAD_DIALOG_TEXT.FILE_INPUT_LABEL}
          className="sr-only"
          tabIndex={-1}
          onChange={handleFileInputChange}
        />
      </div>
      {photoList.length > 0 && (
        <SelectedPhotoList photoList={photoList} isDialogDisabled={isDialogDisabled} onDelete={onDelete} />
      )}
      <div role="status" className={styles.selectGuide}>
        {excludedCount > 0 && <p>{PHOTO_UPLOAD_DIALOG_TEXT.EXCLUDED(excludedCount)}</p>}
        {limitCount !== null && (
          <p>
            {limitCount < MAX_UPLOAD_PHOTO_COUNT
              ? PHOTO_UPLOAD_DIALOG_TEXT.REMAINING_COUNT_LIMITED(limitCount)
              : PHOTO_UPLOAD_DIALOG_TEXT.COUNT_LIMITED}
          </p>
        )}
      </div>
      <Field className={styles.fixed}>
        <FieldLabel htmlFor={PHOTO_UPLOAD_ID.MEETING}>{PHOTO_UPLOAD_DIALOG_TEXT.MEETING_LABEL}</FieldLabel>
        {meetingList === null ? (
          <div role="status" aria-label={PHOTO_UPLOAD_DIALOG_TEXT.MEETING_SKELETON_LABEL} className={styles.meetingSkeleton} />
        ) : (
          <Select
            value={selectedMeetingId === null ? OUTSIDE_MEETING_VALUE : String(selectedMeetingId)}
            disabled={isDialogDisabled}
            onValueChange={(value) => onMeetingChange(value === OUTSIDE_MEETING_VALUE ? null : Number(value))}
          >
            <SelectTrigger id={PHOTO_UPLOAD_ID.MEETING}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className={styles.meetingContent}>
              {meetingList.map((meeting) => (
                <SelectItem key={meeting.meetingId} value={String(meeting.meetingId)}>
                  {toPhotoGroupText(meeting)}
                </SelectItem>
              ))}
              <SelectItem value={OUTSIDE_MEETING_VALUE}>{OUTSIDE_MEETING_PHOTO_TEXT}</SelectItem>
            </SelectContent>
          </Select>
        )}
      </Field>
      <p className={styles.meetingGuide}>{PHOTO_UPLOAD_DIALOG_TEXT.MEETING_GUIDE}</p>
      <p className={styles.faceGuide}>{PHOTO_UPLOAD_DIALOG_TEXT.FACE_GUIDE}</p>
      <p role="status" className="sr-only">
        {isUploading && uploadedCount > 0 && PHOTO_UPLOAD_DIALOG_TEXT.UPLOADED_COUNT(photoList.length, uploadedCount)}
      </p>
    </div>
  );
}
