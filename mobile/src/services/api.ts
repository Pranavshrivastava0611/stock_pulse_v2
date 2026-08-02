import axios from 'axios';
import { getItem } from '../utils/storage';
import { Platform } from 'react-native';

import Constants from 'expo-constants';

// Dynamically resolve machine IP for physical Expo Go devices, fall back to localhost/emulator IPs
const getBaseUrl = () => {
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    if (ip) {
      return `http://${ip}:3001`;
    }
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3001';
  }
  return 'http://localhost:3001';
};

export const API_BASE_URL = getBaseUrl();
export const WS_BASE_URL = API_BASE_URL.replace(/^http/, 'ws');

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Inject JWT token into every request
api.interceptors.request.use(async (config) => {
  try {
    const token = await getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (err) {
    // Platform fallback if storage fails
  }
  return config;
});
