import { useLocalSearchParams, useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { isPlaybackTicket, usePlayback, useTechnique } from '../../src/api/queries';
import { LockBadge } from '../../src/components/LockBadge';
import { TechniqueBody } from '../../src/components/TechniqueBody';
import { parseBody } from '../../src/content/technique-body';
import { colors, radius, spacing } from '../../src/theme/tokens';

export default function TechniqueScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { data: technique, isLoading } = useTechnique(slug);
  const { data: ticket } = usePlayback(technique?.videoId ?? null);

  // A PreviewTicket has no hlsUrl: fall back to the free preview rendition, and if the
  // content is locked the paywall CTA below is what the user sees instead of a player.
  const source =
    ticket && isPlaybackTicket(ticket) ? ticket.hlsUrl : (technique?.previewUrl ?? null);
  const player = useVideoPlayer(source, (p) => {
    p.loop = false;
  });

  if (isLoading || !technique) {
    return <ActivityIndicator style={styles.loader} color={colors.accent} />;
  }

  const locked = !technique.isPlayable;
  const body = parseBody(technique.body);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {/* No source at all: show nothing rather than a blank 16:9 box pushing the title down. */}
      {source !== null && (
        <VideoView style={styles.video} player={player} allowsFullscreen nativeControls />
      )}

      <View style={styles.header}>
        <Text style={styles.title}>{technique.name}</Text>
        {locked && <LockBadge tier={technique.accessTier} unlocksAt={technique.unlocksAt} />}
      </View>

      <Text style={styles.meta}>
        {[technique.position?.name, technique.type, technique.level].filter(Boolean).join(' · ')}
      </Text>

      {locked && (
        <Pressable style={styles.cta} onPress={() => router.push('/paywall')}>
          <Text style={styles.ctaText}>
            {technique.unlocksAt
              ? 'Get early access with Elite'
              : `Unlock with ${technique.accessTier}`}
          </Text>
        </Pressable>
      )}

      {technique.summary && <Text style={styles.summary}>{technique.summary}</Text>}

      {/* How to do it, then the detail that makes it work. Bodies without numbered steps are
          prose a coach wrote, so the heading says so. */}
      {body.length > 0 && (
        <Section title={body.some((b) => b.kind === 'step') ? 'Steps' : 'Breakdown'}>
          <TechniqueBody blocks={body} />
        </Section>
      )}

      {technique.keyDetails.length > 0 && (
        <Section title="Key details">
          {technique.keyDetails.map((detail) => (
            <Text key={detail} style={styles.bullet}>
              • {detail}
            </Text>
          ))}
        </Section>
      )}

      {technique.commonMistakes.length > 0 && (
        <Section title="Common mistakes">
          {technique.commonMistakes.map((mistake) => (
            <Text key={mistake} style={styles.bullet}>
              • {mistake}
            </Text>
          ))}
        </Section>
      )}

      {technique.related.length > 0 && (
        <Section title="Chains into">
          {technique.related.map((rel) => (
            <Pressable
              key={`${rel.kind}:${rel.technique.id}`}
              onPress={() => router.push(`/technique/${rel.technique.slug}`)}
            >
              <Text style={styles.link}>
                {rel.kind.replace(/_/g, ' ').toLowerCase()} — {rel.technique.name}
              </Text>
            </Pressable>
          ))}
        </Section>
      )}
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: spacing.xl },
  loader: { marginTop: spacing.xl },
  video: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  title: { color: colors.text, fontSize: 22, fontWeight: '700', flexShrink: 1 },
  meta: { color: colors.textMuted, paddingHorizontal: spacing.md, marginTop: spacing.xs },
  cta: {
    backgroundColor: colors.gold,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  ctaText: { color: '#10101A', fontWeight: '700', fontSize: 15 },
  summary: {
    color: colors.text,
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
    lineHeight: 22,
  },
  section: { paddingHorizontal: spacing.md, marginTop: spacing.lg },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  bullet: { color: colors.textMuted, lineHeight: 22 },
  link: { color: colors.accent, paddingVertical: spacing.xs },
});
