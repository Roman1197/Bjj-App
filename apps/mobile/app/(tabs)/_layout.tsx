import { Tabs } from 'expo-router';
import { useCoachAcademies } from '../../src/auth/session';
import { colors } from '../../src/theme/tokens';

export default function TabsLayout() {
  const coachAcademies = useCoachAcademies();
  const isCoach = coachAcademies.length > 0;

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Library' }} />
      <Tabs.Screen name="train" options={{ title: 'Train' }} />
      {/*
        Hiding the tab is convenience, not access control: every coach endpoint re-checks the
        caller's membership in THAT academy on every request (AcademyRoleGuard).
      */}
      <Tabs.Screen name="coach" options={{ title: 'Coach', href: isCoach ? undefined : null }} />
      <Tabs.Screen name="profile" options={{ title: 'Me' }} />
    </Tabs>
  );
}
