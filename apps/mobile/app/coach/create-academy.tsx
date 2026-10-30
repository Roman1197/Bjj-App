import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import type { MeResponse } from '@bjj/shared';
import { api, ApiError } from '../../src/api/client';
import { queryKeys } from '../../src/api/queries';
import { useSession } from '../../src/auth/session';
import { deviceTimeZone } from '../../src/lib/timetable';
import { colors, radius, spacing } from '../../src/theme/tokens';

/** Creating an academy makes you its OWNER, which is what reveals the coach tab. */
export default function CreateAcademyScreen() {
  const zone = deviceTimeZone();
  const router = useRouter();
  const client = useQueryClient();
  const setMe = useSession((s) => s.setMe);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [busy, setBusy] = useState(false);

  const slug = slugify(name);
  const canSubmit = name.trim().length >= 2 && slug.length >= 2 && !busy;

  async function submit() {
    if (!canSubmit) return;
    setBusy(true);
    try {
      await api('/academies', {
        method: 'POST',
        body: {
          name: name.trim(),
          slug,
          ...(city.trim() ? { city: city.trim() } : {}),
          // The coach is usually at the gym, so its clock is theirs; the timetable needs one.
          ...(zone ? { timezone: zone } : {}),
        },
      });
      // The session's academy list is what gates the coach tab — refresh it before leaving.
      const me = await api<MeResponse>('/me');
      setMe(me);
      await client.invalidateQueries({ queryKey: queryKeys.me });
      router.back();
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'Could not create the academy.';
      Alert.alert('Not created', message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.intro}>
        Your academy gives you an invite code, a roster, and the ability to assign drills to your
        students.
      </Text>

      <Text style={styles.label}>Academy name</Text>
      <TextInput
        style={styles.input}
        placeholder="Gracie Barra Riga"
        placeholderTextColor={colors.textMuted}
        value={name}
        onChangeText={setName}
        maxLength={100}
      />
      {slug.length > 0 && <Text style={styles.slugHint}>bjjdrills.app/{slug}</Text>}

      <Text style={styles.label}>City (optional)</Text>
      <TextInput
        style={styles.input}
        placeholder="Riga"
        placeholderTextColor={colors.textMuted}
        value={city}
        onChangeText={setCity}
        maxLength={80}
      />

      <Pressable
        style={[styles.submit, !canSubmit && styles.submitDisabled]}
        disabled={!canSubmit}
        onPress={() => void submit()}
      >
        <Text style={[styles.submitText, !canSubmit && styles.submitTextDisabled]}>
"
        "          {busy ? 'Creating…' : 'Create academy'}
"
        "        </Text>
      </Pressable>
    </ScrollView>
  );
}

/** Mirrors the API's slug rule (lowercase kebab-case) so the request is not rejected. */
function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md },
  intro: { color: colors.textMuted, fontSize: 14, lineHeight: 20, marginBottom: spacing.lg },
  label: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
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
  slugHint: { color: colors.textMuted, fontSize: 12, marginTop: spacing.xs },
  submit: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  submitDisabled: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  submitTextDisabled: { color: colors.textMuted },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
