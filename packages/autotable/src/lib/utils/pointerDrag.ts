type PointerDragHandlers = {
   onMove: (event: PointerEvent) => void;
   /** `true`: released; `false`: cancelled (Escape, `pointercancel` or `stop`). */
   onEnd: (committed: boolean) => void;
};

/**
 * Tracks a drag on the window, so moves and release arrive outside the element too. Escape and `pointercancel` cancel it.
 * The returned function removes the listeners and cancels (unmount cleanup); it does nothing if the drag is over.
 */
export const trackPointerDrag = ({ onMove, onEnd }: PointerDragHandlers) => {
   let active = true;

   const end = (committed: boolean) => {
      if (!active) return;
      active = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKeyDown, true);
      setDragCursor(null);
      onEnd(committed);
   };
   const onUp = () => end(true);
   const onCancel = () => end(false);
   const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      end(false);
   };

   window.addEventListener('pointermove', onMove);
   window.addEventListener('pointerup', onUp);
   window.addEventListener('pointercancel', onCancel);
   window.addEventListener('keydown', onKeyDown, true);
   return () => end(false);
};

/** Fixes the cursor on the whole page and disables text selection while dragging; `null` undoes it. */
export const setDragCursor = (cursor: 'grabbing' | 'col-resize' | null) => {
   document.body.style.cursor = cursor ?? '';
   document.body.style.userSelect = cursor ? 'none' : '';
};

/**
 * Swallows the click after a drag: releasing over the start element makes the browser fire `click` too (e.g. header sort).
 * If no click comes, the listener is removed in the next task.
 */
export const swallowNextClick = () => {
   const swallow = (event: MouseEvent) => {
      event.stopPropagation();
      event.preventDefault();
   };
   window.addEventListener('click', swallow, { capture: true, once: true });
   setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
};
