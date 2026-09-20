import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { TechniqueType } from '@bjj/shared';
import { usePrograms, useTechniques } from '../../src/api/queries';
import { EmptyState } from '../../src/components/EmptyState';
import { ProgramCard } from '../../src/components/ProgramCard';
import { Segmented } from '../../src/components/Segmented';
import { TechniqueCard } from '../../src/components/TechniqueCard';
import { colors, radius, spacing, TAP_TARGET } from '../../src/theme/tokens';

const FILTERS: Array<{ label: string; type?: TechniqueType }> = [
  { label: 'All' },
  { label: 'Submissions', type: 'SUBMISSION' },
  { label: 'Sweeps', type: 'SWEEP' },
  { label: 'Passes', type: 'PASS' },
  { label: 'Escapes', type: 'ESCAPE' },
  { label: 'Drills', type: 'DRILL' },
];

const MODES = [
  { value: 'techniques', label: 'Techniques' },
  { value: 'programs', label: 'Programs' },
] as const;

type Mode = (typeof MODES)[number]['value'];

export default function LibraryScreen() {
  const [mode, setMode] = useState<Mode>('techniques');

  return (
    <View style={styles.screen}>
      <View style={styles.modeRow}>
        <Segmented options={MODES} value={mode} onChange={setMode} />
      </View>
      {mode === 'techniques' ? <TechniqueList /> : <ProgramList />}
    </View>
  );
}

function TechniqueList() {
  const router = useRouter();
  const [active, setActive] = useState(0);
  const filter = FILTERS[active];

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useTechniques(
    filter?.type ? { type: filter.type } : {},
  );

  const items = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <>
      <FlatList
        horizontal
        data={FILTERS}
        keyExtractor={(f) => f.label}
        showsHorizontalScrollIndicator={false}
        // Without flexGrow:0 a horizontal list inside a flex column is squeezed to a sliver
        // and the vertical list below draws over it — which is exactly what happened.
        style={styles.chipList}
        contentContainerStyle={styles.chipRow}
        renderItem={({ item, index }) => (
          <Pressable
            onPress={() => setActive(index)}
            style={[styles.chip, index === active && styles.chipActive]}
          >
            <Text style={[styles.chipText, index === active && styles.chipTextActive]}>
              {item.label}
            </Text>
          </Pressable>
        )}
      />

      {isLoading ? (
        <ActivityIndicator style={styles.loader} color={colors.accent} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(t) => t.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TechniqueCard
              technique={item}
              onPress={() => router.push(`/technique/${item.slug}`)}
            />
          )}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
          }}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={<EmptyState title="Nothing here yet" />}
        />
      )}
    </>
  );
}

function ProgramList() {
  const router = useRouter();
  const { data, isLoading, isFetching, refetch } = usePrograms();

  if (isLoading) return <ActivityIndicator style={styles.loader} color={colors.accent} />;

  return (
    <FlatList
      data={data?.items ?? []}
      keyExtractor={(p) => p.id}
      contentContainerStyle={styles.list}
      refreshing={isFetching}
      onRefresh={() => void refetch()}
      renderItem={({ item }) => (
        <ProgramCard program={item} onPress={() => router.push(`/programs/${item.slug}`)} />
      )}
      ListEmptyComponent={
        <EmptyState
          title="No programs yet"
          body="Structured courses from your coaches will show up here."
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  modeRow: { paddingHorizontal: spacing.md, paddingTop: spacing.md },
  chipList: { flexGrow: 0, flexShrink: 0 },
  chipRow: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    alignItems: 'center',
  },
  chip: {
    minHeight: TAP_TARGET,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  list: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  loader: { marginTop: spacing.xl },
});
