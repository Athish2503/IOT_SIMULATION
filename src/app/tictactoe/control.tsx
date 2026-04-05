import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMqtt } from '@/providers/mqtt-provider';
import { ModernCard } from '@/components/ui/modern-card';
import { StatusDot } from '@/components/ui/status-dot';
import { Ionicons } from '@expo/vector-icons';

export default function TicTacToeControlScreen() {
  const { isConnected, broker, port, ticTacToeStatus, ticTacToeMode, startTicTacToePvp, startTicTacToeAi, topics } = useMqtt();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Game Controls</Text>
            <Text style={styles.subtitle}>TicTacToe Engine</Text>
          </View>
          <View style={styles.statusContainer}>
            <Text style={styles.statusLabel}>{isConnected ? "ONLINE" : "OFFLINE"}</Text>
            <StatusDot active={isConnected} color={isConnected ? '#F59E0B' : '#94A3B8'} />
          </View>
        </View>

        <ModernCard>
          <View style={styles.cardHeader}>
            <Ionicons name="wifi-outline" size={18} color="#F59E0B" />
            <Text style={styles.cardTitle}>CONNECTION DETAILS</Text>
          </View>
          <View style={styles.metricsGrid}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>ADDRESS</Text>
              <Text style={styles.metricValue}>{broker}</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>PORT</Text>
              <Text style={styles.metricValue}>{port}</Text>
            </View>
          </View>
        </ModernCard>

        <ModernCard>
          <View style={styles.cardHeader}>
            <Ionicons name="options-outline" size={18} color="#3B82F6" />
            <Text style={styles.cardTitle}>GAME SETTINGS</Text>
          </View>
          <View style={styles.infoRow}>
            <View>
              <Text style={styles.infoLabel}>CURRENT MODE</Text>
              <Text style={styles.infoValue}>{ticTacToeMode.toUpperCase()}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.infoLabel}>GAME STATUS</Text>
              <Text style={[styles.infoValue, { color: '#10B981' }]}>{ticTacToeStatus}</Text>
            </View>
          </View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity 
              style={[styles.opButton, styles.pvpButton, !isConnected && styles.disabled]} 
              onPress={startTicTacToePvp} 
              disabled={!isConnected}
            >
              <Ionicons name="people-outline" size={20} color="#FFF" />
              <Text style={styles.opButtonText}>START PVP</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.opButton, styles.aiButton, !isConnected && styles.disabled]} 
              onPress={startTicTacToeAi} 
              disabled={!isConnected}
            >
              <Ionicons name="hardware-chip-outline" size={20} color="#FFF" />
              <Text style={styles.opButtonText}>START AI</Text>
            </TouchableOpacity>
          </View>
        </ModernCard>

        <ModernCard>
          <View style={styles.cardHeader}>
            <Ionicons name="terminal-outline" size={18} color="#64748B" />
            <Text style={styles.cardTitle}>MODBUS DATA CHANNELS</Text>
          </View>
          <View style={styles.topicList}>
            <TopicItem label="STATE TOPIC" value={topics.tictactoeState} />
            <TopicItem label="LEGACY TOPIC" value={topics.tictactoeLegacyState} />
            <TopicItem label="CMD TOPIC" value={topics.tictactoeCommand} />
            <TopicItem label="META TOPIC" value={topics.tictactoeMeta} />
          </View>
          <Text style={styles.instruction}>
            Available Commands: START_PVP, START_AI, MOVE [0-8]
          </Text>
        </ModernCard>

      </ScrollView>
    </SafeAreaView>
  );
}

const TopicItem = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.topicItem}>
    <Text style={styles.topicLabel}>{label}</Text>
    <Text style={styles.topicValue} numberOfLines={1} ellipsizeMode="middle">{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scrollContent: {
    padding: 20,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -1,
  },
  subtitle: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(30, 41, 59, 0.5)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  statusLabel: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  cardTitle: {
    color: '#F1F5F9',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 20,
  },
  metricItem: {
    flex: 1,
    gap: 4,
  },
  metricLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '700',
  },
  metricValue: {
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  infoLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 4,
  },
  infoValue: {
    color: '#F1F5F9',
    fontSize: 18,
    fontWeight: '800',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  opButton: {
    flex: 1,
    height: 54,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  pvpButton: {
    backgroundColor: '#3B82F6',
  },
  aiButton: {
    backgroundColor: '#F59E0B',
  },
  opButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.3,
  },
  topicList: {
    gap: 10,
  },
  topicItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  topicLabel: {
    color: '#64748B',
    fontSize: 9,
    fontWeight: '800',
    width: 90,
  },
  topicValue: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    flex: 1,
  },
  instruction: {
    marginTop: 16,
    color: '#475569',
    fontSize: 10,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
});



