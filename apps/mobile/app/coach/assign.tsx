import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { CreateAssignmentInput } from '@bjj/shared';
import {
  useAssignableAthletes,
  useCreateAssignment,
  usePrograms,
  useTechniques,
} from '../../src/api/queries';
import { Avatar } from '../../src/components/Avatar';
import { BeltChip } from '../../src/components/BeltChip';
import { Segmented } from '../../src/components/Segmented';
import { ApiError } from '../../src/api/client';
import { colors, radius, spacing } from '../../src/theme/tokens';

type TargetMode = 'gym' | 'athlete';
type ContentMode = 'technique' | 'program';

/** A technique or a program, flattened to what the picker row needs. */
interface PickerItem {
  id: string;
  title: string;
  subtitle: string;
}

/** Due-date presets instead of a date picker: a coach sets "by next week", not a timestamp. */
const DUE_PRESETS = [
  { value: 'none', label: 'No date', days: null },
  { value: '3d', label: '3 days', days: 3 },
  { value: '1w', label: '1 week', days: 7 },
  { value: '2w', label: '2 weeks', days: 14 },
] as const;

export default function AssignScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ academyId: string; athleteId?: string }>();
  const academyId = params.academyId;

  // Arriving from an athlete's profile pre-selects them.
  const [targetMode, setTargetMode] = useState<TargetMode>(params.athleteId ? 'athlete' : 'gym');
  const [athleteId, setAthleteId] = useState<string | null>(params.athleteId ?? null);
  const [contentMode, setContentMode] = useState<ContentMode>('technique');
  const [techniqueId, setTechniqueId] = useState<string | null>(null);
  const [programId, setProgramId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [due, setDue] = useState<(typeof DUE_PRESETS)[number]['value']>('1w');

  const athletes = useAssignableAthletes(academyId);
  const techniques = useTechniques(search.trim().length > 1 ? { q: search.trim() } : {});
  const programs = usePrograms();
  const createAssignment = useCreateAssignment(academyId);

  /**
   * Techniques and programs render as the same list, so normalize both into one shape rather
   * than branching inside the row renderer (which also keeps FlatList's typing honest).
   */
  const pickerItems: PickerItem[] = useMemo(() => {
    if (contentMode === 'technique') {
      return (techniques.data?.pages.flatMap((page) => page.items) ?? []).map((t) => ({
        id: t.id,
        title: t.name,
        subtitle: [t.position?.name, t.level.toLowerCase()].filter(Boolean).join(' · '),
      }));
    }
    return (programs.data?.items ?? []).map((p) => ({
      id: p.id,
      title: p.title,
      subtitle: `${p.moduleCount} ${p.moduleCount === 1 ? 'module' : 'modules'}`,
    }));
  }, [contentMode, techniques.data, programs.data]);

  const chosenContent = contentMode === 'technique' ? techniqueId : programId;
  const canSubmit =
    chosenContent !== null && (targetMode === 'gym' || athleteId !== null) && !createAssignment.isPending;

  function submit() {
    if (!canSubmit) return;

    const dueDays = DUE_PRESETS.find((p) => p.value === due)?.days ?? null;
    const input: CreateAssignmentInput = {
      ...(targetMode === 'gym' ? { academyId } : { athleteId: athleteId ?? undefined }),
      ...(contentMode === 'technique'
        ? { techniqueId: techniqueId ?? undefined }
        : { programId: programId ?? undefined }),
      ...(message.trim() ? { message: message.trim() } : {}),
      ...(dueDays !== null
        ? { dueAt: new Date(Date.now() + dueDays * 86_400_000).toISOString() }
        : {}),
    };

    createAssignment.mutate(input, {
      onSuccess: () => router.back(),
      onError: (error) => {
        // The API re-checks that this coach coaches this gym and that the athlete is a member.
        const detail =
          error instanceof ApiError ? error.message : 'Could not create the assignment.';
        Alert.alert('Not assigned', detail);
      },
    });
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={pickerItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.header}>
            <Label text="Who" />
            <Segmented
              options={[
                { value: 'gym', label: 'Whole gym' },
                { value: 'athlete', label: 'One athlete' },
              ]}
              value={targetMode}
              onChange={setTargetMode}
            />

            {targetMode === 'athlete' && (
              <View style={styles.athleteList}>
                {athletes.isLoading ? (
                  <ActivityIndicator color={colors.accent} />
                ) : (athletes.data?.length ?? 0) === 0 ? (
                  <Text style={styles.muted}>
                    No athletes have joined yet — share your invite code first.
                  </Text>
                ) : (
                  athletes.data?.map((athlete) => (
                    <Pressable
                      key={athlete.userId}
                      style={[styles.athleteRow, athleteId === athlete.userId && styles.selected]}
                      onPress={() => setAthleteId(athlete.userId)}
                    >
                      <Avatar
                        displayName={athlete.displayName}
                        avatarUrl={athlete.avatarUrl}
                        size={32}
                      />
                      <Text style={styles.athleteName}>{athlete.displayName}</Text>
                      <BeltChip belt={athlete.belt} />
                    </Pressable>
                  ))
                )}
              </View>
            )}

            <Label text="What" />
            <Segmented
              options={[
                { value: 'technique', label: 'Technique' },
                { value: 'program', label: 'Program' },
              ]}
              value={contentMode}
              onChange={(mode) => {
                setContentMode(mode);
                // Clear the other side so a stale pick can't be submitted.
                if (mode === 'technique') setProgramId(null);
                else setTechniqueId(null);
              }}
            />

            {contentMode === 'technique' && (
              <TextInput
                style={styles.input}
                placeholder="Search techniques"
                placeholderTextColor={colors.textMuted}
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
              />
            )}
          </View>
        }
        renderItem={({ item }) => {
          const selected = chosenContent === item.id;
          return (
            <Pressable
              style={[styles.contentRow, selected && styles.selected]}
              onPress={() =>
                contentMode === 'technique' ? setTechniqueId(item.id) : setProgramId(item.id)
              }
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <View style={styles.contentText}>
                <Text style={styles.contentTitle}>{item.title}</Text>
                {item.subtitle.length > 0 && <Text style={styles.contentMeta}>{item.subtitle}</Text>}
              </View>
              {selected && <Text style={styles.check}>✓</Text>}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          techniques.isLoading || programs.isLoading ? (
            <ActivityIndicator color={colors.accent} style={styles.loader} />
          ) : (
            <Text style={styles.muted}>
              {contentMode === 'technique' ? 'No techniques match.' : 'No programs available yet.'}
            </Text>
          )
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <Label text="Note (optional)" />
            <TextInput
              style={[styles.input, styles.multiline]}
              placeholder="e.g. 50 reps each side before Friday"
              placeholderTextColor={colors.textMuted}
              value={message}
              onChangeText={setMessage}
              multiline
              maxLength={1000}
            />

            <Label text="Due" />
            <Segmented
              options={DUE_PRESETS.map((p) => ({ value: p.value, label: p.label }))}
              value={due}
              onChange={setDue}
            />
          </View>
        }
      />

      <View style={styles.submitBar}>
        <Pressable
          style={[styles.submit, !canSubmit && styles.submitDisabled]}
          disabled={!canSubmit}
          onPress={submit}
        >
          <Text style={[styles.submitText, !canSubmit && styles.submitTextDisabled]}>
            {createAssignment.isPending ? 'Assigning…' : 'Assign'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function Label({ text }: { text: string }) {
  return <Text style={styles.label}>{text}</Text>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.md, paddingBottom: spacing.xl },
  header: { gap: spacing.sm, marginBottom: spacing.md },
  footer: { gap: spacing.sm, marginTop: spacing.lg },
  label: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.md,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    color: colors.text,
    fontSize: 15,
  },
  multiline: { minHeight: 76, textAlignVertical: 'top' },
  athleteList: { gap: spacing.sm },
  athleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  athleteName: { color: colors.text, fontSize: 14, fontWeight: '600', flex: 1 },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  contentText: { flex: 1 },
  contentTitle: { color: colors.text, fontSize: 14, fontWeight: '600' },
  contentMeta: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  check: { color: colors.accent, fontSize: 18, fontWeight: '800' },
  selected: { borderColor: colors.accent },
  muted: { color: colors.textMuted, fontSize: 14, paddingVertical: spacing.md },
  loader: { marginVertical: spacing.lg },
  submitBar: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  submit: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  submitDisabled: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  submitTextDisabled: { color: colors.textMuted },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
