import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';
import type {
  PersonalDataOverview,
  PersonalSyncSummary,
  SyncPersonalDataResult,
  UpdateAutoSyncRequest,
} from '@shared/api.interface';

const OVERVIEW_KEY = ['personal-data', 'overview'];

export const usePersonalDataOverview = () => {
  return useQuery({
    queryKey: OVERVIEW_KEY,
    queryFn: async (): Promise<PersonalDataOverview> => {
      const response = await axiosForBackend.get<PersonalDataOverview>(
        '/api/personal-data/overview'
      );
      return response.data;
    },
  });
};

export const useBindPersonalData = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<SyncPersonalDataResult> => {
      const response = await axiosForBackend.post<SyncPersonalDataResult>(
        '/api/personal-data/bind'
      );
      return response.data;
    },
    retry: false,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: OVERVIEW_KEY }),
  });
};

export const useSyncPersonalData = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<SyncPersonalDataResult> => {
      const response = await axiosForBackend.post<SyncPersonalDataResult>(
        '/api/personal-data/sync'
      );
      return response.data;
    },
    retry: false,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: OVERVIEW_KEY }),
  });
};

export const useSetAutoSync = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (enabled: boolean): Promise<PersonalSyncSummary> => {
      const body: UpdateAutoSyncRequest = { enabled };
      const response = await axiosForBackend.patch<PersonalSyncSummary>(
        '/api/personal-data/auto-sync',
        body
      );
      return response.data;
    },
    retry: false,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: OVERVIEW_KEY }),
  });
};
