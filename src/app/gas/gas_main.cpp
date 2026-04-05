#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <LiquidCrystal_I2C.h>
#include <ESP32Servo.h> 

const char* ssid = "Wokwi-GUEST";
const char* password = "";
const char* mqtt_server = "192.168.0.75"; // Mosquitto IP

WiFiClient espClient;
PubSubClient client(espClient);
LiquidCrystal_I2C lcd(0x27, 20, 4);
Servo gasValve;

// --- PIN DEFINITIONS ---
const int GAS_SENSOR_PIN = 34; 
const int BUZZER_PIN = 12;
const int LED_PIN = 14;
const int VALVE_SERVO_PIN = 18;
const int FAN_RELAY_PIN = 26;

// CHANGED: Moved to Channel 8 so it doesn't fight the Servo!
const int PWM_CHANNEL = 8; 

const int DANGER_THRESHOLD = 2000; 
const int VALVE_OPEN_ANGLE = 90;
const int VALVE_SHUT_ANGLE = 0;

// --- STATE TRACKERS ---
bool isMuted = false;
bool isBuzzerOn = false; 
int currentGasLevel = 0;
int lastPhysicalRead = 0;

bool isAutoMode = true;    
bool valveIsOpen = true;
bool fanIsOn = false;

// --- ACTUATOR CONTROL FUNCTIONS ---
void setValve(bool open) {
  gasValve.write(open ? VALVE_OPEN_ANGLE : VALVE_SHUT_ANGLE);
  valveIsOpen = open;
}

void setFan(bool on) {
  digitalWrite(FAN_RELAY_PIN, on ? HIGH : LOW);
  fanIsOn = on;
}

// --- MQTT LISTENER ---
void callback(char* topic, byte* payload, unsigned int length) {
  String msg = "";
  for (unsigned int i = 0; i < length; i++) msg += (char)payload[i];
  msg.trim();
  msg.toUpperCase(); 

  String t = String(topic);

  if (t == "home/gas/control") {
    if (msg == "MUTE") {
      isMuted = true;
      Serial.println("App: Alarm Muted");
    } 
    else if (msg == "MODE_AUTO" || msg == "RESET_AUTO") {
      isAutoMode = true;
      Serial.println("App: Switched to AUTO mode");
    } 
    else if (msg == "MODE_MANUAL") {
      isAutoMode = false;
      Serial.println("App: Switched to MANUAL mode");
    } 
    else if (msg == "FAN_ON") {
      isAutoMode = false;
      setFan(true);
      Serial.println("Manual Override: FAN ON");
    } 
    else if (msg == "FAN_OFF") {
      isAutoMode = false;
      setFan(false);
      Serial.println("Manual Override: FAN OFF");
    } 
    else if (msg == "VALVE_OPEN") {
      isAutoMode = false;
      setValve(true);
      Serial.println("Manual Override: VALVE OPEN");
    } 
    else if (msg == "VALVE_SHUT") {
      isAutoMode = false;
      setValve(false);
      Serial.println("Manual Override: VALVE SHUT");
    }
  } 
  else if (t == "home/gas/set") {
    currentGasLevel = constrain(msg.toInt(), 0, 4095);
    Serial.println("App Override Gas Level: " + String(currentGasLevel));
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  pinMode(FAN_RELAY_PIN, OUTPUT);
  
  // Setup Servo
  gasValve.attach(VALVE_SERVO_PIN);
  
  // Setup Buzzer Native PWM safely on Channel 8
  ledcSetup(PWM_CHANNEL, 1000, 8); 
  ledcAttachPin(BUZZER_PIN, PWM_CHANNEL); 
  ledcWrite(PWM_CHANNEL, 0); // Guarantee silence on boot by setting duty cycle to 0
  
  // Set Safe Defaults
  setValve(true);  
  setFan(false);   
  
  // Setup LCD
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0); lcd.print("Smart Gas Monitor");
  lcd.setCursor(0, 1); lcd.print("Connecting WiFi...");
  
  lastPhysicalRead = analogRead(GAS_SENSOR_PIN);
  currentGasLevel = lastPhysicalRead;

  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  
  lcd.setCursor(0, 1); lcd.print("WiFi Connected!   ");
  
  client.setServer(mqtt_server, 1883);
  client.setCallback(callback);
}

void loop() {
  if (!client.connected()) {
    while (!client.connected()) {
      lcd.setCursor(0, 2); lcd.print("MQTT Connecting...");
      if (client.connect("ESP32_GasSensor")) { 
        client.subscribe("home/gas/control"); 
        client.subscribe("home/gas/set"); 
      } else delay(5000);
    }
  }
  client.loop(); 

  static unsigned long lastUpdate = 0;
  if (millis() - lastUpdate > 1000) { 
    lastUpdate = millis();
    
    // Read the physical dial
    int physicalRead = analogRead(GAS_SENSOR_PIN);
    
    if (abs(physicalRead - lastPhysicalRead) > 50) {
      currentGasLevel = physicalRead;
      lastPhysicalRead = physicalRead;
    }
    
    // --- EVALUATE DANGER ---
    bool gasDanger = currentGasLevel > DANGER_THRESHOLD;

    // --- AUTO MODE LOGIC ---
    if (isAutoMode) {
      if (gasDanger) {
        setValve(false); // SHUT VALVE
        setFan(true);    // ON FAN
      } else {
        setValve(true);  // OPEN VALVE
        setFan(false);   // OFF FAN
        isMuted = false; // Clear mute when safe
      }
    }

    // --- ALARM & LED LOGIC ---
    digitalWrite(LED_PIN, gasDanger ? HIGH : LOW);

    if (gasDanger && !isMuted) {
      if (!isBuzzerOn) { 
        ledcWriteTone(PWM_CHANNEL, 1000); // Set frequency
        isBuzzerOn = true; 
      }
    } else {
      if (isBuzzerOn) { 
        ledcWrite(PWM_CHANNEL, 0); // Drop duty cycle to 0 for total silence
        isBuzzerOn = false; 
      }
    }

    // --- PUBLISH TELEMETRY ---
    client.publish("home/gas/level", String(currentGasLevel).c_str());
    client.publish("home/gas/alert", gasDanger ? "DANGER" : "SAFE");
    client.publish("home/gas/actuator/valve", valveIsOpen ? "OPEN" : "SHUT");
    client.publish("home/gas/actuator/fan", fanIsOn ? "ON" : "OFF");
    client.publish("home/gas/mode", isAutoMode ? "AUTO" : "MANUAL");

    // --- LCD DISPLAY UPDATE ---
    lcd.clear();
    lcd.setCursor(0, 0); lcd.print("Smart Gas Monitor");
    lcd.setCursor(0, 1); lcd.print("Lvl: " + String(currentGasLevel) + " PPM");
    
    lcd.setCursor(0, 2); 
    lcd.print(String(isAutoMode ? "AUTO  " : "MAN   ") + "V:" + (valveIsOpen ? "OPEN" : "SHUT"));
    
    lcd.setCursor(0, 3); 
    lcd.print(String("F:") + (fanIsOn ? "ON " : "OFF") + "  A:" + (gasDanger ? "DANGER" : "SAFE"));
  }
}