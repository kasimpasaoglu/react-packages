import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { setDragCursor, trackPointerDrag } from '../utils/pointerDrag';

export type ColumnResizeState = {
   columnId: string;
   width: number;
   /** Anchor of the width label (viewport px): pointer x, top of the handle. */
   x: number;
   y: number;
};

type ColumnResizeOptions = {
   min: number;
   max: number;
   /** Called once on release; not called if the width did not change or Escape cancelled. */
   onResizeEnd: (columnId: string, width: number) => void;
};

/**
 * Column resizing from the handle on the header edge. While dragging, the width is in the returned state (apply it live);
 * the final value is reported on release only, so storage is not written on every move. Escape cancels.
 */
export const useColumnResize = ({ min, max, onResizeEnd }: ColumnResizeOptions) => {
   const [resize, setResize] = useState<ColumnResizeState | null>(null);
   const stopRef = useRef<(() => void) | null>(null);

   useEffect(() => () => stopRef.current?.(), []);

   const startResize = (event: ReactPointerEvent<HTMLElement>, columnId: string, startWidth: number) => {
      if (event.button !== 0 || stopRef.current) return;
      // Keep it from the drag and sort handlers of the header.
      event.stopPropagation();
      event.preventDefault();
      const startX = event.clientX;
      const y = event.currentTarget.getBoundingClientRect().top;
      let width = startWidth;
      setDragCursor('col-resize');
      setResize({ columnId, width, x: startX, y });

      stopRef.current = trackPointerDrag({
         onMove: (moveEvent) => {
            width = Math.min(Math.max(Math.round(startWidth + moveEvent.clientX - startX), min), max);
            setResize({ columnId, width, x: moveEvent.clientX, y });
         },
         onEnd: (committed) => {
            stopRef.current = null;
            setResize(null);
            if (committed && width !== startWidth) onResizeEnd(columnId, width);
         },
      });
   };

   return { resize, startResize };
};
