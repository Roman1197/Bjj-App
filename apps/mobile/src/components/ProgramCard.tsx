import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ProgramListItem } from '@bjj/shared';
import { colors, radius, spacing } from '../theme/tokens';
import { LockBadge } from './LockBadge';
import { MediaPlaceholder } from './MediaPlaceholder';

interface Props {
  program: ProgramListItem;
  onPress: () => void;
}

export function ProgramCard({ program, onPress }: Props) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <Pressable style={styles.card} onPress={onPress} accessibilityRole="button">
      <View style={styles.coverWrap}>
        {program.coverUrl && !imageFailed ? (
          <Image
            source={{ uri: program.coverUrl }}
            style={styles.cover}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <MediaPlaceholder label={`${program.moduleCount} module${program.moduleCount === 1 ? '' : 's'}`} />
        )}
        {!program.isUnlocked && (
          <View style={styles.badgeOverlay}>
            <LockBadge tier={program.accessTier} unlocksAt={program.unlocksAt} />
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {program.title}
        </Text>
        {program.subtitle && (
          <Text style={styles.subtitle} numberOfLines={1}>
            {program.subtitle}
          </Text>
        )}
        <Text style={styles.meta}>
          {[
            program.coach,
            `${program.moduleCount} ${program.moduleCount === 1 ? 'module' : 'modules'}`,
            program.level.toLowerCase(),
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  coverWrap: { position: 'relative' },
  cover: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.surfaceAlt },
  badgeOverlay: { position: 'absolute', top: spacing.sm, right: spacing.sm },
  body: { padding: spacing.md },
  title: { color: colors.text, fontSize: 16, fontWeight: '700' },
  subtitle: { color: colors.text, fontSize: 13, marginTop: 2 },
  meta: { color: colors.textMuted, fontSize: 12, marginTop: spacing.xs },
});
