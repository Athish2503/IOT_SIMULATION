import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useMqtt } from '@/providers/mqtt-provider';
import { ModernCard } from '@/components/ui/modern-card';

export default function GasAlertsScreen() {
  const { isConnected, gasLevel, alertState, valveState, fanState, emergencyState, broker, port, topics } = useMqtt();
  const [lastSync, setLastSync] = useState<Date | null>(null);

  useEffect(() => {
    setLastSync(new Date());
  }, [alertState, gasLevel, isConnected]);

  const severity = useMemo(() => {
    if (alertState === 'DANGER') {
      return { label: 'CRITICAL', color: '#EF4444', icon: 'alert-decagram' };
    }
    if (alertState === 'SAFE') {
      return { label: 'STABLE', color: '#10B981', icon: 'check-decagram' };
    }
    return { label: 'MONITORING', color: '#F59E0B', icon: 'ProgressClock' };
  }, [alertState]);

  const stats = [
    { label: 'Network', value: isConnected ? 'CONNECTED' : 'OFFLINE', color: isConnected ? '#10B981' : '#EF4444' },
    { label: 'Emergency', value: emergencyState, color: emergencyState === 'ACTIVE' ? '#EF4444' : '#F1F5F9' },
    { label: 'Valve', value: valveState, color: valveState === 'OPEN' ? '#10B981' : '#EF4444' },
    { label: 'Fan', value: fanState, color: fanState === 'ON' ? '#10B981' : '#94A3B8' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
           <Text style={styles.headerTitle}>Gas Diagnostics</Text>
           <Text style={styles.headerSubtitle}>Real-time system telemetry</Text>
        </View>

        <ModernCard style={styles.mainPanel}>
          <Animated.View entering={FadeIn.duration(800)} style={styles.statusRow}>
             <MaterialCommunityIcons name={severity.icon as any} size={32} color={severity.color} />
             <View>
                <Text style={[styles.severityLabel, { color: severity.color }]}>{severity.label}</Text>
                <Text style={styles.syncText}>Last Update: {lastSync ? lastSync.toLocaleTimeString() : '--:--:--'}</Text>
             </View>
          </Animated.View>

          <View style={styles.divider} />

          <View style={styles.statsGrid}>
            {stats.map((s, i) => (
              <View key={i} style={styles.statItem}>
                <Text style={styles.statLabel}>{s.label}</Text>
                <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
              </View>
            ))}
          </View>
        </ModernCard>

        <Text style={styles.sectionHeading}>MQTT Infrastructure</Text>
        <ModernCard delay={200} style={styles.infraCard}>
             <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Active Broker</Text>
                <Text style={styles.infoValue}>{broker}:{port}</Text>
             </View>
             <View style={styles.dividerSmall} />
             
             <View style={styles.topicSection}>
                <Text style={styles.topicHeader}>Command Channels</Text>
                <View style={styles.topicBox}>
                   <Text style={styles.topicText}>VALVE: {topics.gasValveState}</Text>
                   <Text style={styles.topicText}>FAN: {topics.gasFanState}</Text>
                   <Text style={styles.topicText}>EMO: {topics.gasEmergencyState}</Text>
                   <Text style={styles.topicText}>CMD: {topics.gasControl}</Text>
                </View>
             </View>
             
             <Text style={styles.footerNote}>
                Diagnostics are captured from field sensors via standard MQTT protocols.
             </Text>
        </ModernCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F1218',
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#F1F5F9',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 4,
  },
  mainPanel: {
    padding: 24,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  severityLabel: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 1,
  },
  syncText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#2D3440',
    marginVertical: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
  },
  statItem: {
    width: '45%',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  sectionHeading: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 24,
    marginBottom: 12,
    paddingLeft: 4,
  },
  infraCard: {
    padding: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoKey: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
  },
  infoValue: {
    color: '#F1F5F9',
    fontSize: 13,
    fontWeight: '700',
  },
  dividerSmall: {
    height: 1,
    backgroundColor: '#30363D',
    marginVertical: 16,
  },
  topicSection: {
    gap: 10,
  },
  topicHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
    textTransform: 'uppercase',
  },
  topicBox: {
    backgroundColor: '#161B22',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#30363D',
    gap: 6,
  },
  topicText: {
    color: '#8B949E',
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  footerNote: {
    fontSize: 11,
    color: '#475569',
    marginTop: 20,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});



