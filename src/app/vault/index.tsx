import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ScrollView, StatusBar, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp, RotateInUpRight } from 'react-native-reanimated';

import { useMqtt } from '@/providers/mqtt-provider';
import { getVaultDynamicPin, getVaultPinCountdown } from '@/utils/vault-pin';
import { ModernCard } from '@/components/ui/modern-card';

export default function VaultLiveScreen() {
  const {
    isConnected,
    vaultAuthState,
    vaultAlertMessage,
    vaultLastEvent,
    approveVaultAccess,
    denyVaultAccess,
    resetVaultAlarm,
  } = useMqtt();
  
  const [epochSeconds, setEpochSeconds] = useState(() => Math.floor(Date.now() / 1000));

  const isAwaitingDecision = vaultAuthState === 'AWAITING_APP';
  const isDynamicPinStage = vaultAuthState === 'DYNAMIC_PIN_REQUIRED';
  const isCritical = vaultAuthState === 'ALERT' || vaultAlertMessage === 'CRITICAL_BREACH';
  
  const statusColor = isCritical ? '#EF4444' : isAwaitingDecision ? '#F59E0B' : '#0EA5E9';

  const dynamicPin = useMemo(
    () => (isDynamicPinStage ? getVaultDynamicPin(epochSeconds) : null),
    [epochSeconds, isDynamicPinStage]
  );
  
  const pinCountdown = useMemo(
    () => (isDynamicPinStage ? getVaultPinCountdown(epochSeconds) : null),
    [epochSeconds, isDynamicPinStage]
  );

  useEffect(() => {
    if (!isDynamicPinStage) return;
    const timer = setInterval(() => {
      setEpochSeconds(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [isDynamicPinStage]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scroll}>
        
        <Animated.View entering={FadeInUp.duration(600)} style={styles.header}>
           <Text style={styles.headerTitle}>Vault Access</Text>
           <View style={styles.lockRow}>
              <Ionicons name={isCritical ? "lock-closed" : "shield-checkmark"} size={16} color={statusColor} />
              <Text style={[styles.statusHeader, { color: statusColor }]}>
                {isCritical ? 'LOCKED & SECURED' : 'SYSTEM READY'}
              </Text>
           </View>
        </Animated.View>

        <ModernCard style={styles.statusPanel}>
          <View style={styles.cardHeader}>
             <Text style={styles.cardLabel}>Security Status</Text>
             <View style={[styles.connectivity, { backgroundColor: isConnected ? '#10B98120' : '#EF444420' }]}>
                <Text style={[styles.connectivityText, { color: isConnected ? '#10B981' : '#EF4444' }]}>
                   {isConnected ? 'ONLINE' : 'OFFLINE'}
                </Text>
             </View>
          </View>

          <Text style={[styles.stateValue, { color: statusColor }]}>{vaultAuthState}</Text>
          
          <View style={styles.divider} />
          
          <View style={styles.eventRow}>
             <Ionicons name="time-outline" size={14} color="#64748B" />
             <Text style={styles.eventText}>{vaultLastEvent ?? 'Waiting for access requests...'}</Text>
          </View>
        </ModernCard>

        {isDynamicPinStage ? (
          <ModernCard delay={200} style={styles.pinPanel}>
            <View style={styles.pinHeader}>
               <MaterialCommunityIcons name="security" size={20} color="#F59E0B" />
               <Text style={styles.pinTitle}>Access PIN</Text>
            </View>
            
            <View style={styles.pinContent}>
               <Text style={styles.pinDisplay}>{dynamicPin ?? '----'}</Text>
               <View style={styles.countdownBox}>
                  <Text style={styles.countdownLabel}>New PIN in</Text>
                  <Text style={styles.countdownSec}>{pinCountdown ?? 0}s</Text>
               </View>
            </View>
            
            <View style={styles.pinProgress}>
               <View style={[styles.pinProgressBar, { width: `${((pinCountdown ?? 0) / 60) * 100}%` }]} />
            </View>
          </ModernCard>
        ) : !isAwaitingDecision && !isCritical && (
          <View style={styles.hintBox}>
             <Ionicons name="information-circle-outline" size={16} color="#475569" />
             <Text style={styles.hintText}>PIN will show up here when needed.</Text>
          </View>
        )}

        {isAwaitingDecision && (
           <Animated.View entering={FadeInUp.springify()} style={styles.decisionPanel}>
              <Text style={styles.decisionPrompt}>Approve or Deny Access?</Text>
              <View style={styles.decisionRow}>
                 <TouchableOpacity style={[styles.btn, styles.btnApprove]} onPress={approveVaultAccess}>
                    <Ionicons name="checkmark-circle" size={20} color="#FFF" />
                    <Text style={styles.btnText}>APPROVE</Text>
                 </TouchableOpacity>
                 <TouchableOpacity style={[styles.btn, styles.btnDeny]} onPress={denyVaultAccess}>
                    <Ionicons name="close-circle" size={20} color="#FFF" />
                    <Text style={styles.btnText}>DENY</Text>
                 </TouchableOpacity>
              </View>
           </Animated.View>
        )}

        {isCritical && (
           <ModernCard delay={300} style={styles.alertPanel}>
              <View style={styles.alertHeader}>
                 <MaterialCommunityIcons name="alert-octagon" size={24} color="#EF4444" />
                 <Text style={styles.alertTitle}>VAULT ALARM!</Text>
              </View>
              <Text style={styles.alertMsg}>{vaultAlertMessage}</Text>
              <TouchableOpacity style={styles.resetBtn} onPress={resetVaultAlarm}>
                 <Text style={styles.resetText}>RESET ALARM</Text>
              </TouchableOpacity>
           </ModernCard>
        )}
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
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  statusHeader: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  statusPanel: {
    padding: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  cardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  connectivity: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  connectivityText: {
    fontSize: 9,
    fontWeight: '900',
  },
  stateValue: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  divider: {
    height: 1,
    backgroundColor: '#1E293B',
    marginVertical: 16,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  eventText: {
    fontSize: 12,
    color: '#94A3B8',
    flex: 1,
  },
  pinPanel: {
    marginTop: 12,
    padding: 20,
    backgroundColor: '#0F172A',
    borderColor: '#1E293B',
  },
  pinHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  pinTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F59E0B',
  },
  pinContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pinDisplay: {
    fontSize: 48,
    fontWeight: '900',
    color: '#F1F5F9',
    letterSpacing: 4,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  countdownBox: {
    alignItems: 'flex-end',
  },
  countdownLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  countdownSec: {
    fontSize: 20,
    fontWeight: '800',
    color: '#F1F5F9',
  },
  pinProgress: {
    height: 3,
    backgroundColor: '#1E293B',
    borderRadius: 2,
    marginTop: 20,
    overflow: 'hidden',
  },
  pinProgressBar: {
    height: '100%',
    backgroundColor: '#F59E0B',
  },
  hintBox: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
  },
  hintText: {
    fontSize: 12,
    color: '#475569',
    fontStyle: 'italic',
  },
  decisionPanel: {
    marginTop: 24,
    gap: 16,
  },
  decisionPrompt: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: '#F1F5F9',
  },
  decisionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  btn: {
    flex: 1,
    height: 54,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  btnApprove: {
    backgroundColor: '#10B981',
  },
  btnDeny: {
    backgroundColor: '#EF4444',
  },
  btnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFF',
  },
  alertPanel: {
    marginTop: 16,
    padding: 24,
    backgroundColor: '#450A0A',
    borderColor: '#991B1B',
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFF',
  },
  alertMsg: {
    color: '#FECACA',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 20,
  },
  resetBtn: {
    backgroundColor: '#FFF',
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resetText: {
    color: '#450A0A',
    fontWeight: '900',
    fontSize: 13,
  },
});



