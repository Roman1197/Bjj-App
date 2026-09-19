import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateTrainingSessionInput,
  MeResponse,
  Page,
  PlaybackTicket,
  PreviewTicket,
  TechniqueDetail,
  TechniqueListItem,
  TechniqueQuery,
  TrainingStats,
} from '@bjj/shared';
import { api } from './client';

export const queryKeys = {
  me: ['me'] as const,
  entitlements: ['me', 'entitlements'] as const,
  techniques: (filters: Partial<TechniqueQuery>) => ['techniques', filters] as const,
  technique: (slug: string) => ['technique', slug] as const,
  assignments: ['assignments'] as const,
  trainingStats: ['training', 'stats'] as const,
};

export function useMe() {
  return useQuery({ queryKey: queryKeys.me, queryFn: () => api<MeResponse>('/me') });
}

/** The catalog. Locked items are included on purpose — they are the upgrade prompt. */
export function useTechniques(filters: Partial<TechniqueQuery> = {}) {
  return useInfiniteQuery({
    queryKey: queryKeys.techniques(filters),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(filters)) {
        if (value !== undefined && value !== null) params.set(key, String(value));
      }
      if (pageParam) params.set('cursor', pageParam);
      return api<Page<TechniqueListItem>>(`/techniques?${params.toString()}`);
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useTechnique(slug: string) {
  return useQuery({
    queryKey: queryKeys.technique(slug),
    queryFn: () => api<TechniqueDetail>(`/techniques/${slug}`),
  });
}

/**
 * Playback tickets are short-lived and must never be cached across sessions.
 * A PreviewTicket (no hlsUrl) means "locked" — show the paywall, not an error.
 */
export function usePlayback(videoId: string | null) {
  return useQuery({
    queryKey: ['playback', videoId],
    enabled: videoId !== null,
    staleTime: 0,
    gcTime: 0,
    queryFn: () => api<PlaybackTicket | PreviewTicket>(`/media/${videoId}/playback`),
  });
}

export function isPlaybackTicket(t: PlaybackTicket | PreviewTicket): t is PlaybackTicket {
  return 'hlsUrl' in t;
}

export function useTrainingStats() {
  return useQuery({
    queryKey: queryKeys.trainingStats,
    queryFn: () => api<TrainingStats>('/training/stats'),
  });
}

export function useLogSession() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTrainingSessionInput) =>
      api('/training/sessions', { method: 'POST', body: input }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.trainingStats });
    },
  });
}
