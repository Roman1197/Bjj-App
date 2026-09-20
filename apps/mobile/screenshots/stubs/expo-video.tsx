import React from 'react';
import { View, Text } from 'react-native';

export function useVideoPlayer(source: unknown, setup?: (p: any) => void) {
  const player = { loop: false, currentTime: 0, playing: false, play() {}, pause() {} };
  setup?.(player);
  return player;
}
export function VideoView({ style }: any) {
  return (
    <View style={[style, { alignItems: 'center', justifyContent: 'center', backgroundColor: '#000' }]}>
      <Text style={{ color: '#666' }}>▶ video</Text>
    </View>
  );
}
