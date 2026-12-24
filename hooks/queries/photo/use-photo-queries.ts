import { queryOptions, useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';

import { isClubClosedError, isMyMemberRoleChangedError } from '@/services/club';
import { getPhotoFile, getPhotoThumbnail } from '@/services/file';
import {
  deletePhoto,
  getPhotoAlbum,
  getPhotoForm,
  isPhotoNotFoundError,
  registerPhoto,
  updatePhotoHidden,
  type PhotoAlbumResponse,
  type PhotoGroupResponse,
  type PhotoHiddenUpdateRequest,
  type PhotoRegisterRequest,
  type PhotoResponse,
} from '@/services/photo';
import { queryKeys } from '@/shared/lib/query-key-factory';
import { saveFileToDevice } from '@/shared/lib/save-file-to-device';

import { getMyMemberRoleQueryKeyList, useInvalidateQueryKeyList } from '../club/use-club-member-queries';
import { removeQueriesOnScreenLeave } from '../club/use-club-setting-queries';

// 모임원이 아니면(200014) 다시 물어도 같다
export const photoAlbumQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.photo.album(clubId),
    queryFn: () => getPhotoAlbum(clubId),
    retry: false,
  });

// 남은 장수는 다른 사람의 올리기로도 바뀐다. 캐시에 남기면 다시 연 팝업이 옛 장수로 먼저 열린다
export const photoFormQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.photo.form(clubId),
    queryFn: () => getPhotoForm(clubId),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });

// 그새 지워지거나 숨겨졌는지 알려고 볼 때마다 다시 확인한다. 파일 ID 의 내용은 바뀌지 않으므로 받아 둔 Blob 을 지켜 그림이 깜빡이지 않게 한다
export const photoFileQueryOptions = (fileId: string) =>
  queryOptions({
    queryKey: queryKeys.photo.file(fileId),
    queryFn: async ({ signal }) => (await getPhotoFile(fileId, signal)).blob,
    structuralSharing: (previousBlob, blob) => previousBlob ?? blob,
    staleTime: 0,
    retry: false,
  });

// 전역 refetchOnReconnect('always')는 이미 받은 그림까지 모두 다시 받는다. true 는 받지 못한 것만 다시 받는다
export const photoThumbnailQueryOptions = (previewFileId: string) =>
  queryOptions({
    queryKey: queryKeys.photo.thumbnail(previewFileId),
    queryFn: async ({ signal }) => (await getPhotoThumbnail(previewFileId, signal)).blob,
    staleTime: Infinity,
    refetchOnReconnect: true,
    retry: false,
  });

// 모임 홈의 [사진첩 보기] 로 들어오면 받아 둔 사진첩에는 그 사진이 아직 없을 수 있다
export const usePhotoAlbum = (clubId: number) =>
  useQuery({ ...photoAlbumQueryOptions(clubId), refetchOnMount: 'always' });

export const usePhotoForm = (clubId: number) => useQuery(photoFormQueryOptions(clubId));

export const usePhotoFile = (fileId: string) => useQuery(photoFileQueryOptions(fileId));

export const usePhotoThumbnail = (previewFileId: string, options: { enabled?: boolean } = {}) => {
  const enabled = options.enabled ?? true;
  const query = useQuery({ ...photoThumbnailQueryOptions(previewFileId), enabled });
  // enabled 는 받아 둔 캐시를 지우지 않아서 렌더 게이트를 함께 건다
  return { ...query, data: enabled ? query.data : undefined };
};

// 실패는 알리지 않는다. 그 사진으로 넘기면 usePhotoFile 이 다시 확인한다
export const usePrefetchPhotoFile = () => {
  const queryClient = useQueryClient();
  return (fileId: string): void => {
    void queryClient.prefetchQuery({ ...photoFileQueryOptions(fileId), staleTime: Infinity });
  };
};

// 지우기의 결과를 모를 때 다시 확인한다. 지우기 전에 떠난 조회의 응답을 받지 않게 먼저 끊는다
export const useRefetchPhotoAlbum = (clubId: number) => {
  const queryClient = useQueryClient();
  return async (): Promise<PhotoAlbumResponse> => {
    await queryClient.cancelQueries({ queryKey: queryKeys.photo.album(clubId) });
    return queryClient.fetchQuery({ ...photoAlbumQueryOptions(clubId), staleTime: 0, networkMode: 'always' });
  };
};

const getPhotoChangeQueryKeyList = (clubId: number, meetingId: number | null): QueryKey[] => [
  queryKeys.photo.album(clubId),
  queryKeys.photo.form(clubId),
  queryKeys.club.clubHome(clubId),
  queryKeys.club.clubSetting(clubId),
  ...(meetingId === null
    ? []
    : [queryKeys.club.meeting(clubId, meetingId), queryKeys.record.meetingNote(clubId, meetingId)]),
];

// 오프라인에서 연결을 기다리면 팝업과 버튼이 잠긴 채 남으므로 바로 보내 실패나 결과 모름으로 끝낸다
const PHOTO_MUTATION_OPTIONS = { networkMode: 'always' } as const;

// 여러 장을 이어 올리므로 사진마다 다시 받지 않는다. 한 번의 올리기가 끝나면 화면이 useInvalidateAfterPhotoUpload 를 부른다
export const useRegisterPhoto = (clubId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return useMutation({
    ...PHOTO_MUTATION_OPTIONS,
    mutationFn: (body: PhotoRegisterRequest) => registerPhoto(clubId, body),
    onError: (error) => {
      if (!isClubClosedError(error) && !isMyMemberRoleChangedError(error)) return;
      void invalidateQueryKeyList([...getMyMemberRoleQueryKeyList(clubId), queryKeys.club.clubHome(clubId)]);
    },
  });
};

// 새 사진으로 스크롤하고 초점을 옮길 수 있게 사진첩을 다시 받을 때까지 기다린다
export const useInvalidateAfterPhotoUpload = (clubId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return (meetingId: number | null): Promise<void> =>
    invalidateQueryKeyList(getPhotoChangeQueryKeyList(clubId, meetingId), [queryKeys.photo.album(clubId)]);
};

type PhotoChangeTarget = Pick<PhotoResponse, 'photoId' | 'previewFileId'> & Pick<PhotoGroupResponse, 'meetingId'>;

const getPhotoAlbumWithout = (photoAlbum: PhotoAlbumResponse, previewFileId: string): PhotoAlbumResponse => {
  const photoGroupList = photoAlbum.photoGroupList
    .map((photoGroup) => {
      const photoList = photoGroup.photoList.filter((photo) => photo.previewFileId !== previewFileId);
      return { ...photoGroup, photoList, photoCount: photoList.length };
    })
    .filter(({ photoList }) => photoList.length > 0);
  const photoCount = photoGroupList.reduce((total, photoGroup) => total + photoGroup.photoCount, 0);
  return { ...photoAlbum, photoCount, photoGroupList };
};

// 다시 받지 못해도 지운 사진이 남지 않게 캐시에서 먼저 뺀다. 다시 받기를 기다리면 다음 사진을 정하는 일이 늦어져 시작만 한다
export const useCleanUpDeletedPhoto = (clubId: number) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return ({ previewFileId, meetingId }: Omit<PhotoChangeTarget, 'photoId'>): void => {
    removeQueriesOnScreenLeave(queryClient, [
      queryKeys.photo.file(previewFileId),
      queryKeys.photo.thumbnail(previewFileId),
    ]);
    queryClient.setQueryData(
      photoAlbumQueryOptions(clubId).queryKey,
      (photoAlbum) => photoAlbum && getPhotoAlbumWithout(photoAlbum, previewFileId)
    );
    void invalidateQueryKeyList(getPhotoChangeQueryKeyList(clubId, meetingId));
  };
};

const useRefetchOnPhotoChangeFailed = (clubId: number) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const cleanUpDeletedPhoto = useCleanUpDeletedPhoto(clubId);
  return async (error: unknown, target: PhotoChangeTarget): Promise<void> => {
    if (isPhotoNotFoundError(error)) return cleanUpDeletedPhoto(target);
    if (isMyMemberRoleChangedError(error)) return void invalidateQueryKeyList(getMyMemberRoleQueryKeyList(clubId));
    const queryKeyList = getPhotoChangeQueryKeyList(clubId, target.meetingId);
    // 이미 돌던 조회는 바꾸기 전의 값을 받아 와 낡음 표시를 지울 수 있어 먼저 끊는다
    await Promise.all(queryKeyList.map((queryKey) => queryClient.cancelQueries({ queryKey })));
    // 저장됐는지 모르는 요청도 있어 낡음 표시만 한다. 언제 다시 받을지는 [다시 확인] 을 둔 화면이 정한다
    for (const queryKey of queryKeyList) {
      void queryClient.invalidateQueries({ queryKey, refetchType: 'none' });
    }
  };
};

export const useDeletePhoto = (clubId: number) => {
  const cleanUpDeletedPhoto = useCleanUpDeletedPhoto(clubId);
  const refetchOnPhotoChangeFailed = useRefetchOnPhotoChangeFailed(clubId);
  return useMutation({
    ...PHOTO_MUTATION_OPTIONS,
    mutationFn: ({ photoId }: PhotoChangeTarget) => deletePhoto(clubId, photoId),
    onSuccess: (_data, target) => cleanUpDeletedPhoto(target),
    onError: refetchOnPhotoChangeFailed,
  });
};

const mergePhotoHidden = (photoAlbum: PhotoAlbumResponse, photoId: number, hidden: boolean): PhotoAlbumResponse => ({
  ...photoAlbum,
  photoGroupList: photoAlbum.photoGroupList.map((photoGroup) => ({
    ...photoGroup,
    photoList: photoGroup.photoList.map((photo) => (photo.photoId === photoId ? { ...photo, hidden } : photo)),
  })),
});

export const useUpdatePhotoHidden = (clubId: number) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const refetchOnPhotoChangeFailed = useRefetchOnPhotoChangeFailed(clubId);
  return useMutation({
    ...PHOTO_MUTATION_OPTIONS,
    mutationFn: ({ photoId, hidden }: PhotoChangeTarget & PhotoHiddenUpdateRequest) =>
      updatePhotoHidden(clubId, photoId, { hidden }),
    onSuccess: async (_data, { photoId, hidden, meetingId }) => {
      const { queryKey } = photoAlbumQueryOptions(clubId);
      // 다시 받기가 실패해도 성공 토스트와 옛 표시가 함께 보이지 않게 바꾼 값을 먼저 넣는다
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, (photoAlbum) => photoAlbum && mergePhotoHidden(photoAlbum, photoId, hidden));
      void invalidateQueryKeyList(getPhotoChangeQueryKeyList(clubId, meetingId));
    },
    onError: refetchOnPhotoChangeFailed,
  });
};

// 원본은 20MB 까지라 쿼리 캐시에 두지 않는다
export const useSavePhotoToDevice = () =>
  useMutation({
    ...PHOTO_MUTATION_OPTIONS,
    mutationFn: async (originalFileId: string): Promise<void> => {
      const { blob, fileName } = await getPhotoFile(originalFileId);
      saveFileToDevice({ blob, fileName: fileName ?? originalFileId });
    },
  });
