import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Constants from 'expo-constants';
import Paho, { Client as MqttClient } from 'paho-mqtt';

const expoExtra = Constants.expoConfig?.extra as Record<string, string | number> | undefined;
const MQTT_BROKER = String(expoExtra?.EXPO_PUBLIC_MQTT_BROKER ?? process.env.EXPO_PUBLIC_MQTT_BROKER ?? '192.168.0.75');
const MQTT_PORT = Number(expoExtra?.EXPO_PUBLIC_MQTT_PORT ?? process.env.EXPO_PUBLIC_MQTT_PORT ?? '9001');

const TOPICS = {
  gasLevel: 'home/gas/level',
  gasAlert: 'home/gas/alert',
  gasSet: 'home/gas/set',
  gasControl: 'home/gas/control',
  gasValveState: 'home/gas/actuator/valve',
  gasFanState: 'home/gas/actuator/fan',
  gasEmergencyState: 'home/gas/emergency',
  vaultAuthRequest: 'bank/locker/auth',
  vaultResponse: 'bank/locker/response',
  vaultControl: 'bank/locker/control',
  vaultAlert: 'bank/locker/alert',
  tictactoeState: 'experiments/3/tictactoe/state',
  tictactoeCommand: 'experiments/3/tictactoe/command',
  tictactoeMeta: 'experiments/3/meta',
  tictactoeLegacyState: 'tictactoe/state',
} as const;

type AlertState = 'CONNECTING...' | 'DISCONNECTED' | 'SAFE' | 'DANGER' | string;
type ValveState = 'OPEN' | 'SHUT' | 'UNKNOWN';
type FanState = 'ON' | 'OFF' | 'UNKNOWN';
type EmergencyState = 'ACTIVE' | 'IDLE' | 'UNKNOWN';
type VaultAuthState = 'IDLE' | 'DYNAMIC_PIN_REQUIRED' | 'AWAITING_APP' | 'APPROVED' | 'DENIED' | 'ALERT';
type TicTacToeStatus = 'WAITING' | 'PLAYING' | 'X_WINS' | 'O_WINS' | 'DRAW' | 'WAITING_FOR_O' | string;
type TicTacToeMode = 'PVP' | 'AI' | 'IDLE' | string;

type MqttContextValue = {
  broker: string;
  port: number;
  isConnected: boolean;
  gasLevel: number;
  alertState: AlertState;
  valveState: ValveState;
  fanState: FanState;
  emergencyState: EmergencyState;
  vaultAuthState: VaultAuthState;
  vaultAlertMessage: string | null;
  vaultLastEvent: string | null;
  ticTacToeCurrentPlayer: 'X' | 'O';
  ticTacToeStatus: TicTacToeStatus;
  ticTacToeMode: TicTacToeMode;
  ticTacToeBoard: string;
  ticTacToeUserRole: 'X' | 'O' | null;
  ticTacToePlayerXOccupied: boolean;
  ticTacToePlayerOOccupied: boolean;
  setTicTacToeUserRole: (role: 'X' | 'O' | null) => void;
  publishMessage: (topic: string, message: string) => void;
  setGasLevelRemote: (nextLevel: number) => void;
  muteAlarm: () => void;
  resetActuators: () => void;
  setFanRemote: (nextState: 'ON' | 'OFF') => void;
  setValveRemote: (nextState: 'OPEN' | 'SHUT') => void;
  approveVaultAccess: () => void;
  denyVaultAccess: () => void;
  resetVaultAlarm: () => void;
  startTicTacToePvp: () => void;
  startTicTacToeAi: () => void;
  joinTicTacToePvp: () => void;
  playTicTacToeMove: (index: number) => void;
  topics: typeof TOPICS;
};

const MqttContext = createContext<MqttContextValue | undefined>(undefined);

function parseValveState(rawValue: string): ValveState {
  const value = rawValue.trim().toUpperCase();
  if (value === 'OPEN') return 'OPEN';
  if (value === 'SHUT' || value === 'CLOSED') return 'SHUT';
  return 'UNKNOWN';
}

function parseFanState(rawValue: string): FanState {
  const value = rawValue.trim().toUpperCase();
  if (value === 'ON') return 'ON';
  if (value === 'OFF') return 'OFF';
  return 'UNKNOWN';
}

function parseEmergencyState(rawValue: string): EmergencyState {
  const value = rawValue.trim().toUpperCase();
  if (value === 'ACTIVE' || value === 'DANGER') return 'ACTIVE';
  if (value === 'IDLE' || value === 'SAFE' || value === 'CLEAR') return 'IDLE';
  return 'UNKNOWN';
}

export function MqttProvider({ children }: { children: React.ReactNode }) {
  const [isConnected, setIsConnected] = useState(false);
  const [gasLevel, setGasLevel] = useState(0);
  const [alertState, setAlertState] = useState<AlertState>('CONNECTING...');
  const [valveState, setValveState] = useState<ValveState>('UNKNOWN');
  const [fanState, setFanState] = useState<FanState>('UNKNOWN');
  const [emergencyState, setEmergencyState] = useState<EmergencyState>('UNKNOWN');
  const [vaultAuthState, setVaultAuthState] = useState<VaultAuthState>('IDLE');
  const [vaultAlertMessage, setVaultAlertMessage] = useState<string | null>(null);
  const [vaultLastEvent, setVaultLastEvent] = useState<string | null>(null);
  const [ticTacToeCurrentPlayer, setTicTacToeCurrentPlayer] = useState<'X' | 'O'>('X');
  const [ticTacToeStatus, setTicTacToeStatus] = useState<TicTacToeStatus>('WAITING');
  const [ticTacToeMode, setTicTacToeMode] = useState<TicTacToeMode>('IDLE');
  const [ticTacToeBoard, setTicTacToeBoard] = useState('---------');
  const [ticTacToeUserRole, setTicTacToeUserRole] = useState<'X' | 'O' | null>(null);
  const [ticTacToePlayerXOccupied, setTicTacToePlayerXOccupied] = useState(false);
  const [ticTacToePlayerOOccupied, setTicTacToePlayerOOccupied] = useState(false);

  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isUnmountedRef = useRef(false);
  const clientRef = useRef<MqttClient | null>(null);

  const clearReconnect = useCallback(() => {
    if (!reconnectTimeoutRef.current) return;
    clearTimeout(reconnectTimeoutRef.current);
    reconnectTimeoutRef.current = null;
  }, []);

  const scheduleReconnect = useCallback(
    (connect: () => void) => {
      clearReconnect();
      reconnectTimeoutRef.current = setTimeout(connect, 5000);
    },
    [clearReconnect]
  );

  const publishMessage = useCallback((topic: string, message: string) => {
    const client = clientRef.current;
    if (!client || !client.isConnected()) return;

    const mqttMessage = new Paho.Message(message);
    mqttMessage.destinationName = topic;
    client.send(mqttMessage);
  }, []);

  const setGasLevelRemote = useCallback(
    (nextLevel: number) => {
      publishMessage(TOPICS.gasSet, Math.round(nextLevel).toString());
    },
    [publishMessage]
  );

  const muteAlarm = useCallback(() => {
    publishMessage(TOPICS.gasControl, 'MUTE');
  }, [publishMessage]);

  const resetActuators = useCallback(() => {
    publishMessage(TOPICS.gasControl, 'RESET_AUTO');
  }, [publishMessage]);

  const setFanRemote = useCallback(
    (nextState: 'ON' | 'OFF') => {
      publishMessage(TOPICS.gasControl, nextState === 'ON' ? 'FAN_ON' : 'FAN_OFF');
      setFanState(nextState);
    },
    [publishMessage]
  );

  const setValveRemote = useCallback(
    (nextState: 'OPEN' | 'SHUT') => {
      publishMessage(TOPICS.gasControl, nextState === 'OPEN' ? 'VALVE_OPEN' : 'VALVE_SHUT');
      setValveState(nextState);
    },
    [publishMessage]
  );

  const setVaultEvent = useCallback((event: string) => {
    setVaultLastEvent(`${new Date().toLocaleTimeString()} | ${event}`);
  }, []);

  const approveVaultAccess = useCallback(() => {
    if (vaultAuthState !== 'AWAITING_APP') {
      setVaultEvent('APPROVE blocked: waiting for REQ_APPROVAL stage.');
      return;
    }
    publishMessage(TOPICS.vaultResponse, 'APPROVE');
    setVaultAuthState('APPROVED');
    setVaultEvent('APPROVE sent to locker');
  }, [publishMessage, setVaultEvent, vaultAuthState]);

  const denyVaultAccess = useCallback(() => {
    if (vaultAuthState !== 'AWAITING_APP') {
      setVaultEvent('DENY blocked: waiting for REQ_APPROVAL stage.');
      return;
    }
    publishMessage(TOPICS.vaultResponse, 'DENY');
    setVaultAuthState('DENIED');
    setVaultEvent('DENY sent to locker');
  }, [publishMessage, setVaultEvent, vaultAuthState]);

  const resetVaultAlarm = useCallback(() => {
    publishMessage(TOPICS.vaultControl, 'RESET');
    setVaultAuthState('IDLE');
    setVaultAlertMessage(null);
    setVaultEvent('RESET sent to locker');
  }, [publishMessage, setVaultEvent]);

  const startTicTacToePvp = useCallback(() => {
    publishMessage(TOPICS.tictactoeCommand, 'START_PVP');
  }, [publishMessage]);

  const startTicTacToeAi = useCallback(() => {
    publishMessage(TOPICS.tictactoeCommand, 'START_AI');
  }, [publishMessage]);

  const joinTicTacToePvp = useCallback(() => {
    publishMessage(TOPICS.tictactoeCommand, 'JOIN_PVP');
  }, [publishMessage]);

  const playTicTacToeMove = useCallback(
    (index: number) => {
      if (!Number.isInteger(index) || index < 0 || index > 8) return;
      if (!ticTacToeUserRole) {
        console.warn('Game Move: No role selected');
        return;
      }
      publishMessage(TOPICS.tictactoeCommand, `MOVE,${ticTacToeUserRole},${index}`);
    },
    [publishMessage, ticTacToeUserRole]
  );

  const applyTicTacToeState = useCallback(
    (nextPlayer: string, nextStatus: string, nextBoard: string, nextMode?: string, nextX?: boolean, nextO?: boolean) => {
      const player = nextPlayer.trim().toUpperCase();
      if (player === 'X' || player === 'O') {
        setTicTacToeCurrentPlayer(player);
      }

      const status = nextStatus.trim().toUpperCase();
      if (status.length > 0) {
        setTicTacToeStatus(status);
      }

      const board = nextBoard.trim().toUpperCase();
      if (board.length === 9 && /^[XO-]+$/.test(board)) {
        setTicTacToeBoard(board);
      }

      if (typeof nextMode === 'string') {
        const mode = nextMode.trim().toUpperCase();
        if (mode === 'PVP' || mode === 'AI' || mode === 'IDLE') {
          setTicTacToeMode(mode);
        }
      }

      if (nextX !== undefined) setTicTacToePlayerXOccupied(nextX);
      if (nextO !== undefined) setTicTacToePlayerOOccupied(nextO);

      // Auto-reset local role if server has cleared both
      if (nextX === false && nextO === false) {
        setTicTacToeUserRole(null);
      }
    },
    [setTicTacToeUserRole]
  );

  useEffect(() => {
    isUnmountedRef.current = false;

    const clientId = `GasApp_${Math.random().toString(16).slice(2, 10)}`;
    const client = new Paho.Client(MQTT_BROKER, MQTT_PORT, clientId);
    clientRef.current = client;

    const connect = () => {
      if (isUnmountedRef.current) return;

      setAlertState('CONNECTING...');
      client.connect({
        onSuccess: () => {
          if (isUnmountedRef.current) return;

          setIsConnected(true);
          setAlertState('SAFE');

          client.subscribe(TOPICS.gasLevel);
          client.subscribe(TOPICS.gasAlert);
          client.subscribe(TOPICS.gasValveState);
          client.subscribe(TOPICS.gasFanState);
          client.subscribe(TOPICS.gasEmergencyState);
          client.subscribe(TOPICS.vaultAuthRequest);
          client.subscribe(TOPICS.vaultAlert);
          client.subscribe(TOPICS.tictactoeState);
          client.subscribe(TOPICS.tictactoeLegacyState);
          client.subscribe(TOPICS.tictactoeMeta);

          console.log('Connected to Mosquitto MQTT broker.');
        },
        onFailure: (err) => {
          if (isUnmountedRef.current) return;

          setIsConnected(false);
          setAlertState('DISCONNECTED');
          console.log('MQTT connection failed:', err.errorMessage);
          scheduleReconnect(connect);
        },
      });
    };

    client.onConnectionLost = (err) => {
      if (isUnmountedRef.current) return;

      setIsConnected(false);
      setAlertState('DISCONNECTED');
      console.log('MQTT connection lost:', err.errorMessage);
      scheduleReconnect(connect);
    };

    client.onMessageArrived = (msg) => {
      const topic = msg.destinationName;
      const payload = msg.payloadString;

      if (topic === TOPICS.gasLevel) {
        const level = Number.parseInt(payload, 10);
        if (!Number.isNaN(level)) setGasLevel(level);
        return;
      }

      if (topic === TOPICS.gasAlert) {
        const nextAlert = payload.trim().toUpperCase();
        setAlertState(nextAlert as AlertState);

        // Fallback inference: if firmware does not publish actuator topics yet.
        if (nextAlert === 'DANGER') {
          setEmergencyState('ACTIVE');
          setValveState('SHUT');
          setFanState('ON');
        } else if (nextAlert === 'SAFE') {
          setEmergencyState('IDLE');
          setValveState('OPEN');
          setFanState('OFF');
        }
        return;
      }

      if (topic === TOPICS.gasValveState) {
        setValveState(parseValveState(payload));
        return;
      }

      if (topic === TOPICS.gasFanState) {
        setFanState(parseFanState(payload));
        return;
      }

      if (topic === TOPICS.gasEmergencyState) {
        setEmergencyState(parseEmergencyState(payload));
        return;
      }

      if (topic === TOPICS.vaultAuthRequest) {
        const request = payload.trim().toUpperCase();
        if (request === 'VAULT_IDLE') {
          setVaultAuthState('IDLE');
          setVaultAlertMessage(null);
          setVaultEvent('Vault returned to idle.');
          return;
        }

        if (request === 'MASTER_PIN_OK') {
          setVaultAuthState('DYNAMIC_PIN_REQUIRED');
          setVaultAlertMessage(null);
          setVaultEvent('Master PIN verified. Dynamic PIN required.');
          return;
        }

        if (request === 'DYNAMIC_PIN_OK') {
          setVaultAuthState('AWAITING_APP');
          setVaultEvent('Dynamic PIN validated. Waiting app approval.');
          return;
        }

        if (request === 'DYNAMIC_PIN_FAIL') {
          setVaultAuthState('DYNAMIC_PIN_REQUIRED');
          setVaultEvent('Dynamic PIN invalid. Retry required.');
          return;
        }

        if (request === 'REQ_APPROVAL') {
          setVaultAuthState('AWAITING_APP');
          setVaultAlertMessage(null);
          setVaultEvent('Approval request received from locker.');
        }
        return;
      }

      if (topic === TOPICS.vaultAlert) {
        const nextAlert = payload.trim().toUpperCase();
        setVaultAlertMessage(nextAlert);
        if (nextAlert === 'CRITICAL_BREACH') {
          setVaultAuthState('ALERT');
          setVaultEvent('Critical vault breach reported');
        } else {
          setVaultEvent(`Vault alert: ${nextAlert}`);
        }
        return;
      }

      if (topic === TOPICS.tictactoeState) {
        // Preferred Experiment 3 payload is JSON. Keep CSV fallback for compatibility.
        try {
          const parsed = JSON.parse(payload) as {
            currentPlayer?: string;
            status?: string;
            board?: string;
            mode?: string;
            playerX?: boolean;
            playerO?: boolean;
          };
          if (parsed.currentPlayer && parsed.status && parsed.board) {
            applyTicTacToeState(
              parsed.currentPlayer, 
              parsed.status, 
              parsed.board, 
              parsed.mode, 
              parsed.playerX, 
              parsed.playerO
            );
            return;
          }
        } catch {
          // Fallback handled below.
        }

        const parts = payload.split(',');
        if (parts.length >= 3) {
          applyTicTacToeState(parts[0] ?? '', parts[1] ?? '', parts[2] ?? '', parts[3]);
        }
        return;
      }

      if (topic === TOPICS.tictactoeLegacyState) {
        const parts = payload.split(',');
        if (parts.length >= 3) {
          applyTicTacToeState(parts[0] ?? '', parts[1] ?? '', parts[2] ?? '', parts[3]);
        }
      }
    };

    connect();

    return () => {
      isUnmountedRef.current = true;
      clearReconnect();

      if (client.isConnected()) {
        client.disconnect();
      }

      clientRef.current = null;
    };
  }, [applyTicTacToeState, clearReconnect, scheduleReconnect, setVaultEvent]);

  const contextValue = useMemo<MqttContextValue>(
    () => ({
      broker: MQTT_BROKER,
      port: MQTT_PORT,
      isConnected,
      gasLevel,
      alertState,
      valveState,
      fanState,
      emergencyState,
      vaultAuthState,
      vaultAlertMessage,
      vaultLastEvent,
      ticTacToeCurrentPlayer,
      ticTacToeStatus,
      ticTacToeMode,
      ticTacToeBoard,
      ticTacToeUserRole,
      ticTacToePlayerXOccupied,
      ticTacToePlayerOOccupied,
      setTicTacToeUserRole,
      publishMessage,
      setGasLevelRemote,
      muteAlarm,
      resetActuators,
      setFanRemote,
      setValveRemote,
      approveVaultAccess,
      denyVaultAccess,
      resetVaultAlarm,
      startTicTacToePvp,
      startTicTacToeAi,
      joinTicTacToePvp,
      playTicTacToeMove,
      topics: TOPICS,
    }),
    [
      alertState,
      approveVaultAccess,
      denyVaultAccess,
      emergencyState,
      fanState,
      gasLevel,
      isConnected,
      muteAlarm,
      publishMessage,
      resetActuators,
      resetVaultAlarm,
      setFanRemote,
      setGasLevelRemote,
      setValveRemote,
      valveState,
      vaultAlertMessage,
      vaultAuthState,
      vaultLastEvent,
      ticTacToeBoard,
      ticTacToeCurrentPlayer,
      ticTacToeMode,
      ticTacToeStatus,
      ticTacToeUserRole,
      ticTacToePlayerXOccupied,
      ticTacToePlayerOOccupied,
      setTicTacToeUserRole,
      playTicTacToeMove,
      startTicTacToeAi,
      startTicTacToePvp,
      joinTicTacToePvp,
    ]
  );

  return <MqttContext.Provider value={contextValue}>{children}</MqttContext.Provider>;
}

export function useMqtt() {
  const context = useContext(MqttContext);

  if (!context) {
    throw new Error('useMqtt must be used inside MqttProvider.');
  }

  return context;
}
