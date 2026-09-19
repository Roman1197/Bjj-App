import { StyleSheet, Text, View } from 'react-native';
import type { Belt } from '@bjj/shared';
import { colors, radius } from '../theme/tokens';

/** Belt colours are the vocabulary of the sport — a coach reads a roster by them, not by text. */
const BELT_COLORS: Record<Belt, { bg: string; fg: string }> = {
  WHITE: { bg: '#EDEDF2', fg: '#1A1A22' },
  BLUE: { bg: '#2B5FD9', fg: '#FFFFFF' },
  PURPLE: { bg: '#7B3FBF', fg: '#FFFFFF' },
  BROWN: { bg: '#6B4326', fg: '#FFFFFF' },
  BLACK: { bg: '#15151C', fg: '#FFFFFF' },
  CORAL: { bg: '#E0614A', fg: '#FFFFFF' },
  RED: { bg: '#C1121F', fg: '#FFFFFF' },
};

interface Props {
  belt: Belt;
  stripes?: number;
}

export function BeltChip({ belt, stripes = 0 }: Props) {
  const palette = BELT_COLORS[belt];
  return (
    <View style={[styles.chip, { backgroundColor: palette.bg }]}>
      <Text style={[styles.label, { color: palette.fg }]}>{belt}</Text>
      {stripes > 0 && (
        <View style={styles.stripes}>
          {Array.from({ length: Math.min(stripes, 4) }).map((_, i) => (
            <View key={i} style={[styles.stripe, { backgroundColor: palette.fg }]} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignSelf: 'flex-start',
  },
  label: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  stripes: { flexDirection: 'row', gap: 2 },
  stripe: { width: 2, height: 8, borderRadius: 1 },
});
