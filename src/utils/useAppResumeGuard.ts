import { useEffect, useRef } from 'react';
import { AppState, Keyboard } from 'react-native';
import type { Animated } from 'react-native';

/**
 * Keeps keyboard-avoiding bottom sheets visually frozen across a
 * background -> foreground round trip.
 *
 * On leaving the app the keyboard is dismissed and the sheet's keyboard shift is
 * snapped to 0 (no animation). Android then fires keyboardDidHide on return, which
 * previously animated the sheet and made it jump. `isResuming()` lets the keyboard
 * handlers ignore those spurious events for a short window after resume.
 */
export function useAppResumeGuard(keyboardShiftAnim: Animated.Value) {
  const resumedAtRef = useRef(0);

  useEffect(() => {
    let prev = AppState.currentState;
    const sub = AppState.addEventListener('change', (next) => {
      if (prev === 'active' && next !== 'active') {
        Keyboard.dismiss();
        keyboardShiftAnim.stopAnimation();
        keyboardShiftAnim.setValue(0);
      } else if (prev !== 'active' && next === 'active') {
        resumedAtRef.current = Date.now();
      }
      prev = next;
    });
    return () => sub.remove();
  }, [keyboardShiftAnim]);

  return () => Date.now() - resumedAtRef.current < 700;
}
