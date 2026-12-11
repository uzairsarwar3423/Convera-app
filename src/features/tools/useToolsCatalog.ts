import { useQuery } from '@tanstack/react-query';

import { ConveraApi } from '@/services/api/convera-api';
import { DEFAULT_MAX_FILE_SIZE_BYTES } from '@/utils/file-validation';

export function useToolsCatalog() {
  const query = useQuery({
    queryKey: ['tools-catalog'],
    queryFn: ({ signal }) => ConveraApi.getToolCatalog(signal),
    staleTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });

  return {
    ...query,
    maxFileSizeBytes: query.data?.maxFileSizeBytes ?? DEFAULT_MAX_FILE_SIZE_BYTES,
    retentionHours: query.data?.retentionHours ?? 24,
  };
}
