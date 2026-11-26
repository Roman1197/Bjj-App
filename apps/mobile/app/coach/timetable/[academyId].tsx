import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import type { Ruleset, TimetableSlot } from '@bjj/shared';
import {
  useAddTimetableSlot,
  useRemoveTimetableSlot,
  useSetAcademyTimezone,
  useTimetable,
} from '../../../src/api/queries';
import { EmptyState } from '../../../src/components/EmptyState';
import { Segmented } from '../../../src/components/Segmented';
import { deviceTimeZone, formatMinute, parseTime, WEEKDAYS } from '../../../src/lib/timetable';
import { colors, radius, spacing, TAP_TARGET } from '../../../src/theme/tokens';

const RULESETS = [
  { value: 'GI', label: 'Gi' },
  { value: 'NOGI', label: 'No-gi' },
  { value: 'BOTH', label: 'Open mat' },
] as const;

const DURATIONS = [
  { value: '60', label: '60 min' },
  { value: '90', label: '90 min' },
  { value: '120', label: '2 hours' },
] as const;

const DAY_GAP = 4;

const RULESET_LABEL: Record<Ruleset, string> = { GI: 'Gi', NOGI: 'No-gi', BOTH: 'Open mat' };

/**
 * The gym's week. Slots here are what the class list offers as "today's classes", so a coach
 * opens a register with one tap instead of building the class first. Nothing is created ahead
 * of time: a slot becomes a class only when someone takes its register.
 */
export default function TimetableScreen() {
  const { academyId } = useLocalSearchParams<{ academyId: string }>();
  const timetable = useTimetable(academyId);
  const setTimezone = useSetAcademyTimezone(academyId);
  const addSlot = useAddTimetableSlot(academyId);
  const removeSlot = useRemoveTimetableSlot(academyId);
  const phoneZone = deviceTimeZone();
  // Seven 44pt day buttons need ~332pt; on the narrowest phones they wrap to two rows instead
  // of shrinking under a thumb.
  const { width } = useWindowDimensions();
  const daysInOneRow = width - 2 * spacing.md >= 7 * TAP_TARGET + 6 * DAY_GAP;

  const [days, setDays] = useState<number[]>([]);
  const [time, setTime] = useState('');
  const [ruleset, setRuleset] = useState<Ruleset>('GI');
  const [duration, setDuration] = useState<(typeof DURATIONS)[number]['value']>('60');
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const sections = useMemo(
    () =>
      WEEKDAYS.map((day) => ({
        title: day.long,
        data: (timetable.data?.slots ?? []).filter((s) => s.weekday === day.value),
      })).filter((section) => section.data.length > 0),
    [timetable.data],
  );

  function toggleDay(day: number) {
    setDays((current) =>
      current.includes(day) ? current.filter((d) => d !== day) : [...current, day],
    );
  }

  async function add() {
    const startMinute = parseTime(time);
    if (days.length === 0) return setError('Pick at least one day');
    if (startMinute === null) return setError('Enter a start time, like 18:30');
    setError(null);
    try {
      // One slot per day: "Mon, Wed, Fri at 18:30" is three classes on the timetable.
      for (const weekday of [...days].sort()) {
        await addSlot.mutateAsync({
          weekday,
          startMinute,
          ruleset,
          durationMinutes: Number(duration),
          ...(title.trim().length >= 2 ? { title: title.trim() } : {}),
        });
      }
      setDays([]);
      setTime('');
      setTitle('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add that class');
    }
  }

  function confirmRemove(slot: TimetableSlot) {
    const day = WEEKDAYS.find((d) => d.value === slot.weekday)?.long ?? '';
    Alert.alert(
      'Remove from the timetable?',
      `${slot.title} · ${day} ${formatMinute(slot.startMinute)}\n\nRegisters already taken for it are kept.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => removeSlot.mutate(slot.id) },
      ],
    );
  }

  if (timetable.isLoading) {
    return <ActivityIndicator style={styles.loader} color={colors.accent} />;
  }

  const zone = timetable.data?.timezone ?? null;

  // A timetable's "18:00" means nothing without a zone, so that comes first.
  if (!zone) {
    return (
      <View style={[styles.screen, styles.padded]}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Where is the gym?</Text>
          <Text style={styles.body}>
            Class times are kept on your gym&apos;s clock, so they stay right when daylight saving
            starts or ends. Set its time zone once to start the timetable.
          </Text>
          {phoneZone ? (
            <Pressable
              style={[styles.primary, setTimezone.isPending && styles.disabled]}
              disabled={setTimezone.isPending}
              onPress={() => setTimezone.mutate(phoneZone)}
            >
              <Text style={styles.primaryText}>Use {phoneZone}</Text>
            </Pressable>
          ) : (
            <Text style={styles.error}>This phone did not report a time zone.</Text>
          )}
          {setTimezone.isError && <Text style={styles.error}>Could not save. Try again.</Text>}
        </View>
      </View>
    );
  }

  return (
    <SectionList
      style={styles.screen}
      contentContainerStyle={styles.padded}
      sections={sections}
      keyExtractor={(slot) => slot.id}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={
        <View style={styles.form}>
          <Text style={styles.label}>Add a class</Text>

          <View style={styles.days}>
            {WEEKDAYS.map((day) => {
              const on = days.includes(day.value);
              return (
                <Pressable
                  key={day.value}
                  style={[styles.day, !daysInOneRow && styles.dayWrapped, on && styles.dayOn]}
                  onPress={() => toggleDay(day.value)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={day.long}
                >
                  <Text style={[styles.dayText, on && styles.dayTextOn]}>{day.short}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.row}>
            <TextInput
              style={[styles.input, styles.timeInput]}
              placeholder="18:30"
              placeholderTextColor={colors.textMuted}
              keyboardType="numbers-and-punctuation"
              value={time}
              onChangeText={setTime}
              accessibilityLabel="Start time"
            />
            <TextInput
              style={[styles.input, styles.titleInput]}
              placeholder="Title (optional)"
              placeholderTextColor={colors.textMuted}
              value={title}
              onChangeText={setTitle}
              maxLength={100}
            />
          </View>

          <Segmented options={RULESETS} value={ruleset} onChange={setRuleset} />
          <Segmented options={DURATIONS} value={duration} onChange={setDuration} />

          {error && <Text style={styles.error}>{error}</Text>}

          <Pressable
            style={[styles.primary, addSlot.isPending && styles.disabled]}
            disabled={addSlot.isPending}
            onPress={() => void add()}
          >
            <Text style={styles.primaryText}>
              {days.length > 1 ? `Add ${days.length} classes` : 'Add to timetable'}
            </Text>
          </Pressable>

          <Text style={styles.zone}>Times are in {zone}.</Text>
          {phoneZone && phoneZone !== zone && (
            <Pressable onPress={() => setTimezone.mutate(phoneZone)}>
              <Text style={styles.link}>Switch to this phone&apos;s zone, {phoneZone}</Text>
            </Pressable>
          )}
        </View>
      }
      renderSectionHeader={({ section }) => (
        <Text style={styles.sectionTitle}>{section.title}</Text>
      )}
      renderItem={({ item }) => (
        <Pressable
          style={styles.slot}
          onLongPress={() => confirmRemove(item)}
          accessibilityRole="button"
          accessibilityHint="Long-press to remove"
        >
          <Text style={styles.slotTime}>
            {formatMinute(item.startMinute)}–
            {formatMinute((item.startMinute + item.durationMinutes) % 1440)}
          </Text>
          <View style={styles.slotBody}>
            <Text style={styles.slotTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.slotMeta}>{RULESET_LABEL[item.ruleset]}</Text>
          </View>
        </Pressable>
      )}
      ListEmptyComponent={
        <EmptyState
          title="No classes on the timetable"
          body="Add your gym's regular classes above. Each day's appear on the class list, ready to take the register. Long-press one to remove it."
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  padded: { padding: spacing.md, paddingBottom: spacing.xl },
  loader: { marginTop: spacing.xl },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.md,
  },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  body: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  form: { gap: spacing.sm, marginBottom: spacing.lg },
  label: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: DAY_GAP },
  day: {
    flex: 1,
    minWidth: TAP_TARGET,
    minHeight: TAP_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  // Four to a row: Mon–Thu, then Fri–Sun stretched to the same width.
  dayWrapped: { flexBasis: '23%' },
  dayOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  dayText: { color: colors.textMuted, fontWeight: '700', fontSize: 12 },
  dayTextOn: { color: '#fff' },
  row: { flexDirection: 'row', gap: spacing.sm },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: TAP_TARGET,
    color: colors.text,
    fontSize: 16,
  },
  timeInput: { width: 96 },
  // minWidth 0, or a text input's intrinsic width pushes it past the screen edge.
  titleInput: { flex: 1, minWidth: 0 },
  error: { color: colors.accent, fontSize: 13 },
  primary: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    minHeight: TAP_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  disabled: { opacity: 0.5 },
  zone: { color: colors.textMuted, fontSize: 12 },
  link: { color: colors.text, fontSize: 12, textDecorationLine: 'underline' },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  slotTime: { color: colors.text, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  slotBody: { flex: 1 },
  slotTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  slotMeta: { color: colors.textMuted, fontSize: 12 },
});
