import React from 'react';
import { createRoot } from 'react-dom/client';
import { View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { __params } from './stubs/expo-router';
import { useSession } from '../src/auth/session';
import { api } from '../src/api/client';

import Library from '../app/(tabs)/index';
import Train from '../app/(tabs)/train';
import Coach from '../app/(tabs)/coach';
import Profile from '../app/(tabs)/profile';
import SignIn from '../app/(auth)/sign-in';
import Paywall from '../app/paywall';
import Technique from '../app/technique/[slug]';
import Program from '../app/programs/[slug]/index';
import Lesson from '../app/programs/[slug]/lesson/[lessonId]';
import Roster from '../app/coach/roster/[academyId]';
import Athlete from '../app/coach/athlete/[academyId]/[athleteId]';
import CoachAssignments from '../app/coach/assignments/[academyId]';
import Assign from '../app/coach/assign';
import CreateAcademy from '../app/coach/create-academy';
import Classes from '../app/coach/attendance/[academyId]/index';
import Register from '../app/coach/attendance/[academyId]/[classId]';
import Timetable from '../app/coach/timetable/[academyId]';

const SCREENS: Record<string, React.ComponentType> = {
  library: Library, train: Train, coach: Coach, profile: Profile, 'sign-in': SignIn,
  paywall: Paywall, technique: Technique, program: Program, lesson: Lesson,
  roster: Roster, athlete: Athlete, 'coach-assignments': CoachAssignments,
  assign: Assign, 'create-academy': CreateAcademy, classes: Classes, register: Register,
  timetable: Timetable,
};

const g = globalThis as unknown as { __SCREEN: string; __SCREEN_PARAMS?: Record<string, string> };
Object.assign(__params, g.__SCREEN_PARAMS ?? {});
const Screen = SCREENS[g.__SCREEN];

const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });

/** The real root layout hydrates the session before any screen mounts; do the same, or every
 *  gated screen renders its signed-out empty state and the shot tells you nothing. */
async function boot() {
  try {
    useSession.getState().setMe(await api('/me'));
  } catch (error) {
    console.warn('screenshots: /me failed —', error);
  }
  createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={client}>
      <View style={{ flex: 1, backgroundColor: '#0B0B0F' }}>{Screen ? <Screen /> : null}</View>
    </QueryClientProvider>,
  );
}

void boot();
