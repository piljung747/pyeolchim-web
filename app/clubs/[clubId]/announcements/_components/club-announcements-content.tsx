'use client';

import { useRef, useState, type MouseEvent } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import {
  useAnnouncements,
  useDeleteAnnouncement,
  useIsAnnouncementsInvalidated,
} from '@/hooks/queries/club/use-announcement-queries';
import { useLeaveWarning } from '@/hooks/use-leave-warning';
import { useReturnFocus } from '@/hooks/use-return-focus';
import { useSingleRequest } from '@/hooks/use-single-request';
import { isUnauthorizedError } from '@/services/auth';
import { isClubMemberRequiredError } from '@/services/club';

import { NotFoundView } from '../../../../_components/not-found-view';
import { ClubFrame } from '../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../constants';
import { ANNOUNCEMENT_ID, CLUB_ANNOUNCEMENTS_TEXT } from '../constants';
import type { AnnouncementItem, ClubAnnouncementsContentProps } from '../types';
import { AnnouncementDeleteAlert } from './announcement-delete-alert';
import { AnnouncementFormCancelAlert } from './announcement-form-cancel-alert';
import { getAnnouncementItemList } from './announcement-form-state';
import { ClubAnnouncementsView } from './club-announcements-view';
import { useAnnouncementErrorToast } from './use-announcement-error-toast';
import { useAnnouncementFocus } from './use-announcement-focus';
import { useAnnouncementForm } from './use-announcement-form';

export function ClubAnnouncementsContent({ clubId }: ClubAnnouncementsContentProps) {
  const { showToast } = useToast();
  const showAnnouncementErrorToast = useAnnouncementErrorToast();
  // ClubFrame 콜백은 모임 조회가 온 뒤에야 불리므로, 콜백 안에서만 읽으면 TanStack 이 속성을 추적하지 않아 먼저 온 응답이 그려지지 않는다
  const { data, error, isError, hasNextPage, fetchStatus, fetchNextPage, refetch } = useAnnouncements(clubId);
  const isAnnouncementsInvalidated = useIsAnnouncementsInvalidated(clubId);
  // 응답을 기다리는 동안 줄과 상자가 사라져도 결과를 받을 수 있게 변경은 모두 여기에 둔다
  const deleteMutation = useDeleteAnnouncement(clubId);
  const deleteRequest = useSingleRequest();
  const { focusTarget, setFocusTarget, requestFocus } = useAnnouncementFocus();
  const { form, formProps, isChanged, isSubmitting, openForm, cancelFormOpening, cancelAlertProps } =
    useAnnouncementForm({ clubId, data, fetchStatus, refetch, requestFocus, setFocusTarget });
  const [expandedByAnnouncementId, setExpandedByAnnouncementId] = useState<Readonly<Record<number, boolean>>>({});
  const [deletingAnnouncementId, setDeletingAnnouncementId] = useState<number | null>(null);
  const [isMorePending, setIsMorePending] = useState(false);
  const lastAnnouncementIdRef = useRef(0);

  const isClubMemberRequired = isClubMemberRequiredError(error);
  useLeaveWarning(isChanged && !isClubMemberRequired, { isLinkIncluded: true });

  const announcementItemList =
    data === undefined ? null : getAnnouncementItemList(data.pinnedAnnouncement, data.announcementList, form);

  // 마지막 쪽을 받으면 누른 [더 보기] 가 사라지므로 새로 보인 첫 공지로 옮긴다
  const rememberMoreButton = useReturnFocus(isMorePending, () => {
    // 보이던 마지막 공지가 그 사이 지워졌을 수 있어, 같은 공지를 찾지 않고 그보다 앞서 올린 첫 공지를 찾는다
    const nextAnnouncement = data?.announcementList.find(
      ({ announcementId }) => announcementId < lastAnnouncementIdRef.current
    );
    setFocusTarget(nextAnnouncement === undefined ? [] : [ANNOUNCEMENT_ID.TOGGLE(nextAnnouncement.announcementId)]);
    focusTarget();
  });

  if (isClubMemberRequired) return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />;

  const setExpanded = (announcementId: number, isExpanded: boolean) =>
    setExpandedByAnnouncementId((current) => ({ ...current, [announcementId]: isExpanded }));

  const handleRegister = () => {
    if (form === null || form.announcement !== null) return openForm('register');
    // 결과를 모르는 동안에는 칸이 잠겨 있어 [올리기] 가 초점을 받는다
    setFocusTarget([ANNOUNCEMENT_ID.FORM_TITLE, ANNOUNCEMENT_ID.FORM_SUBMIT]);
    focusTarget();
  };

  const handleToggle = ({ announcement: { announcementId }, isPinned }: AnnouncementItem) =>
    setExpanded(announcementId, !(expandedByAnnouncementId[announcementId] ?? isPinned));

  const handleUpdate = ({ announcement: { announcementId } }: AnnouncementItem) => {
    setExpanded(announcementId, true);
    openForm(announcementId);
  };

  const handleDeleteClick = (announcementId: number) => {
    cancelFormOpening();
    setFocusTarget([ANNOUNCEMENT_ID.DELETE(announcementId)]);
    setDeletingAnnouncementId(announcementId);
  };

  const handleDeleteAlertClose = () => {
    setDeletingAnnouncementId(null);
    if (isAnnouncementsInvalidated()) void refetch({ cancelRefetch: false });
  };

  const handleDelete = () => {
    if (deletingAnnouncementId === null || !deleteRequest.start()) return;
    deleteMutation.mutate(deletingAnnouncementId, {
      onSuccess: () => {
        setDeletingAnnouncementId(null);
        showToast({ message: CLUB_ANNOUNCEMENTS_TEXT.DELETED });
        requestFocus([]);
      },
      onError: showAnnouncementErrorToast,
      onSettled: deleteRequest.finish,
    });
  };

  const handleMoreClick = async (event: MouseEvent<HTMLButtonElement>) => {
    rememberMoreButton(event);
    lastAnnouncementIdRef.current = data?.announcementList.at(-1)?.announcementId ?? 0;
    setIsMorePending(true);
    // fetchNextPage 는 돌거나 멈춘 다시 받기를 끊고, 다음 쪽만 받고도 낡음 표시를 지운다. 그래서 전체를 먼저 다시 받는다
    const isRefetchRequired = isAnnouncementsInvalidated() || fetchStatus !== 'idle';
    const refetched = isRefetchRequired ? await refetch({ cancelRefetch: false }) : null;
    const result = isAnnouncementsInvalidated() ? refetched : await fetchNextPage();
    setIsMorePending(false);
    if (result?.isError) showAnnouncementErrorToast(result.error);
  };

  // 권한이 바뀌어 거부되면 다시 받은 목록에서 '삭제' 가 사라지므로 알럿도 함께 닫는다
  const isDeleteAlertOpen =
    announcementItemList?.some(
      ({ announcement }) => announcement.announcementId === deletingAnnouncementId && announcement.writable
    ) ?? false;

  return (
    <>
      <ClubFrame clubId={clubId} selectedTab="announcements">
        {() => (
          <ClubAnnouncementsView
            announcementItemList={announcementItemList}
            isFailed={isError && !isUnauthorizedError(error)}
            isRegisterable={data?.announcementRegisterable ?? false}
            isRegisterFormOpen={form !== null && form.announcement === null}
            updatingAnnouncementId={form?.announcement?.announcementId ?? null}
            formProps={formProps}
            expandedByAnnouncementId={expandedByAnnouncementId}
            isSubmitting={isSubmitting}
            hasNextPage={hasNextPage}
            isMorePending={isMorePending}
            onRetry={() => void refetch()}
            onRegister={handleRegister}
            onToggle={handleToggle}
            onUpdate={handleUpdate}
            onDelete={handleDeleteClick}
            onMoreClick={(event) => void handleMoreClick(event)}
          />
        )}
      </ClubFrame>
      <AnnouncementFormCancelAlert {...cancelAlertProps} onFocusReturn={focusTarget} />
      <AnnouncementDeleteAlert
        isOpen={isDeleteAlertOpen}
        isPending={deleteMutation.isPending}
        onClose={handleDeleteAlertClose}
        onConfirm={handleDelete}
        onFocusReturn={() => {
          setDeletingAnnouncementId(null);
          focusTarget();
        }}
      />
    </>
  );
}
