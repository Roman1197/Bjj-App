import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '../theme/tokens';

interface Props {
  completed: number;
  total: number;
  label?: string;
}

export function ProgressBar({ completed, total, label }: Props) {
  // total can be 0 for a gym with no athletes yet — never divide by it.
  const ratio = total > 0 ? Math.min(1, completed / total) : 0;
  const done = total > 0 && completed >= total;

  return (
    <View style={styles.wrap}>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${ratio * 100}%`, backgroundColor: done ? colors.success : colors.accent },
          ]}
        />
      </View>
      <Text style={styles.label}>{label ?? `${completed}/${total}`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 3 },
  label: { color: colors.textMuted, fontSize: 12, fontVariant: ['tabular-nums'], minWidth: 38 },
});
