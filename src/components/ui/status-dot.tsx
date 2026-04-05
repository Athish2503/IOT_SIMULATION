import React, { useEffect } from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import Animated, { 
  useAnimatedStyle, 
  useSharedValue, 
  withRepeat, 
  withTiming, 
  Easing 
} from 'react-native-reanimated';

interface StatusDotProps extends ViewProps {
  color?: string;
  size?: number;
  active?: boolean;
}

export const StatusDot = ({ color = '#00E676', size = 12, active = true }: StatusDotProps) => {
  const opacity = useSharedValue(0.4);

  useEffect(() => {
    if (active) {
      opacity.value = withRepeat(
        withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
    } else {
      opacity.value = 0.4;
    }
  }, [active]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: opacity.value * 0.4 + 0.8 }],
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Animated.View 
        style={[
          styles.glow, 
          { backgroundColor: active ? color : '#95A0AE', borderRadius: size / 2 },
          pulseStyle
        ]} 
      />
      <View 
        style={[
          styles.dot, 
          { backgroundColor: active ? color : '#95A0AE', borderRadius: size / 2, width: size * 0.8, height: size * 0.8 }
        ]} 
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: {
    position: 'absolute',
  },
  glow: {
    position: 'absolute',
    width: '200%',
    height: '200%',
  }
});
