import { Platform, Vibration } from 'react-native';
import * as Haptics from 'expo-haptics';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

const TICK_SOUND_ASSET = require('../../assets/sounds/coupon-tick.wav');
const MIN_FEEDBACK_INTERVAL_MS = 45;

let tickPlayer: AudioPlayer | null = null;
let audioModeConfigured = false;
let lastFeedbackAt = 0;

function isPhonePlatform(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

function ensureAudioPlayer(): AudioPlayer | null {
  if (!isPhonePlatform()) return null;

  if (!audioModeConfigured) {
    audioModeConfigured = true;
    setAudioModeAsync({
      playsInSilentMode: false,
      interruptionMode: 'mixWithOthers',
    }).catch(() => {});
  }

  if (!tickPlayer) {
    try {
      const player = createAudioPlayer(TICK_SOUND_ASSET);
      player.volume = 0.85;
      tickPlayer = player;
    } catch {
      return null;
    }
  }

  return tickPlayer;
}

/**
 * Preload the coupon scroll tick sound so the first swipe on a phone has zero delay.
 */
export function preloadCouponFeedback(): void {
  if (!isPhonePlatform()) return;
  ensureAudioPlayer();
}

/**
 * Play a crisp tactile haptic + tick sound when switching coupons on a phone.
 */
export function playCouponScrollFeedback(): void {
  if (!isPhonePlatform()) return;

  const now = Date.now();
  if (now - lastFeedbackAt < MIN_FEEDBACK_INTERVAL_MS) return;
  lastFeedbackAt = now;

  try {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {
      try {
        Vibration.vibrate(12);
      } catch {}
    });
  } catch {
    try {
      Vibration.vibrate(12);
    } catch {}
  }

  const player = ensureAudioPlayer();
  if (!player) return;

  try {
    player
      .seekTo(0)
      .catch(() => {})
      .finally(() => {
        try {
          player.play();
        } catch {}
      });
  } catch {
    try {
      player.play();
    } catch {}
  }
}
