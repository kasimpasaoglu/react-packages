import { useState } from 'react';

/**
 * Calls `onChange` DURING RENDER whenever `value` changes (compared with Object.is). Use it to reset or adjust local
 * state in response to a prop/value change: a synchronous, flicker-free alternative to `useEffect` + `setState` that
 * runs before paint. It wraps React's "adjust state during render" pattern.
 *
 * Usage:
 *   useResetOnChange(selectedType, () => setPayload([]))
 *
 * Rules / limits:
 * - It is NOT an effect. `onChange` must be pure and may ONLY call setState of the same component (fetch, logging,
 *   subscriptions, navigation belong in an event handler or a real useEffect).
 * - Do not change the watched `value` inside `onChange` (infinite loop).
 * - `value` must be referentially stable: a primitive, server prop or memoized value, not an object created inline during
 *   render (use a composite string key for several fields). To reset a whole subtree, prefer the `key` prop.
 * - Does not run on mount; only on later changes.
 */
export const useResetOnChange = <T>(value: T, onChange: () => void) => {
   const [prev, setPrev] = useState(value);
   if (!Object.is(value, prev)) {
      setPrev(value);
      onChange();
   }
};
