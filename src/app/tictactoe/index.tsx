import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMqtt } from '@/providers/mqtt-provider';
import { ModernCard } from '@/components/ui/modern-card';
import { StatusDot } from '@/components/ui/status-dot';
import { Ionicons } from '@expo/vector-icons';

function getStatusColor(status: string) {
  switch (status) {
    case 'X_WINS':
    case 'O_WINS':
      return '#10B981';
    case 'DRAW':
      return '#F59E0B';
    case 'PLAYING':
      return '#3B82F6';
    default:
      return '#94A3B8';
  }
}

export default function TicTacToeGameScreen() {
  const { 
    isConnected, 
    ticTacToeBoard, 
    ticTacToeCurrentPlayer, 
    ticTacToeStatus, 
    ticTacToeMode, 
    playTicTacToeMove,
    ticTacToeUserRole,
    setTicTacToeUserRole,
    startTicTacToeAi,
    joinTicTacToePvp,
    ticTacToePlayerXOccupied,
    ticTacToePlayerOOccupied,
    publishMessage,
    topics
  } = useMqtt();
  
  const board = ticTacToeBoard.padEnd(9, '-').slice(0, 9).split('');
  const isPlaying = ticTacToeStatus === 'PLAYING';
  const isWaitingForO = ticTacToeStatus === 'WAITING_FOR_O';
  const isMyTurn = ticTacToeCurrentPlayer === ticTacToeUserRole;
  
  // Pending transition state to prevent race conditions
  const [pendingRole, setPendingRole] = React.useState<'X' | 'O' | null>(null);

  // Auto-assign role based on server acknowledge
  React.useEffect(() => {
    // If we wanted to join as X and server says X is now taken
    if (pendingRole === 'X' && ticTacToePlayerXOccupied && !ticTacToeUserRole) {
      console.log("TTT: Successfully joined as X");
      setTicTacToeUserRole('X');
      setPendingRole(null);
    }
    // If we wanted to join as O and server says O is now taken
    if (pendingRole === 'O' && ticTacToePlayerOOccupied && !ticTacToeUserRole) {
      console.log("TTT: Successfully joined as O");
      setTicTacToeUserRole('O');
      setPendingRole(null);
    }
  }, [pendingRole, ticTacToePlayerXOccupied, ticTacToePlayerOOccupied, ticTacToeUserRole, setTicTacToeUserRole]);

  const handleJoinPvp = () => {
    // Determine target role before sending command
    const target = isWaitingForO ? 'O' : 'X';
    setPendingRole(target);
    joinTicTacToePvp();
  };

  const handleStartAi = () => {
    setTicTacToeUserRole('O'); 
    startTicTacToeAi();
  };

  const handleReset = () => {
    setTicTacToeUserRole(null);
    setPendingRole(null);
    publishMessage(topics.tictactoeCommand, 'RESET');
  };

  const canMove = isPlaying && isMyTurn && isConnected;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Tic Tac Toe</Text>
            <Text style={styles.subtitle}>Game Board v2.3.1</Text>
          </View>
          <View style={styles.statusContainer}>
            <Text style={styles.statusLabel}>{isConnected ? 'ONLINE' : 'OFFLINE'}</Text>
            <StatusDot active={isConnected} color={isConnected ? '#10B981' : '#94A3B8'} />
          </View>
        </View>

        {!ticTacToeUserRole ? (
          <ModernCard>
            <View style={styles.cardHeader}>
              <Ionicons name="game-controller-outline" size={18} color="#3B82F6" />
              <Text style={styles.cardTitle}>{pendingRole ? 'WAITING FOR SERVER...' : 'JOIN GAME'}</Text>
            </View>
            <View style={styles.roleContainer}>
              <TouchableOpacity 
                style={[styles.modeButton, styles.aiButton, (isPlaying || !!pendingRole) && styles.disabledButton]}
                disabled={!!isPlaying || !!pendingRole}
                onPress={handleStartAi}>
                <Ionicons name="hardware-chip-outline" size={20} color="#FFFFFF" />
                <Text style={styles.controlButtonText}>VS AI</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modeButton, ((ticTacToePlayerXOccupied && ticTacToePlayerOOccupied) || !!pendingRole) && styles.disabledButton]}
                disabled={!!(ticTacToePlayerXOccupied && ticTacToePlayerOOccupied) || !!pendingRole}
                onPress={handleJoinPvp}>
                <Ionicons name="people-outline" size={20} color="#FFFFFF" />
                <Text style={styles.controlButtonText}>
                  {pendingRole ? 'JOINING...' : (isWaitingForO ? 'JOIN AS O' : 'PVP MODE')}
                </Text>
              </TouchableOpacity>
            </View>
          </ModernCard>
        ) : (
          <ModernCard>
            <View style={styles.cardHeader}>
              <Ionicons name="person-circle-outline" size={18} color="#3B82F6" />
              <Text style={styles.cardTitle}>YOUR ROLE</Text>
            </View>
            <View style={styles.roleContainer}>
              <View style={[styles.roleButton, ticTacToeUserRole === 'X' && styles.roleXActive]}>
                <Ionicons name="close" size={24} color={ticTacToeUserRole === 'X' ? '#FFFFFF' : '#3B82F6'} />
                <Text style={[styles.roleText, ticTacToeUserRole === 'X' && styles.roleTextActive]}>
                   {ticTacToeUserRole === 'X' ? 'PLAYER X (YOU)' : 'PLAYER X'}
                </Text>
              </View>
              <View style={[styles.roleButton, ticTacToeUserRole === 'O' && styles.roleOActive]}>
                <Ionicons name="ellipse-outline" size={20} color={ticTacToeUserRole === 'O' ? '#FFFFFF' : '#F59E0B'} />
                <Text style={[styles.roleText, ticTacToeUserRole === 'O' && styles.roleTextActive]}>
                   {ticTacToeUserRole === 'O' ? 'PLAYER O (YOU)' : 'PLAYER O'}
                </Text>
              </View>
            </View>
          </ModernCard>
        )}

        <ModernCard>
          <View style={styles.cardHeader}>
            <Ionicons name="pulse-outline" size={18} color="#3B82F6" />
            <Text style={styles.cardTitle}>GAME STATUS</Text>
          </View>
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>MODE</Text>
              <Text style={styles.statValue}>{ticTacToeMode.toUpperCase()}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>OUTCOME</Text>
              <Text style={[styles.statValue, { color: getStatusColor(ticTacToeStatus) }]}>
                {ticTacToeStatus.replace('_', ' ')}
              </Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>TURN</Text>
              <Text style={styles.statValue}>{ticTacToeCurrentPlayer}</Text>
            </View>
          </View>
        </ModernCard>

        <View style={styles.boardContainer}>
          <View style={styles.boardHeader}>
            <Ionicons name="apps-outline" size={16} color="#94A3B8" />
            <Text style={styles.boardHeaderText}>THE GRID</Text>
          </View>
          <View style={styles.board}>
            {board.map((cell, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.cell,
                  cell !== '-' && styles.cellOccupied,
                  (!canMove) && styles.cellDisabled
                ]}
                disabled={!canMove || cell !== '-'}
                onPress={() => playTicTacToeMove(index)}>
                {cell === 'X' ? (
                  <Ionicons name="close" size={48} color="#3B82F6" />
                ) : cell === 'O' ? (
                  <Ionicons name="ellipse-outline" size={40} color="#F59E0B" />
                ) : (
                  <Text style={styles.emptyText}>+</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.controlsContainer}>
           <TouchableOpacity style={[styles.resetButton]} onPress={handleReset}>
              <Ionicons name="refresh-outline" size={20} color="#FFFFFF" />
              <Text style={styles.controlButtonText}>RESET BOARD</Text>
           </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  scrollContent: { padding: 20, gap: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  statusContainer: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(30, 41, 59, 0.5)', padding: 8, borderRadius: 20 },
  statusLabel: { color: '#94A3B8', fontSize: 10, fontWeight: '800' },
  title: { color: '#F8FAFC', fontSize: 28, fontWeight: '800' },
  subtitle: { color: '#64748B', fontSize: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  cardTitle: { color: '#F1F5F9', fontSize: 14, fontWeight: '800' },
  roleContainer: { flexDirection: 'row', gap: 12 },
  modeButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#1E293B', paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: '#334155' },
  aiButton: { backgroundColor: '#2D3748' },
  disabledButton: { opacity: 0.5 },
  controlButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  roleButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: 'rgba(30, 41, 59, 0.5)', paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: '#334155' },
  roleXActive: { backgroundColor: '#3B82F6', borderColor: '#3B82F6' },
  roleOActive: { backgroundColor: '#F59E0B', borderColor: '#F59E0B' },
  roleText: { color: '#94A3B8', fontSize: 10, fontWeight: '700' },
  roleTextActive: { color: '#FFFFFF' },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  statBox: { flex: 1, gap: 4 },
  statLabel: { color: '#64748B', fontSize: 10, fontWeight: '700' },
  statValue: { color: '#F1F5F9', fontSize: 15, fontWeight: '700' },
  boardContainer: { backgroundColor: 'rgba(30, 41, 59, 0.5)', borderRadius: 24, padding: 16, borderWidth: 1, borderColor: '#334155' },
  boardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, paddingLeft: 4 },
  boardHeaderText: { color: '#94A3B8', fontSize: 11, fontWeight: '700' },
  board: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  cell: { width: '30%', aspectRatio: 1, borderRadius: 16, backgroundColor: '#0F172A', borderWidth: 1, borderColor: '#334155', alignItems: 'center', justifyContent: 'center' },
  cellOccupied: { borderColor: '#1E293B', backgroundColor: '#1E293B' },
  cellDisabled: { opacity: 0.5 },
  emptyText: { color: '#334155', fontSize: 24 },
  resetButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: 'rgba(239, 68, 68, 0.1)', paddingVertical: 16, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.5)' },
  controlsContainer: { marginBottom: 20 },
});
