import { useMutation } from '@tanstack/react-query';

import { uploadFile } from '@/services/file';

export const useUploadFile = () => useMutation({ mutationFn: uploadFile });
