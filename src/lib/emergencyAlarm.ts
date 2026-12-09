import { Platform, Vibration } from 'react-native';

let webAudioCtx: AudioContext | null = null;
let webRingInterval: ReturnType<typeof setInterval> | null = null;
let webUnlockAttached = false;

function getWebAudioContext(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const Ctor =
    (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
      .AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!webAudioCtx) {
    webAudioCtx = new Ctor();
  }
  return webAudioCtx;
}

export function setupWebAudioUnlock(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || webUnlockAttached) return;
  webUnlockAttached = true;
  const unlock = () => {
    const ctx = getWebAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

function playWebBeep(freq: number, durationSec: number): void {
  const ctx = getWebAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.16, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
  } catch {
    // Browser autoplay policy memblokir audio sebelum interaksi.
  }
}

export function startEmergencyAlarm(): void {
  stopEmergencyAlarm();

  if (Platform.OS === 'web') {
    let high = true;
    playWebBeep(880, 0.3);
    webRingInterval = setInterval(() => {
      high = !high;
      playWebBeep(high ? 880 : 660, 0.3);
    }, 450);
    return;
  }

  Vibration.vibrate([500, 350, 500, 350], true);
}

export function stopEmergencyAlarm(): void {
  if (webRingInterval) {
    clearInterval(webRingInterval);
    webRingInterval = null;
  }
  if (Platform.OS !== 'web') {
    Vibration.cancel();
  }
}
