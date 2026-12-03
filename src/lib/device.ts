import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

const KEY = 'neighborfarm.deviceId';
let cached: string | null = null;

/** Anonymous per-install ID used only to record "Did you visit?" answers (no accounts in Phase 1). */
export async function getDeviceId(): Promise<string> {
  if (cached) return cached;
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) return (cached = saved);
  } catch {
    // Storage unavailable: fall through and use an in-memory ID for this session.
  }
  cached = Crypto.randomUUID();
  try { await AsyncStorage.setItem(KEY, cached); } catch { /* ignore */ }
  return cached;
}

/** After the server has deleted this device's answers: start fresh with a brand-new random ID. */
export async function resetDeviceId(): Promise<string> {
  cached = Crypto.randomUUID();
  try { await AsyncStorage.setItem(KEY, cached); } catch { /* ignore */ }
  return cached;
}
