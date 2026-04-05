import React from 'react';
import { StyleSheet, View, ViewProps, Platform } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Pressable } from 'react-native';

interface ModernCardProps extends ViewProps {
  children: React.ReactNode;
  delay?: number;
  onPress?: () => void;
}

export const ModernCard = ({ children, delay = 0, style, onPress, ...props }: ModernCardProps) => {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const Container = onPress ? Pressable : View;

  return (
    <Animated.View 
      entering={FadeInDown.delay(delay).duration(600).springify()}
      style={[styles.wrapper, animatedStyle, style]}
    >
      <Container
        onPress={onPress}
        onPressIn={onPress ? handlePressIn : undefined}
        onPressOut={onPress ? handlePressOut : undefined}
        style={styles.card}
        {...props}
      >
        <View style={styles.content}>
          {children}
        </View>
      </Container>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
    width: '100%',
  },
  card: {
    backgroundColor: '#1E222A',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#2D3440',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
      web: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
      }
    }),
  },
  content: {
    padding: 20,
  }
});
