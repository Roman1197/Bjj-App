import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { api } from '../src/api/client';
import { tokenStore, useSession } from '../src/auth/session';
import { configurePurchases } from '../src/billing/purchases';
import { colors } from '../src/theme/tokens';
import type { MeResponse } from '@bjj/shared';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Gym wifi is bad. Serve cached content instantly, refetch quietly.
      staleTime: 60_000,
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const setMe = useSession((s) => s.setMe);

  useEffect(() => {
    (async () => {
      const { accessToken } = await tokenStore.read();
      if (accessToken) {
        const me = await api<MeResponse>('/me').catch(() => null);
        setMe(me);
        await configurePurchases(me?.id ?? null);
      } else {
        setMe(null);
        await configurePurchases(null);
      }
      setReady(true);
    })();
  }, [setMe]);

  if (!ready) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="paywall" options={{ presentation: 'modal', title: 'Go Pro' }} />
        <Stack.Screen name="(auth)/sign-in" options={{ title: 'Sign in' }} />
        <Stack.Screen name="technique/[slug]" options={{ title: 'Technique' }} />
        <Stack.Screen name="programs/[slug]/index" options={{ title: 'Program' }} />
        <Stack.Screen name="programs/[slug]/lesson/[lessonId]" options={{ title: 'Lesson' }} />
        <Stack.Screen name="coach/roster/[academyId]" options={{ title: 'Roster' }} />
        <Stack.Screen name="coach/athlete/[academyId]/[athleteId]" options={{ title: 'Athlete' }} />
        <Stack.Screen name="coach/assignments/[academyId]" options={{ title: 'Assignments' }} />
        <Stack.Screen name="coach/attendance/[academyId]/index" options={{ title: 'Classes' }} />
        <Stack.Screen name="coach/timetable/[academyId]" options={{ title: 'Timetable' }} />
        <Stack.Screen
          name="coach/attendance/[academyId]/[classId]"
          options={{ title: 'Register' }}
        />
        <Stack.Screen
          name="coach/assign"
          options={{ presentation: 'modal', title: 'New assignment' }}
        />
        <Stack.Screen
          name="coach/create-academy"
          options={{ presentation: 'modal', title: 'New academy' }}
        />
      </Stack>
    </QueryClientProvider>
  );
}
