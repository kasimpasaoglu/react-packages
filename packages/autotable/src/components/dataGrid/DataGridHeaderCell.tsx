import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { TableHead } from '../ui/table';
import { useDataGridConfig } from '../../lib/config';
import { cn } from '../../lib/utils';
import type { GridHeader } from './tanstack';

const ariaSort = { asc: 'ascending', desc: 'descending', none: 'none' } as const;

const justifyClassNames = { start: 'justify-start', center: 'justify-center', end: 'justify-end' } as const;

const justifyClassName = (align: GridHeader['align'] = 'start') => justifyClassNames[align];

const focusRingClassName = 'rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

/** Border and background shared by header and body cells; the sticky header is opaque. */
export const headClassName = 'h-8.5 border-b border-border/70 bg-card';

type DataGridHeaderCellProps = {
   header: GridHeader;
   /** The column has an active filter: the header is highlighted. */
   filtered: boolean;
   /** Filter button and popover in the header (`DataGridFilterPopover`). */
   filterControl?: ReactNode;
   /** The column is being dragged. */
   dragging: boolean;
   /** The column is being resized. */
   resizing: boolean;
   /** When given, the header can be dragged; Alt+←/→ calls `onMove`. */
   onDragStart?: (event: PointerEvent<HTMLElement>) => void;
   onMove?: (direction: -1 | 1) => void;
   /** When given, a resize handle appears on the right edge; double click calls `onResizeReset`. */
   onResizeStart?: (event: PointerEvent<HTMLElement>) => void;
   onResizeReset?: () => void;
};

/**
 * Header cell. Click (or Enter / Space when focused) sorts; press and drag moves the column (`useColumnReorder` finds the
 * cell by `data-column-id`). The sort icon shows only on the sorted column; the grip and an idle filter button appear on
 * hover. The resize handle overlaps the next cell, so the cell is not clipped.
 */
export const DataGridHeaderCell = ({
   header,
   filtered,
   filterControl,
   dragging,
   resizing,
   onDragStart,
   onMove,
   onResizeStart,
   onResizeReset,
}: DataGridHeaderCellProps) => {
   const { locale, icons } = useDataGridConfig();
   const messages = locale.grid;
   const reorderable = onDragStart !== undefined;
   const emphasized = header.sorted !== false || filtered;

   const hints = [header.label];
   if (header.sortable) hints.push(messages.clickToSort);
   if (reorderable) hints.push(messages.dragToMove);

   const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
      if (!onMove || !event.altKey) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      if (event.key === 'ArrowLeft') onMove(-1);
      else onMove(1);
   };

   const labelClassName = cn('truncate text-xs font-semibold', emphasized ? 'text-foreground' : 'text-muted-foreground');
   let label = (
      <span
         data-sort-trigger
         tabIndex={reorderable ? 0 : undefined}
         className={cn(labelClassName, focusRingClassName)}
         onKeyDown={onKeyDown}
      >
         {header.content}
      </span>
   );
   if (header.sortable) {
      label = (
         <button
            type="button"
            data-sort-trigger
            className={cn('inline-flex min-w-0 cursor-[inherit] items-center gap-1', focusRingClassName)}
            onClick={header.toggleSorting}
            onKeyDown={onKeyDown}
         >
            <span className={labelClassName}>{header.content}</span>
            {header.sorted === 'asc' && <icons.sortAscending aria-hidden className="size-3.5 flex-none text-foreground" />}
            {header.sorted === 'desc' && <icons.sortDescending aria-hidden className="size-3.5 flex-none text-foreground" />}
         </button>
      );
   }

   return (
      <TableHead
         data-column-id={header.columnId}
         aria-sort={header.sortable ? ariaSort[header.sorted || 'none'] : undefined}
         title={hints.join(' · ')}
         onPointerDown={onDragStart}
         className={cn(headClassName, 'group/head relative pr-3 pl-5', reorderable && 'cursor-grab touch-none select-none')}
      >
         {dragging && <span aria-hidden className="pointer-events-none absolute inset-0 bg-signal-subtle/60" />}
         {reorderable && (
            <icons.drag
               aria-hidden
               className="pointer-events-none absolute top-1/2 left-1 size-3.5 -translate-y-1/2 text-muted-foreground opacity-0 group-hover/head:opacity-100"
            />
         )}
         <div className={cn('relative flex min-w-0 items-center gap-1', justifyClassName(header.align))}>
            {label}
            {filterControl}
         </div>
         {onResizeStart && (
            <span
               role="separator"
               aria-orientation="vertical"
               aria-label={messages.columnWidth(header.label)}
               title={messages.resizeHint}
               className="absolute inset-y-0 -right-1.25 z-2 flex w-2.5 cursor-col-resize touch-none items-center justify-center"
               onPointerDown={onResizeStart}
               onDoubleClick={onResizeReset}
            >
               <span
                  className={cn(
                     'rounded-full',
                     resizing && 'h-3/5 w-0.5 bg-signal',
                     !resizing && 'h-2/5 w-px bg-border/55 group-hover/head:h-3/5 group-hover/head:bg-border',
                  )}
               />
            </span>
         )}
      </TableHead>
   );
};
