#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <LiquidCrystal_I2C.h>
#include <Keypad.h>
#include <ESP32Servo.h>
#include <Bounce2.h>
#include <time.h>

const char* ssid = "Wokwi-GUEST";
const char* password = "";
const char* mqtt_server = "192.168.163.209"; 

WiFiClient espClient;
PubSubClient client(espClient);
LiquidCrystal_I2C lcd(0x27, 20, 4);
Servo vaultServo;

// --- HARDWARE PINS ---
const int MASTER_KEY_PIN = 32;
const int SERVO_PIN = 33;
const int BUZZER_PIN = 12;
const int LED_PIN = 14;
const int PWM_CHANNEL = 8;

Bounce masterKey = Bounce();

// --- KEYPAD SETUP ---
const byte ROWS = 4; 
const byte COLS = 4; 
char keys[ROWS][COLS] = {
  {'1','2','3','A'},
  {'4','5','6','B'},
  {'7','8','9','C'},
  {'*','0','#','D'}
};
byte rowPins[ROWS] = {19, 18, 5, 17}; 
byte colPins[COLS] = {16, 4, 2, 15}; 
Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

// --- SECURITY DATA ---
const String MASTER_PIN = "1234"; // Static PIN for the Bank Manager
const long SHARED_SECRET = 987654321; // Secret Key for the Customer's Dynamic PIN
int failedAttempts = 0;
String inputBuffer = "";

// The 5 distinct states of the vault
enum AuthState { VAULT_IDLE, WAIT_MASTER_PIN, WAIT_DYNAMIC_PIN, AWAIT_APP, UNLOCKED, ALERT };
AuthState currentState = VAULT_IDLE;

// --- HELPER FUNCTIONS ---
void publishAuthStage(const char* stage) {
  if (client.connected()) client.publish("bank/locker/auth", stage, true);
}

String getDynamicPIN() {
  time_t now;
  time(&now);
  uint32_t timeWindow = static_cast<uint32_t>(now / 60);
  uint32_t wrapped = static_cast<uint32_t>(SHARED_SECRET) * timeWindow + 12345U;
  int32_t hash = static_cast<int32_t>(wrapped) % 10000;
  if (hash < 0) hash = -hash;

  char pinStr[5];
  snprintf(pinStr, sizeof(pinStr), "%04ld", static_cast<long>(hash));
  return String(pinStr);
}

void updateLCD() {
  lcd.clear();
  switch (currentState) {
    case VAULT_IDLE:
      lcd.setCursor(0, 0); lcd.print("BANK VAULT SECURE");
      lcd.setCursor(0, 2); lcd.print("Awaiting Master Key.");
      break;
    case WAIT_MASTER_PIN:
      lcd.setCursor(0, 0); lcd.print("MASTER KEY ACCEPTED");
      lcd.setCursor(0, 1); lcd.print("Enter PIN:");
      lcd.setCursor(0, 2);
      for (int i = 0; i < inputBuffer.length(); i++) lcd.print("*");
      lcd.setCursor(0, 3); lcd.print("# to Submit");
      break;
    case WAIT_DYNAMIC_PIN:
      lcd.setCursor(0, 0); lcd.print("MANAGER VERIFIED");
      lcd.setCursor(0, 1); lcd.print("Customer App PIN:");
      lcd.setCursor(0, 2);
      for (int i = 0; i < inputBuffer.length(); i++) lcd.print("*");
      lcd.setCursor(0, 3); lcd.print("# to Submit");
      break;
    case AWAIT_APP:
      lcd.setCursor(0, 0); lcd.print("VERIFYING IDENTITY..");
      lcd.setCursor(0, 1); lcd.print("Check Mobile App");
      lcd.setCursor(0, 2); lcd.print("For Auth Request.");
      break;
    case UNLOCKED: 
      lcd.setCursor(0, 0); lcd.print("ACCESS GRANTED");
      lcd.setCursor(0, 1); lcd.print("Vault is Unlocked.");
      break;
    case ALERT:
      lcd.setCursor(0, 0); lcd.print("!! SECURITY ALERT !!");
      lcd.setCursor(0, 1); lcd.print("UNAUTHORIZED ACCESS");
      lcd.setCursor(0, 3); lcd.print("SYSTEM LOCKED DOWN");
      break;
  }
}

void triggerAlarm() {
  currentState = ALERT;
  digitalWrite(LED_PIN, HIGH);
  ledcWriteTone(PWM_CHANNEL, 1500); // Blare the siren
  client.publish("bank/locker/alert", "CRITICAL_BREACH");
  updateLCD();
}

void resetSystem() {
  currentState = VAULT_IDLE;
  inputBuffer = "";
  failedAttempts = 0;
  digitalWrite(LED_PIN, LOW);
  ledcWrite(PWM_CHANNEL, 0); // Silence buzzer
  vaultServo.write(0); // Lock vault
  publishAuthStage("VAULT_IDLE");
  updateLCD();
}

// --- MQTT CALLBACK ---
void callback(char* topic, byte* payload, unsigned int length) {
  String msg = "";
  for (unsigned int i = 0; i < length; i++) msg += (char)payload[i];
  
  if (String(topic) == "bank/locker/response" && currentState == AWAIT_APP) {
    if (msg == "APPROVE") {
      currentState = UNLOCKED; 
      vaultServo.write(90); // Unlock!
      updateLCD();
      
      // Auto-lock after 10 seconds
      delay(10000); 
      resetSystem();
    } 
    else if (msg == "DENY") {
      triggerAlarm();
    }
  }
  else if (String(topic) == "bank/locker/control" && msg == "RESET") {
    resetSystem();
  }
}

// --- SETUP ---
void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  
  vaultServo.attach(SERVO_PIN);
  vaultServo.write(0); 
  
  masterKey.attach(MASTER_KEY_PIN, INPUT_PULLUP);
  masterKey.interval(25);
  
  ledcSetup(PWM_CHANNEL, 1000, 8); 
  ledcAttachPin(BUZZER_PIN, PWM_CHANNEL); 
  ledcWrite(PWM_CHANNEL, 0);
  
  lcd.init(); lcd.backlight();
  lcd.setCursor(0, 0); lcd.print("Booting Security...");

  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) delay(500);

  lcd.setCursor(0, 1); lcd.print("Syncing NTP Time...");
  configTime(0, 0, "pool.ntp.org", "time.nist.gov");
  time_t now = time(nullptr);
  int retry = 0;
  while (now < 100000 && retry < 30) {
    delay(500);
    now = time(nullptr);
    retry++;
  }
  
  client.setServer(mqtt_server, 1883);
  client.setCallback(callback);
  
  resetSystem();
}

// --- MAIN LOOP ---
void loop() {
  if (!client.connected()) {
    while (!client.connected()) {
      if (client.connect("ESP32_Vault")) { 
        client.subscribe("bank/locker/response"); 
        client.subscribe("bank/locker/control");
        publishAuthStage("VAULT_IDLE");
      } else delay(5000);
    }
  }
  client.loop(); 

  masterKey.update();
  char key = keypad.getKey();

  // STEP 1: Bank Manager inserts Master Key
  if (masterKey.fell() && currentState == VAULT_IDLE) {
    currentState = WAIT_MASTER_PIN;
    updateLCD();
  }

  // KEYPAD PROCESSING
  if (key) {
    // Collect numbers
    if (key >= '0' && key <= '9' && inputBuffer.length() < 4) {
      inputBuffer += key;
      updateLCD();
    } 
    // Clear buffer
    else if (key == '*') {
      inputBuffer = ""; 
      updateLCD();
    } 
    // Submit PIN
    else if (key == '#') {
      
      // STEP 2: Verify Manager's Static PIN
      if (currentState == WAIT_MASTER_PIN) {
        if (inputBuffer == MASTER_PIN) {
          currentState = WAIT_DYNAMIC_PIN; // Move to Customer PIN
          inputBuffer = "";
          updateLCD();
          publishAuthStage("MASTER_PIN_OK");
        } else {
          failedAttempts++;
          lcd.clear();
          lcd.setCursor(0, 0); lcd.print("INVALID MASTER PIN");
          lcd.setCursor(0, 1); lcd.print("Attempts left: " + String(3 - failedAttempts));
          delay(2000);

          if (failedAttempts >= 3) {
            triggerAlarm();
          } else {
            inputBuffer = "";
            updateLCD();
          }
        }
      } 
      
      // STEP 3: Verify Customer's Dynamic App PIN
      else if (currentState == WAIT_DYNAMIC_PIN) {
        String currentDynamicPIN = getDynamicPIN();
        Serial.println("Expected TOTP: " + currentDynamicPIN); // For debugging
        
        if (inputBuffer == currentDynamicPIN) {
          currentState = AWAIT_APP; // Move to App Verification
          inputBuffer = "";
          updateLCD();
          publishAuthStage("DYNAMIC_PIN_OK");
          client.publish("bank/locker/auth", "REQ_APPROVAL");
        } else {
          failedAttempts++;
          lcd.clear();
          lcd.setCursor(0, 0); lcd.print("INVALID APP PIN");
          lcd.setCursor(0, 1); lcd.print("Attempts left: " + String(3 - failedAttempts));
          publishAuthStage("DYNAMIC_PIN_FAIL");
          delay(2000);

          if (failedAttempts >= 3) {
            triggerAlarm();
          } else {
            inputBuffer = "";
            updateLCD();
          }
        }
      }
    }
  }
}