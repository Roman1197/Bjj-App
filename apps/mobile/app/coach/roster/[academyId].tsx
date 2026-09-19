import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import type { RosterQuery } from '@bjj/shared';
import { useRoster } from '../../../src/api/queries';
import { EmptyState } from '../../../src/components/EmptyState';
import { RosterRow } from '../../../src/components/RosterRow';
import { Segmented } from '../../../src/components/Segmented';
import { colors, spacing } from '../../../src/theme/tokens';

const SORTS = [
  { value: 'activity', label: 'Quietest' },
  { value: 'name', label: 'Name' },
  { value: 'belt', label: 'Belt' },
  { value: 'joined', label: 'Joined' },
] as const satisfies ReadonlyArray<{ value: RosterQuery['sort']; label: string }>;

export default function RosterScreen() {
  const router = useRouter();
  const { academyId, inactiveOnly } = useLocalSearchParams<{
    academyId: string;
    inactiveOnly?: string;
  }>();

  const [sort, setSort] = useState<RosterQuery['sort']>('activity');
  // Deep-linked from the dashboard's "gone quiet" tile.
  const [onlyQuiet, setOnlyQuiet] = useState(inactiveOnly === 'true');

  const roster = useRoster(academyId, { sort, inactiveOnly: onlyQuiet });

  return (
    <View style={styles.screen}>
      <View style={styles.controls}>
        <Segmented options={SORTS} value={sort} onChange={setSort} />
        <Segmented
          options={[
            { value: 'all', label: 'Everyone' },
            { value: 'quiet', label: 'Gone quiet' },
          ]}
          value={onlyQuiet ? 'quiet' : 'all'}
          onChange={(v) => setOnlyQuiet(v === 'quiet')}
        />
      </View>

      {roster.isLoading ? (
        <ActivityIndicator style={styles.loader} color={colors.accent} />
      ) : (
        <FlatList
          data={roster.data ?? []}
          keyExtractor={(entry) => entry.userId}
          contentContainerStyle={styles.list}
          refreshing={roster.isFetching}
          onRefresh={() => void roster.refetch()}
          renderItem={({ item }) => (
            <RosterRow
              entry={item}
              onPress={() => router.push(`/coach/athlete/${academyId}/${item.userId}`)}
            />
          )}
          ListHeaderComponent={
            (roster.data?.length ?? 0) > 0 ? (
              <Text style={styles.count}>
                {roster.data?.length} {onlyQuiet ? 'not training lately' : 'members'}
              </Text>
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              title={onlyQuiet ? 'Everyone is training' : 'No members yet'}
              body={
                onlyQuiet
                  ? 'No athlete has gone more than two weeks without logging a session.'
                  : 'Share your invite code from the coach dashboard to get students in.'
              }
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  controls: { padding: spacing.md, gap: spacing.sm },
  loader: { marginTop: spacing.xl },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  count: { color: colors.textMuted, fontSize: 12, marginBottom: spacing.sm },
});
