import { useMutation, type UseMutationOptions } from '@tanstack/react-query';

import { uploadFile } from '@/services/file';

// 기본값은 오프라인이면 연결될 때까지 기다린다. 기다리지 않고 실패로 끝낼 화면만 networkMode 를 준다
export const useUploadFile = (options: Pick<UseMutationOptions, 'networkMode'> = {}) =>
  useMutation({ ...options, mutationFn: uploadFile });
