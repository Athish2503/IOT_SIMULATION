import Slider from '@react-native-community/slider';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { useMqtt } from '@/providers/mqtt-provider';
import { ModernCard } from '@/components/ui/modern-card';

export default function GasControlScreen() {
  const {
    isConnected,
    gasLevel,
    alertState,
    valveState,
    fanState,
    emergencyState,
    setGasLevelRemote,
    muteAlarm,
    resetActuators,
    setFanRemote,
    setValveRemote,
  } = useMqtt();
  
  const isDanger = alertState === 'DANGER';
  const isEmergency = emergencyState === 'ACTIVE';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View entering={FadeInUp.duration(600)} style={styles.header}>
          <Text style={styles.headerTitle}>System Overrides</Text>
          <Text style={styles.headerSubtitle}>Manual control & simulation</Text>
        </Animated.View>

        <ModernCard delay={100}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="molecule-co2" size={20} color="#10B981" />
            <Text style={styles.sectionTitle}>Simulated Environment</Text>
          </View>
          
          <View style={styles.sliderRow}>
            <Text style={styles.levelValue}>{gasLevel} <Text style={styles.unit}>PPM</Text></Text>
            <Slider
              style={styles.slider}
              minimumValue={0}
              maximumValue={4095}
              value={gasLevel}
              onValueChange={setGasLevelRemote}
              minimumTrackTintColor="#10B981"
              maximumTrackTintColor="#334155"
              disabled={!isConnected}
            />
            <Text style={styles.sliderHint}>Slide to override simulation sensor data</Text>
          </View>
        </ModernCard>

        <View style={styles.controlGrid}>
          <ModernCard style={styles.halfCard} delay={200}>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="fan" size={20} color="#0EA5E9" />
              <Text style={styles.cardLabel}>Exhaust Fan</Text>
            </View>
            <View style={styles.buttonStack}>
              <TouchableOpacity
                style={[styles.btn, fanState === 'ON' && styles.btnActive]}
                onPress={() => setFanRemote('ON')}
                disabled={!isConnected}>
                <Text style={[styles.btnText, fanState === 'ON' && styles.btnTextActive]}>FORCE ON</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, fanState === 'OFF' && styles.btnActive]}
                onPress={() => setFanRemote('OFF')}
                disabled={!isConnected}>
                <Text style={[styles.btnText, fanState === 'OFF' && styles.btnTextActive]}>FORCE OFF</Text>
              </TouchableOpacity>
            </View>
          </ModernCard>

          <ModernCard style={styles.halfCard} delay={300}>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="pipe" size={20} color="#F59E0B" />
              <Text style={styles.cardLabel}>Supply Valve</Text>
            </View>
            <View style={styles.buttonStack}>
              <TouchableOpacity
                style={[styles.btn, valveState === 'OPEN' && styles.btnActive]}
                onPress={() => setValveRemote('OPEN')}
                disabled={!isConnected}>
                <Text style={[styles.btnText, valveState === 'OPEN' && styles.btnTextActive]}>OPEN</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, valveState === 'SHUT' && styles.btnActive]}
                onPress={() => setValveRemote('SHUT')}
                disabled={!isConnected}>
                <Text style={[styles.btnText, valveState === 'SHUT' && styles.btnTextActive]}>SHUT</Text>
              </TouchableOpacity>
            </View>
          </ModernCard>
        </View>

        <View style={styles.emergencyActions}>
           <ModernCard delay={400} style={styles.emergencyCard}>
              <View style={styles.emergencyHeader}>
                 <Ionicons name="shield-checkmark" size={20} color="#F1F5F9" />
                 <Text style={styles.emergencyTitle}>Emergency Management</Text>
              </View>
              
              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.mainBtn, styles.muteBtn, (!isConnected || !isDanger) && styles.disabled]}
                  onPress={muteAlarm}
                  disabled={!isConnected || !isDanger}>
                  <Ionicons name="volume-mute" size={18} color="#FFF" />
                  <Text style={styles.mainBtnText}>MUTE</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.mainBtn, styles.resetBtn, (!isConnected || !isEmergency) && styles.disabled]}
                  onPress={resetActuators}
                  disabled={!isConnected || !isEmergency}>
                  <Ionicons name="refresh" size={18} color="#FFF" />
                  <Text style={styles.mainBtnText}>RESET AUTO</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.footerHint}>Restoring auto-logic allows the ESP32 safety loop to resume control.</Text>
           </ModernCard>
        </View>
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  sliderRow: {
    paddingVertical: 10,
  },
  levelValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#F1F5F9',
    marginBottom: 8,
  },
  unit: {
    fontSize: 16,
    color: '#64748B',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderHint: {
    fontSize: 12,
    color: '#475569',
    marginTop: 8,
    textAlign: 'center',
  },
  controlGrid: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  halfCard: {
    flex: 1,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94A3B8',
  },
  buttonStack: {
    gap: 8,
  },
  btn: {
    backgroundColor: '#161B22',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#30363D',
  },
  btnActive: {
    backgroundColor: '#1E293B',
    borderColor: '#38BDF8',
  },
  btnText: {
    color: '#8B949E',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  btnTextActive: {
    color: '#F1F5F9',
  },
  emergencyActions: {
    marginTop: 12,
  },
  emergencyCard: {
    padding: 20,
    backgroundColor: '#1E222A',
  },
  emergencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  emergencyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F1F5F9',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  mainBtn: {
    flex: 1,
    flexDirection: 'row',
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  muteBtn: {
    backgroundColor: '#EF4444',
  },
  resetBtn: {
    backgroundColor: '#0EA5E9',
  },
  mainBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.3,
  },
  footerHint: {
    fontSize: 11,
    color: '#64748B',
    lineHeight: 16,
    marginTop: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});



