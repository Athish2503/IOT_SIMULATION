import Slider from '@react-native-community/slider';
import React from 'react';
import { StatusBar, StyleSheet, Text, TouchableOpacity, View, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, withSpring } from 'react-native-reanimated';

import { useMqtt } from '@/providers/mqtt-provider';
import { ModernCard } from '@/components/ui/modern-card';
import { StatusDot } from '@/components/ui/status-dot';

export default function GasLiveScreen() {
  const {
    isConnected,
    gasLevel,
    alertState,
    valveState,
    fanState,
    emergencyState,
    setGasLevelRemote,
    muteAlarm,
  } = useMqtt();
  
  const isDanger = alertState === 'DANGER';
  const isWarning = alertState === 'WARNING';
  const accentColor = isDanger ? '#EF4444' : isWarning ? '#F59E0B' : '#10B981';

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        
        <Animated.View entering={FadeIn.duration(800)} style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Gas Monitor</Text>
            <Text style={styles.headerSubtitle}>Real-time air quality tracking</Text>
          </View>
          <View style={styles.statusPill}>
            <StatusDot active={isConnected} color={isConnected ? '#10B981' : '#94A3B8'} size={6} />
            <Text style={styles.statusText}>{isConnected ? 'LIVE' : 'OFFLINE'}</Text>
          </View>
        </Animated.View>

        <ModernCard style={styles.mainCard}>
          <View style={styles.metricHeader}>
            <MaterialCommunityIcons name="molecule" size={20} color={accentColor} />
            <Text style={styles.metricTitle}>GAS CONCENTRATION</Text>
          </View>

          <View style={styles.valueContainer}>
            <Text style={[styles.largeValue, { color: accentColor }]}>{gasLevel}</Text>
            <Text style={styles.unit}>PPM</Text>
          </View>

          <View style={styles.statusBarContainer}>
            <View style={styles.statusBarBg}>
              <Animated.View 
                style={[
                  styles.progress, 
                  { backgroundColor: accentColor, width: `${Math.min((gasLevel / 4095) * 100, 100)}%` }
                ]} 
              />
            </View>
          </View>

          <View style={styles.thresholdRow}>
            <Text style={styles.thresholdText}>Normal: 1000</Text>
            <Text style={styles.thresholdText}>Max: 4095</Text>
          </View>
        </ModernCard>

        <View style={styles.actuatorGrid}>
          <ModernCard delay={400}>
            <View style={styles.cardHeader}>
              <Ionicons name="settings-outline" size={18} color="#F8FAFC" />
              <Text style={styles.cardTitle}>SYSTEM STATUS</Text>
            </View>
            
            <View style={styles.pillStack}>
              <DataRow label="Main Supply Valve" value={valveState} color={valveState === 'OPEN' ? '#10B981' : '#EF4444'} />
              <DataRow label="Exhaust Fan" value={fanState} color={fanState === 'ON' ? '#10B981' : '#64748B'} />
              <DataRow label="Auto Safety Mode" value={emergencyState} color={emergencyState === 'ACTIVE' ? '#EF4444' : '#10B981'} />
            </View>
          </ModernCard>

          <ModernCard delay={500}>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="tune-vertical" size={18} color="#3B82F6" />
              <Text style={styles.cardTitle}>TEST SIMULATION</Text>
            </View>
            <View style={styles.sliderContainer}>
              <Text style={styles.sliderHint}>Drag the slider to test alarm levels</Text>
              <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={4095}
                value={gasLevel}
                onValueChange={setGasLevelRemote}
                disabled={!isConnected}
                minimumTrackTintColor={accentColor}
                maximumTrackTintColor="#1E293B"
                thumbTintColor="#F8FAFC"
                {...({} as any)}
              />
            </View>
          </ModernCard>
        </View>

        {isDanger && (
          <Animated.View entering={FadeInDown.springify()} style={styles.emergencyBox}>
             <TouchableOpacity style={styles.muteButton} onPress={muteAlarm}>
                <Ionicons name="notifications-off-outline" size={24} color="#FFF" />
                <Text style={styles.muteText}>STOP ALARM SOUND</Text>
             </TouchableOpacity>
          </Animated.View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}


const DataRow = ({ label, value, color }: { label: string; value: string; color: string }) => (
  <View style={styles.dataRow}>
    <Text style={styles.dataLabel}>{label}</Text>
    <Text style={[styles.dataValue, { color }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 16,
  },
  header: {
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#F8FAFC',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(30, 41, 59, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  statusText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 1,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  mainCard: {
    marginBottom: 0,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  metricTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 1,
  },
  valueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 20,
  },
  largeValue: {
    fontSize: 64,
    fontWeight: '900',
    letterSpacing: -3,
  },
  unit: {
    fontSize: 18,
    fontWeight: '700',
    color: '#475569',
    marginLeft: 8,
  },
  statusBarContainer: {
    marginBottom: 12,
  },
  statusBarBg: {
    height: 10,
    backgroundColor: '#111827',
    borderRadius: 5,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1F2937',
  },
  progress: {
    height: '100%',
    borderRadius: 5,
  },
  thresholdRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  thresholdText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#475569',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  actuatorGrid: {
    gap: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#F1F5F9',
    letterSpacing: 1,
  },
  pillStack: {
    gap: 12,
  },
  dataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  dataLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  dataValue: {
    fontSize: 13,
    fontWeight: '800',
  },
  sliderContainer: {
    marginTop: 0,
  },
  sliderHint: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 16,
    fontWeight: '600',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  emergencyBox: {
    marginTop: 8,
  },
  muteButton: {
    backgroundColor: '#EF4444',
    padding: 18,
    borderRadius: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 8,
  },
  muteText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});




