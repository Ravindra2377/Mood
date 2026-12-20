import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/services/api';
import type { HealthResponse } from '@/types/api';

export function useApiHealth() {
  return useQuery({
    queryKey: ['api-health'],
    queryFn: () => apiRequest<HealthResponse>('/healthz'),
    retry: false,
  });
}
