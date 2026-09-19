import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { TechniqueType } from '@bjj/shared';
import { useTechniques } from '../../src/api/queries';
import { TechniqueCard } from '../../src/components/TechniqueCard';
import { colors, radius, spacing } from '../../src/theme/tokens';

const FILTERS: Array<{ label: string; type?: TechniqueType }> = [
  { label: 'All' },
  { label: 'Submissions', type: 'SUBMISSION' },
  { label: 'Sweeps', type: 'SWEEP' },
  { label: 'Passes', type: 'PASS' },
  { label: 'Escapes', type: 'ESCAPE' },
  { label: 'Drills', type: 'DRILL' },
];

export default function LibraryScreen() {
  const router = useRouter();
  const [active, setActive] = useState(0);
  const filter = FILTERS[active];

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useTechniques(
    filter?.type ? { type: filter.type } : {},
  );

  const items = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <View style={styles.screen}>
      <FlatList
        horizontal
        data={FILTERS}
        keyExtractor={(f) => f.label}
        showsHorizontalScrollIndicator={false}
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
          ListEmptyComponent={<Text style={styles.empty}>Nothing here yet.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  chipRow: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  loader: { marginTop: spacing.xl },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: spacing.xl },
});
