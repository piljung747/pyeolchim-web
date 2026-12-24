import { useRef, useState } from 'react';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { useDeleteRecordComment } from '@/hooks/queries/record/use-record-queries';
import { focusFirst } from '@/hooks/use-focus-after-render';

import { RECORD_COMMENT_SECTION_TEXT } from '../constants';
import type { RecordCommentSectionProps } from '../types';
import { RecordCommentDeleteAlert } from './record-comment-delete-alert';
import { RecordCommentForm } from './record-comment-form';
import { RecordCommentRow } from './record-comment-row';
import { useRecordErrorToast } from './use-record-error-toast';

const styles = {
  root: 'max-md:gap-3.5 max-md:border-t-3 max-md:border-bg-sunken max-md:px-5 max-md:pt-6 max-md:pb-7 max-md:[&_h2]:text-label-17-bold',
  commentList: 'flex flex-col max-md:gap-3.5',
  empty: 'text-body-14-regular text-text-tertiary',
} as const;

export function RecordCommentSection({
  clubId,
  recordId,
  commentList,
  isFailed,
  isWritable,
  onRetry,
}: RecordCommentSectionProps) {
  const showRecordErrorToast = useRecordErrorToast();
  const deleteMutation = useDeleteRecordComment(clubId, recordId);
  const [deletingCommentId, setDeletingCommentId] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement | null>(null);

  const handleDelete = () => {
    if (deletingCommentId === null) return;
    deleteMutation.mutate(deletingCommentId, {
      onSuccess: () => setDeletingCommentId(null),
      onError: showRecordErrorToast,
    });
  };

  const renderCommentList = () => {
    if (commentList === undefined) {
      return isFailed ? <SectionFailed onRetry={onRetry} /> : <SectionSkeleton variant="list" count={1} />;
    }
    if (commentList.length === 0) {
      return (
        <p className={styles.empty}>{isWritable ? RECORD_COMMENT_SECTION_TEXT.EMPTY : RECORD_COMMENT_SECTION_TEXT.EMPTY_READ_ONLY}</p>
      );
    }
    return (
      <ul className={styles.commentList}>
        {commentList.map((comment) => (
          <RecordCommentRow
            key={comment.commentId}
            comment={comment}
            isWritable={isWritable}
            onDelete={(menuButton) => {
              deleteButtonRef.current = menuButton;
              setDeletingCommentId(comment.commentId);
            }}
          />
        ))}
      </ul>
    );
  };

  return (
    <SectionFrame
      title={
        commentList === undefined
          ? RECORD_COMMENT_SECTION_TEXT.TITLE
          : RECORD_COMMENT_SECTION_TEXT.TITLE_WITH_COUNT(commentList.length)
      }
      className={styles.root}
    >
      {renderCommentList()}
      {isWritable && <RecordCommentForm clubId={clubId} recordId={recordId} inputRef={inputRef} />}
      <RecordCommentDeleteAlert
        isOpen={isWritable && deletingCommentId !== null}
        isPending={deleteMutation.isPending}
        onClose={() => setDeletingCommentId(null)}
        onConfirm={handleDelete}
        onFocusReturn={() => focusFirst([deleteButtonRef.current, inputRef.current])}
      />
    </SectionFrame>
  );
}
