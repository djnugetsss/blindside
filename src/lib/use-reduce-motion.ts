import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

/** iOS Reduce Motion. Reanimated reads it once at launch; this also follows later changes. */
export function useReduceMotion(): boolean {
  const [reduced, setReduced] = useState(useReducedMotion());
  useEffect(() => {
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}
