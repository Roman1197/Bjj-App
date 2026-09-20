import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { TechniqueListItem } from '@bjj/shared';
import { colors, radius, spacing } from '../theme/tokens';
import { LockBadge } from './LockBadge';
import { MediaPlaceholder } from './MediaPlaceholder';

interface Props {
  technique: TechniqueListItem;
  onPress: () => void;
}

export function TechniqueCard({ technique, onPress }: Props) {
  // A thumbnail that fails to load (flaky gym wifi, a CDN hiccup) must not leave a blank hole.
  const [imageFailed, setImageFailed] = useState(false);
  const minutes = technique.durationSeconds ? Math.round(technique.durationSeconds / 60) : null;

  return (
    <Pressable style={styles.card} onPress={onPress} accessibilityRole="button">
      <View style={styles.thumbWrap}>
        {technique.thumbnailUrl && !imageFailed ? (
          <Image
            source={{ uri: technique.thumbnailUrl }}
            style={styles.thumb}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <MediaPlaceholder label={technique.type.replace('_', ' ')} />
        )}
        {!technique.isPlayable && (
          <View style={styles.badgeOverlay}>
            <LockBadge tier={technique.accessTier} unlocksAt={technique.unlocksAt} />
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {technique.name}
        </Text>
        <Text style={styles.meta}>
          {[technique.position?.name, technique.level, minutes ? `${minutes} min` : null]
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
  thumbWrap: { position: 'relative' },
  thumb: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.surfaceAlt },
  badgeOverlay: { position: 'absolute', top: spacing.sm, right: spacing.sm },
  body: { padding: spacing.md },
  title: { color: colors.text, fontSize: 16, fontWeight: '600' },
  meta: { color: colors.textMuted, fontSize: 13, marginTop: spacing.xs },
});
