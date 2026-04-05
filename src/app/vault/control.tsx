import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { useMqtt } from '@/providers/mqtt-provider';
import { getVaultDynamicPin, getVaultPinCountdown } from '@/utils/vault-pin';
import { ModernCard } from '@/components/ui/modern-card';

export default function VaultControlScreen() {
  const {
    isConnected,
    broker,
    port,
    vaultAuthState,
    vaultAlertMessage,
    vaultLastEvent,
    approveVaultAccess,
    denyVaultAccess,
    resetVaultAlarm,
    topics,
  } = useMqtt();
  
  const [epochSeconds, setEpochSeconds] = useState(() => Math.floor(Date.now() / 1000));
  const isDynamicPinStage = vaultAuthState === 'DYNAMIC_PIN_REQUIRED';
  const canSendDecision = isConnected && vaultAuthState === 'AWAITING_APP';
  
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
      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View entering={FadeInUp.duration(600)} style={styles.header}>
           <Text style={styles.headerTitle}>Vault Settings</Text>
           <Text style={styles.headerSubtitle}>System changes and manual controls</Text>
        </Animated.View>

        <ModernCard style={styles.metricPanel}>
           <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>SERVER ADDRESS</Text>
              <Text style={styles.infoValue}>{broker}:{port}</Text>
           </View>
           <View style={styles.divider} />
           <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>STATUS</Text>
              <Text style={[styles.infoValue, { color: isConnected ? '#10B981' : '#EF4444' }]}>
                {isConnected ? 'ONLINE' : 'OFFLINE'}
              </Text>
           </View>
        </ModernCard>

        <Text style={styles.sectionHeading}>Direct Controls</Text>
        <View style={styles.actionGrid}>
           <TouchableOpacity 
             style={[styles.actionBtn, styles.btnApprove, !canSendDecision && styles.disabled]} 
             onPress={approveVaultAccess}
             disabled={!canSendDecision}
            >
              <Ionicons name="checkmark-circle" size={18} color="#FFF" />
              <Text style={styles.btnText}>APPROVE</Text>
           </TouchableOpacity>
           
           <TouchableOpacity 
             style={[styles.actionBtn, styles.btnDeny, !canSendDecision && styles.disabled]} 
             onPress={denyVaultAccess}
             disabled={!canSendDecision}
            >
              <Ionicons name="close-circle" size={18} color="#FFF" />
              <Text style={styles.btnText}>DENY</Text>
           </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={[styles.fullBtn, styles.btnReset, !isConnected && styles.disabled]} 
          onPress={resetVaultAlarm}
          disabled={!isConnected}
        >
          <Ionicons name="refresh" size={18} color="#FFF" />
          <Text style={styles.btnText}>RESET ALL SYSTEMS</Text>
        </TouchableOpacity>

        <Text style={styles.sectionHeading}>Communication Details</Text>
        <ModernCard delay={200} style={styles.topicPanel}>
           <View style={styles.topicItem}>
              <Text style={styles.topicKey}>Access Request (Read)</Text>
              <View style={styles.topicValueBox}>
                 <Text style={styles.topicValue}>{topics.vaultAuthRequest}</Text>
              </View>
           </View>
           <View style={styles.topicItem}>
              <Text style={styles.topicKey}>Grant Permission (Send)</Text>
              <View style={styles.topicValueBox}>
                 <Text style={styles.topicValue}>{topics.vaultResponse}</Text>
              </View>
           </View>
           <View style={styles.topicItem}>
              <Text style={styles.topicKey}>System Reset (Send)</Text>
              <View style={styles.topicValueBox}>
                 <Text style={styles.topicValue}>{topics.vaultControl}</Text>
              </View>
           </View>
           
           <View style={styles.divider} />
           <Text style={styles.footerHint}>
             Connections are secured. Ensure your server is properly configured before going live.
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
  metricPanel: {
    padding: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F1F5F9',
  },
  divider: {
    height: 1,
    backgroundColor: '#1E293B',
    marginVertical: 14,
  },
  sectionHeading: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 24,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  actionGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  actionBtn: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  btnApprove: {
    backgroundColor: '#10B981',
  },
  btnDeny: {
    backgroundColor: '#EF4444',
  },
  btnReset: {
    backgroundColor: '#0EA5E9',
  },
  fullBtn: {
    height: 52,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  btnText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.3,
  },
  topicPanel: {
    padding: 16,
    gap: 16,
  },
  topicItem: {
    gap: 8,
  },
  topicKey: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  topicValueBox: {
    backgroundColor: '#161B22',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#30363D',
  },
  topicValue: {
    fontSize: 11,
    color: '#8B949E',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  footerHint: {
    fontSize: 11,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 16,
    fontStyle: 'italic',
  },
});



