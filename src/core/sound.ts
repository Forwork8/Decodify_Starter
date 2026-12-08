/**
 * Back-compat shim over the richer audio engine in `src/core/audio.ts`.
 * Existing call sites (`cue`, `toggleSound`, `soundEnabled`) keep working; new
 * code should use `sfx` / `playMusic` / `voice` from the audio module.
 */
export { cue } from '@/core/audio';
import { isMuted, toggleMute } from '@/core/audio';

export function soundEnabled(): boolean {
  return !isMuted();
}

export function toggleSound(): boolean {
  return toggleMute();
}
