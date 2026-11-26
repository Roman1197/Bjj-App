import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AcademyDetail,
  AssignableAthlete,
  AttendanceStatus,
  AssignmentStatus,
  AthleteAssignment,
  AthleteDetail,
  ClassAttendance,
  ClassSessionSummary,
  CoachAssignment,
  CoachAssignmentQuery,
  CreateClassInput,
  CreateAssignmentInput,
  CreateTrainingSessionInput,
  MeResponse,
  Page,
  PlaybackTicket,
  PreviewTicket,
  LessonProgressInput,
  MarkAttendanceInput,
  ProgramDetail,
  ProgramListItem,
  RosterEntry,
  RosterQuery,
  TechniqueDetail,
  TechniqueListItem,
  TechniqueQuery,
  Timetable,
  TimetableDay,
  TimetableSlot,
  TimetableSlotInput,
  TrainingStats,
} from '@bjj/shared';
import { api } from './client';

export const queryKeys = {
  me: ['me'] as const,
  entitlements: ['me', 'entitlements'] as const,
  techniques: (filters: Partial<TechniqueQuery>) => ['techniques', filters] as const,
  technique: (slug: string) => ['technique', slug] as const,
  program: (slug: string) => ['program', slug] as const,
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

/** Programs the caller can see. Used by browse and by the coach's assign picker. */
export function usePrograms(academyId?: string) {
  return useQuery({
    queryKey: ['programs', academyId ?? 'all'],
    queryFn: () => {
      const params = new URLSearchParams({ limit: '50' });
      if (academyId) params.set('academyId', academyId);
      return api<Page<ProgramListItem>>(`/programs?${params.toString()}`);
    },
  });
}

export function useProgram(slug: string) {
  return useQuery({
    queryKey: queryKeys.program(slug),
    queryFn: () => api<ProgramDetail>(`/programs/${slug}`),
  });
}

/** Enrolling is what makes a program show up in the athlete's progress and the coach's view. */
export function useEnroll(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (programId: string) =>
      api<{ id: string; startedAt: string }>(`/programs/${programId}/enroll`, { method: 'POST' }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.program(slug) });
    },
  });
}

/**
 * Reports watch position, and the server decides completion (90% watched) — the client only
 * says what happened, never what it unlocked.
 */
export function useLessonProgress(programSlug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { lessonId: string } & LessonProgressInput) =>
      api<{ completed: boolean }>(`/lessons/${input.lessonId}/progress`, {
        method: 'PUT',
        body: { secondsWatched: input.secondsWatched, completed: input.completed },
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.program(programSlug) });
      void client.invalidateQueries({ queryKey: queryKeys.assignments });
    },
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

// ─────────────────────────────── Coach ────────────────────────────────

export const coachKeys = {
  academy: (academyId: string) => ['academy', academyId] as const,
  roster: (academyId: string, query: RosterQuery) => ['academy', academyId, 'roster', query] as const,
  athletes: (academyId: string) => ['academy', academyId, 'athletes'] as const,
  athlete: (academyId: string, athleteId: string) =>
    ['academy', academyId, 'athlete', athleteId] as const,
  assignments: (academyId: string, status: CoachAssignmentQuery['status']) =>
    ['academy', academyId, 'assignments', status] as const,
  classes: (academyId: string) => ['academy', academyId, 'classes'] as const,
  classAttendance: (academyId: string, classId: string) =>
    ['academy', academyId, 'classes', classId] as const,
  timetable: (academyId: string) => ['academy', academyId, 'timetable'] as const,
  timetableDay: (academyId: string) => ['academy', academyId, 'timetable', 'day'] as const,
};

export function useAcademyDetail(academyId: string) {
  return useQuery({
    queryKey: coachKeys.academy(academyId),
    queryFn: () => api<AcademyDetail>(`/academies/${academyId}`),
  });
}

export function useRoster(academyId: string, query: RosterQuery) {
  return useQuery({
    queryKey: coachKeys.roster(academyId, query),
    queryFn: () => {
      const params = new URLSearchParams({
        sort: query.sort,
        inactiveOnly: String(query.inactiveOnly),
      });
      return api<RosterEntry[]>(`/academies/${academyId}/roster?${params.toString()}`);
    },
    // A coach refreshes this between rounds; keep it from feeling stale.
    staleTime: 30_000,
  });
}

export function useAssignableAthletes(academyId: string) {
  return useQuery({
    queryKey: coachKeys.athletes(academyId),
    queryFn: () => api<AssignableAthlete[]>(`/academies/${academyId}/athletes`),
  });
}

export function useAthleteDetail(academyId: string, athleteId: string) {
  return useQuery({
    queryKey: coachKeys.athlete(academyId, athleteId),
    queryFn: () => api<AthleteDetail>(`/academies/${academyId}/athletes/${athleteId}`),
  });
}

export function useCoachAssignments(academyId: string, status: CoachAssignmentQuery['status']) {
  return useQuery({
    queryKey: coachKeys.assignments(academyId, status),
    queryFn: () => api<CoachAssignment[]>(`/academies/${academyId}/assignments?status=${status}`),
  });
}

export function useCreateAssignment(academyId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAssignmentInput) =>
      api<{ id: string }>('/assignments', { method: 'POST', body: input }),
    onSuccess: () => {
      // Both the assignment list and the roster's open-assignment counts are now stale.
      void client.invalidateQueries({ queryKey: ['academy', academyId] });
    },
  });
}

export function useAthleteAssignments() {
  return useQuery({
    queryKey: queryKeys.assignments,
    queryFn: () => api<AthleteAssignment[]>('/assignments'),
  });
}

export function useUpdateAssignmentStatus() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { assignmentId: string; status: AssignmentStatus }) =>
      api(`/assignments/${input.assignmentId}`, { method: 'PATCH', body: { status: input.status } }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.assignments });
    },
  });
}

// ───────────────────────────── Attendance ─────────────────────────────

export function useClasses(academyId: string) {
  return useQuery({
    queryKey: coachKeys.classes(academyId),
    queryFn: () => api<ClassSessionSummary[]>(`/academies/${academyId}/classes`),
  });
}

export function useClassAttendance(academyId: string, classId: string) {
  return useQuery({
    queryKey: coachKeys.classAttendance(academyId, classId),
    queryFn: () => api<ClassAttendance>(`/academies/${academyId}/classes/${classId}`),
    // The register is the live state of the room — don't serve a stale one from cache.
    staleTime: 0,
  });
}

export function useCreateClass(academyId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateClassInput) =>
      api<{ id: string; title: string; startsAt: string }>(`/academies/${academyId}/classes`, {
        method: 'POST',
        body: input,
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: coachKeys.classes(academyId) });
    },
  });
}

/**
 * Bulk save for one class. The screen sends only what changed, so a coach who re-taps the
 * same name twice costs nothing.
 */
export function useMarkAttendance(academyId: string, classId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: MarkAttendanceInput) =>
      api<{ marked: number; cleared: number }>(
        `/academies/${academyId}/classes/${classId}/attendance`,
        { method: 'PUT', body: input },
      ),
    onSuccess: () => {
      // The register, the class list's headcounts and every athlete's attendance rate moved.
      void client.invalidateQueries({ queryKey: ['academy', academyId] });
    },
  });
}

export function useDeleteClass(academyId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (classId: string) =>
      api(`/academies/${academyId}/classes/${classId}`, { method: 'DELETE' }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: coachKeys.classes(academyId) });
    },
  });
}

export function useTimetable(academyId: string) {
  return useQuery({
    queryKey: coachKeys.timetable(academyId),
    queryFn: () => api<Timetable>(`/academies/${academyId}/timetable`),
  });
}

/** Today's slots, each with the class opened from it. Off until the academy has a time zone. */
export function useTimetableDay(academyId: string, enabled: boolean) {
  return useQuery({
    queryKey: coachKeys.timetableDay(academyId),
    queryFn: () => api<TimetableDay>(`/academies/${academyId}/timetable/day`),
    enabled,
  });
}

export function useSetAcademyTimezone(academyId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (timezone: string) =>
      api<{ timezone: string }>(`/academies/${academyId}/timetable/timezone`, {
        method: 'PUT',
        body: { timezone },
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: coachKeys.timetable(academyId) });
    },
  });
}

export function useAddTimetableSlot(academyId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: TimetableSlotInput) =>
      api<TimetableSlot>(`/academies/${academyId}/timetable`, { method: 'POST', body: input }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: coachKeys.timetable(academyId) });
    },
  });
}

export function useRemoveTimetableSlot(academyId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (slotId: string) =>
      api(`/academies/${academyId}/timetable/${slotId}`, { method: 'DELETE' }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: coachKeys.timetable(academyId) });
    },
  });
}

/** Opens (or reopens) today's class for a slot. Safe to tap twice: the API returns the same one. */
export function useOpenTimetableClass(academyId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (slotId: string) =>
      api<{ id: string; created: boolean }>(`/academies/${academyId}/timetable/${slotId}/open`, {
        method: 'POST',
        body: {},
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: coachKeys.timetable(academyId) });
      void client.invalidateQueries({ queryKey: coachKeys.classes(academyId) });
    },
  });
}

export type { AttendanceStatus };
