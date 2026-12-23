import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { setDragCursor, swallowNextClick, trackPointerDrag } from '../utils/pointerDrag';

/** Drop position: `index` is the insert position among visible movable columns (in front of column `index`). */
export type ColumnDropTarget = {
   index: number;
   /** Position and height of the drop line (viewport px; clipped to the scroll container). */
   x: number;
   top: number;
   height: number;
};

export type ColumnReorderState = {
   columnId: string;
   label: string;
   /** Box of the header copy that follows the pointer (viewport px). */
   ghost: { x: number; y: number; width: number; height: number };
   /** `null` if the column would stay where it is. */
   drop: ColumnDropTarget | null;
};

type ColumnReorderOptions = {
   /** Scroll container; it holds the movable header cells (elements with `data-column-id`). */
   getScrollElement: () => HTMLElement | null;
   onDrop: (columnId: string, index: number) => void;
};

/** A press released before this much horizontal movement is a click (sort), not a drag. */
const dragThreshold = 5;
/** The table scrolls when the pointer gets this close to an edge. */
const edgeSize = 56;
const edgeStep = 16;

const columnCells = (scroll: HTMLElement) => [...scroll.querySelectorAll<HTMLElement>('[data-column-id]')];

const autoScroll = (scroll: HTMLElement, x: number) => {
   const rect = scroll.getBoundingClientRect();
   if (x < rect.left + edgeSize) scroll.scrollLeft -= edgeStep;
   else if (x > rect.right - edgeSize) scroll.scrollLeft += edgeStep;
};

/** The gap before the middle of the cell under the pointer is the drop position; either side of the source means stay. */
const findDropTarget = (scroll: HTMLElement, columnId: string, x: number): ColumnDropTarget | null => {
   const cells = columnCells(scroll);
   if (cells.length === 0) return null;
   const rects = cells.map((cell) => cell.getBoundingClientRect());
   let index = rects.findIndex((rect) => x < rect.left + rect.width / 2);
   if (index === -1) index = cells.length;
   const from = cells.findIndex((cell) => cell.dataset.columnId === columnId);
   if (index === from || index === from + 1) return null;

   const scrollRect = scroll.getBoundingClientRect();
   let lineX = rects[rects.length - 1].right;
   if (index < rects.length) lineX = rects[index].left;
   lineX = Math.min(Math.max(lineX, scrollRect.left), scrollRect.right);
   return { index, x: lineX, top: scrollRect.top, height: scrollRect.height };
};

/**
 * Moves a column by dragging its header. Released before `dragThreshold` it is a normal click; beyond it a drag starts and
 * the following click is swallowed. The container scrolls near its edges; Escape cancels. The caller draws the feedback
 * (ghost, drop line) from the returned state.
 */
export const useColumnReorder = ({ getScrollElement, onDrop }: ColumnReorderOptions) => {
   const [drag, setDrag] = useState<ColumnReorderState | null>(null);
   const stopRef = useRef<(() => void) | null>(null);

   useEffect(() => () => stopRef.current?.(), []);

   const startDrag = (event: ReactPointerEvent<HTMLElement>, columnId: string, label: string) => {
      if (event.button !== 0 || stopRef.current) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const startX = event.clientX;
      const grabOffset = startX - rect.left;
      let dragging = false;
      let drop: ColumnDropTarget | null = null;

      stopRef.current = trackPointerDrag({
         onMove: (moveEvent) => {
            if (!dragging) {
               if (Math.abs(moveEvent.clientX - startX) < dragThreshold) return;
               dragging = true;
               setDragCursor('grabbing');
            }
            const scroll = getScrollElement();
            if (!scroll) return;
            autoScroll(scroll, moveEvent.clientX);
            drop = findDropTarget(scroll, columnId, moveEvent.clientX);
            setDrag({
               columnId,
               label,
               ghost: { x: moveEvent.clientX - grabOffset, y: rect.top, width: rect.width, height: rect.height },
               drop,
            });
         },
         onEnd: (committed) => {
            stopRef.current = null;
            if (!dragging) return;
            setDrag(null);
            swallowNextClick();
            if (committed && drop) onDrop(columnId, drop.index);
         },
      });
   };

   return { drag, startDrag };
};
