const { config } = require('dotenv');
const appJson = require('./app.json');

config();

const extra = {
  ...(appJson.expo.extra ?? {}),
  EXPO_PUBLIC_MQTT_BROKER: process.env.EXPO_PUBLIC_MQTT_BROKER ?? '192.168.0.75',
  EXPO_PUBLIC_MQTT_PORT: process.env.EXPO_PUBLIC_MQTT_PORT ?? '9001',
};

module.exports = {
  expo: {
    ...appJson.expo,
    extra,
  },
};
