#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>

const char* ssid = "Wokwi-GUEST";
const char* password = "";
const char* mqtt_server = "192.168.163.209"; 
const uint16_t mqtt_port = 1883;

// Topics
const char* exp3StateTopic = "experiments/3/tictactoe/state";
const char* exp3CommandTopic = "experiments/3/tictactoe/command";
const char* legacyStateTopic = "tictactoe/state";
const char* legacyCommandTopic = "tictactoe/command";

WiFiClient espClient;
PubSubClient client(espClient);

// --- GAME STATE ---
char board[9] = {'-','-','-','-','-','-','-','-','-'};
char currentPlayer = 'X'; 
String gameMode = "IDLE"; 
String gameStatus = "WAITING"; 
bool playerX_occupied = false;
bool playerO_occupied = false;

String getBoardString() {
  String boardStr = "";
  for (int i = 0; i < 9; i++) boardStr += board[i];
  return boardStr;
}

void publishGameState() {
  String boardStr = getBoardString();
  String payload = "{";
  payload += "\"experimentId\":\"3\",";
  payload += "\"name\":\"Tic Tac Toe\",";
  payload += "\"currentPlayer\":\"" + String(currentPlayer) + "\",";
  payload += "\"mode\":\"" + gameMode + "\",";
  payload += "\"status\":\"" + gameStatus + "\",";
  payload += "\"board\":\"" + boardStr + "\",";
  payload += "\"playerX\":" + String(playerX_occupied ? "true" : "false") + ",";
  payload += "\"playerO\":" + String(playerO_occupied ? "true" : "false");
  payload += "}";
  
  client.publish(exp3StateTopic, payload.c_str());
  Serial.print("SYNC: "); Serial.println(payload);
}

// --- WIN LOGIC ---
char checkWinner() {
  int wins[8][3] = {{0,1,2}, {3,4,5}, {6,7,8}, {0,3,6}, {1,4,7}, {2,5,8}, {0,4,8}, {2,4,6}};
  for(int i=0; i<8; i++) {
    if(board[wins[i][0]] != '-' && board[wins[i][0]] == board[wins[i][1]] && board[wins[i][1]] == board[wins[i][2]])
      return board[wins[i][0]];
  }
  return '-';
}

void evaluateGame() {
  char winner = checkWinner();
  if (winner == 'X') gameStatus = "X_WINS";
  else if (winner == 'O') gameStatus = "O_WINS";
  else {
    bool full = true;
    for(int i=0; i<9; i++) if(board[i] == '-') full = false;
    if(full) gameStatus = "DRAW";
  }
}

// --- MINIMAX AI ---
int minimax(int depth, bool isMax) {
  char w = checkWinner();
  if (w == 'X') return 10 - depth;
  if (w == 'O') return depth - 10;
  bool full = true; for(int i=0; i<9; i++) if(board[i] == '-') full = false;
  if(full) return 0;

  if (isMax) {
    int best = -1000;
    for (int i = 0; i < 9; i++) if (board[i] == '-') {
      board[i] = 'X'; best = max(best, minimax(depth + 1, false)); board[i] = '-';
    }
    return best;
  } else {
    int best = 1000;
    for (int i = 0; i < 9; i++) if (board[i] == '-') {
      board[i] = 'O'; best = min(best, minimax(depth + 1, true)); board[i] = '-';
    }
    return best;
  }
}

void playAIMove() {
  int bestVal = -1000; int bestMove = -1;
  for (int i = 0; i < 9; i++) if (board[i] == '-') {
    board[i] = 'X'; int moveVal = minimax(0, false); board[i] = '-';
    if (moveVal > bestVal) { bestMove = i; bestVal = moveVal; }
  }
  if (bestMove != -1) {
    board[bestMove] = 'X'; currentPlayer = 'O';
    evaluateGame(); publishGameState();
  }
}

// --- MQTT CALLBACK ---
void callback(char* topic, byte* payload, unsigned int length) {
  String msg = ""; for (unsigned int i = 0; i < length; i++) msg += (char)payload[i];
  msg.trim();
  Serial.print("RX: ["); Serial.print(msg); Serial.println("]");

  if (msg == "START_AI") {
    for(int i=0; i<9; i++) board[i] = '-';
    gameMode = "AI"; 
    gameStatus = "PLAYING";
    playerX_occupied = true; playerO_occupied = true;
    currentPlayer = 'X';
    playAIMove(); 
  }
  else if (msg == "JOIN_PVP") {
    bool isFinished = (gameStatus == "X_WINS" || gameStatus == "O_WINS" || gameStatus == "DRAW");
    
    // Reset board only if starting from scratch OR starting over after a finished game
    if (gameMode != "PVP" || isFinished) {
      Serial.println("Starting new PVP session...");
      gameMode = "PVP";
      for(int i=0; i<9; i++) board[i] = '-';
      playerX_occupied = false;
      playerO_occupied = false;
      currentPlayer = 'X';
      gameStatus = "WAITING";
    }

    if (!playerX_occupied) {
      playerX_occupied = true; 
      gameStatus = "WAITING_FOR_O";
      Serial.println("Player X assigned.");
    } else if (!playerO_occupied) {
      playerO_occupied = true; 
      gameStatus = "PLAYING";
      Serial.println("Player O assigned. Game START.");
    }
    publishGameState();
  }
  else if (msg.startsWith("MOVE,") && gameStatus == "PLAYING") {
    char role = msg.charAt(5); 
    int idx = msg.substring(7).toInt();
    
    if (role == currentPlayer && board[idx] == '-') {
      board[idx] = currentPlayer;
      evaluateGame();
      if (gameStatus == "PLAYING") {
        currentPlayer = (currentPlayer == 'X') ? 'O' : 'X';
        publishGameState();
        if (gameMode == "AI" && currentPlayer == 'X') {
          delay(500); playAIMove();
        }
      } else {
        Serial.println("Game Finished: " + gameStatus);
        publishGameState();
      }
    } else {
      Serial.print("REJECTED: Turn="); Serial.print(currentPlayer); Serial.print(", Role="); Serial.println(role);
    }
  }
  else if (msg == "RESET") {
    gameStatus = "WAITING"; gameMode = "IDLE";
    playerX_occupied = false; playerO_occupied = false;
    for(int i=0; i<9; i++) board[i] = '-';
    publishGameState();
  }
}

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println("\nWiFi Connected");
  client.setServer(mqtt_server, mqtt_port); 
  client.setCallback(callback);
}

void loop() {
  if (!client.connected()) {
    if (client.connect("ESP32_TIC_TAC_TOE_SERVER")) {
      client.subscribe(exp3CommandTopic);
      client.subscribe(legacyCommandTopic);
      publishGameState();
    } else {
      delay(5000);
    }
  }
  client.loop();
}
