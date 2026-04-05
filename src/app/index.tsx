import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { type Href, useRouter } from 'expo-router';
import { StyleSheet, Text, View, ScrollView, StatusBar, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { useMqtt } from '@/providers/mqtt-provider';
import { ModernCard } from '@/components/ui/modern-card';
import { StatusDot } from '@/components/ui/status-dot';

export default function MasterMenuScreen() {
  const router = useRouter();
  const { isConnected } = useMqtt();

  const menuItems = [
    {
      id: 'gas',
      title: 'Gas Monitor',
      subtitle: 'Track air quality and leak detection',
      icon: 'molecule',
      color: '#10B981',
      route: '/gas',
      labels: ['Readings', 'Controls', 'Alerts']
    },
    {
      id: 'vault',
      title: 'Bank Vault',
      subtitle: 'Secure access and PIN management',
      icon: 'shield-check-outline',
      color: '#3B82F6',
      route: '/vault',
      labels: ['Access Queue', 'Security Live', 'Logs']
    },
    {
      id: 'tictactoe',
      title: 'Tic Tac Toe',
      subtitle: 'Play against Smart AI',
      icon: 'cpu',
      color: '#F59E0B',
      route: '/tictactoe',
      labels: ['Board', 'AI Match', 'Operations']
    }
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        
        <Animated.View entering={FadeInUp.delay(100).duration(800)} style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.welcomeWrap}>
              <Text style={styles.welcomeText}>SYSTEM DASHBOARD</Text>
              <Text style={styles.headerTitle}>IoT Simulation</Text>
            </View>
            <View style={styles.statusPill}>
              <StatusDot active={isConnected} size={8} color={isConnected ? '#10B981' : '#EF4444'} />
              <Text style={[styles.statusText, { color: isConnected ? '#10B981' : '#94A3B8' }]}>
                {isConnected ? 'ONLINE' : 'OFFLINE'}
              </Text>
            </View>
          </View>
        </Animated.View>

        <View style={styles.grid}>
          {menuItems.map((item, index) => (
            <ModernCard 
              key={item.id} 
              delay={200 + index * 100} 
              onPress={() => router.push(item.route as Href)}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.iconWrap, { backgroundColor: 'rgba(30, 41, 59, 0.5)', borderColor: '#334155' }]}>
                  <MaterialCommunityIcons name={item.icon as any} size={30} color={item.color} />
                </View>
                <View style={styles.cardMeta}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardSubtitle}>{item.subtitle}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#475569" />
              </View>
              
              <View style={styles.tagRow}>
                {item.labels.map((label) => (
                  <View key={label} style={styles.tag}>
                    <Text style={styles.tagText}>{label}</Text>
                  </View>
                ))}
              </View>
            </ModernCard>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>SIMULATION ACTIVE v2.0.4</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 32,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeWrap: {
    flex: 1,
  },
  welcomeText: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  headerTitle: {
    color: '#F8FAFC',
    fontSize: 32,
    fontWeight: '900',
    marginTop: 4,
    letterSpacing: -1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  grid: {
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardMeta: {
    flex: 1,
  },
  cardTitle: {
    color: '#F1F5F9',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  cardSubtitle: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 4,
    fontWeight: '500',
  },
  tagRow: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 8,
  },
  tag: {
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  tagText: {
    color: '#94A3B8',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  footer: {
    marginTop: 40,
    alignItems: 'center',
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  footerText: {
    color: '#475569',
    fontSize: 10,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    letterSpacing: 1,
  },
});




