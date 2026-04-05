import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Link, Stack } from 'expo-router';
import React from 'react';
import { Pressable, useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { MqttProvider } from '@/providers/mqtt-provider';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <MqttProvider>
        <AnimatedSplashOverlay />
        <Stack>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen
            name="gas"
            options={{
              headerShown: true,
              title: 'ATMOSPHERE_NODE',
              headerTintColor: '#F8FAFC',
              headerStyle: { backgroundColor: '#0F172A' },
              headerBackTitle: 'BACK',
              headerShadowVisible: false,
              headerRight: () => (
                <Link href="/" asChild>
                  <Pressable
                    hitSlop={12}
                    style={({ pressed }) => ({
                      opacity: pressed ? 0.6 : 1,
                      marginRight: 8,
                    })}>
                    <Ionicons name="home-outline" size={22} color="#F8FAFC" />
                  </Pressable>
                </Link>
              ),
            }}
          />
          <Stack.Screen
            name="vault"
            options={{
              headerShown: true,
              title: 'SECURITY_VAULT',
              headerTintColor: '#F8FAFC',
              headerStyle: { backgroundColor: '#0F172A' },
              headerBackTitle: 'BACK',
              headerShadowVisible: false,
              headerRight: () => (
                <Link href="/" asChild>
                  <Pressable
                    hitSlop={12}
                    style={({ pressed }) => ({
                      opacity: pressed ? 0.6 : 1,
                      marginRight: 8,
                    })}>
                    <Ionicons name="home-outline" size={22} color="#F8FAFC" />
                  </Pressable>
                </Link>
              ),
            }}
          />
          <Stack.Screen
            name="tictactoe"
            options={{
              headerShown: true,
              title: 'LOGIC_PROCESSOR',
              headerTintColor: '#F8FAFC',
              headerStyle: { backgroundColor: '#0F172A' },
              headerBackTitle: 'BACK',
              headerShadowVisible: false,
              headerRight: () => (
                <Link href="/" asChild>
                  <Pressable
                    hitSlop={12}
                    style={({ pressed }) => ({
                      opacity: pressed ? 0.6 : 1,
                      marginRight: 8,
                    })}>
                    <Ionicons name="home-outline" size={22} color="#F8FAFC" />
                  </Pressable>
                </Link>
              ),
            }}
          />

        </Stack>
      </MqttProvider>
    </ThemeProvider>
  );
}
