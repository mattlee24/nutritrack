// Load .env before Expo/Metro read config so EXPO_PUBLIC_* vars are available
require('dotenv').config();

module.exports = require('./app.json');
