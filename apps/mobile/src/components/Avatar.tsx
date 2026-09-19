import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/tokens';

interface Props {
  displayName: string;
  avatarUrl: string | null;
  size?: number;
}

export function Avatar({ displayName, avatarUrl, size = 40 }: Props) {
  const dimensions = { width: size, height: size, borderRadius: size / 2 };

  if (avatarUrl) {
    return <Image source={{ uri: avatarUrl }} style={[styles.image, dimensions]} />;
  }

  return (
    <View style={[styles.fallback, dimensions]}>
      <Text style={[styles.initials, { fontSize: size * 0.38 }]}>{initials(displayName)}</Text>
    </View>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? '').join('') || '?';
}

const styles = StyleSheet.create({
  image: { backgroundColor: colors.surfaceAlt },
  fallback: { backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  initials: { color: colors.textMuted, fontWeight: '700' },
});
