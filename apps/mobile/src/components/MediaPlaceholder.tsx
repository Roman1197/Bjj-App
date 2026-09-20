import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/tokens';

interface Props {
  label: string;
}

/**
 * Stands in for artwork a card has not got yet. Cards keep their 16:9 shape so a grid stays
 * even once real thumbnails land, but the space says what the item is instead of sitting as a
 * blank void — which is how most of a catalogue looks while it is still being filmed.
 */
export function MediaPlaceholder({ label }: Props) {
  return (
    <View style={styles.box}>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  label: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
});
