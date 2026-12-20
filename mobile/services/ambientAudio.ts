import type { AmbientSoundId } from '@/features/unwind/exercises';

/**
 * Native placeholder adapter (web uses procedural Web Audio in services/ambientAudio.web.ts).
 * Ready for bundled offline audio tracks with expo-audio on iOS/Android.
 */
export const isAmbientAudioSupported = false;

export function startAmbientSound(_sound: AmbientSoundId, _volume = 0.35): boolean {
  return false;
}

export function stopAmbientSound(): void {
  // No-op until native audio assets are bundled
}
