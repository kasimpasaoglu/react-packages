import { useSyncExternalStore } from 'react';

// Browsers have no API to ask for Caps Lock; it can only be read from keyboard and mouse events. They are listened to on
// the window, so the state is already known when the field is entered, even if Caps Lock was switched outside it.
const eventTypes = ['keydown', 'keyup', 'pointerdown', 'pointermove'];

const listeners = new Set<() => void>();
let capsLock = false;

const handleEvent = (event: Event) => {
   // Browser autofill sends a plain `Event` as `keydown`, which has no modifier state.
   if (!(event instanceof KeyboardEvent) && !(event instanceof MouseEvent)) return;
   const next = event.getModifierState('CapsLock');
   if (next === capsLock) return;
   capsLock = next;
   listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
   if (listeners.size === 0) {
      eventTypes.forEach((type) => window.addEventListener(type, handleEvent, { capture: true, passive: true }));
   }
   listeners.add(listener);
   return () => {
      listeners.delete(listener);
      if (listeners.size === 0) eventTypes.forEach((type) => window.removeEventListener(type, handleEvent, { capture: true }));
   };
};

/** Whether Caps Lock is on, as of the last key or mouse event on the page; `false` before the first one. */
export const useCapsLock = () =>
   useSyncExternalStore(
      subscribe,
      () => capsLock,
      () => false,
   );
