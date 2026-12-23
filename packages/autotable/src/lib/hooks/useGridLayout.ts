import { useState } from 'react';
import { useDataGridConfig } from '../config';

/**
 * Stored as `{ visible: string[], order?: string[], widths?: Record<string, number> }`. Visible columns are saved (not
 * hidden ones), so a column added later does not show up on its own. Entries with only `visible` are read too.
 */
type StoredLayout = {
   visible?: string[];
   order?: string[];
   widths?: Record<string, number>;
};

const noWidths: Readonly<Record<string, number>> = {};

const toIds = (value: unknown): string[] | undefined => {
   if (!Array.isArray(value)) return undefined;
   return value.filter((id): id is string => typeof id === 'string');
};

const toWidths = (value: unknown): Record<string, number> | undefined => {
   if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
   const entries = Object.entries(value).filter((entry): entry is [string, number] => Number.isFinite(entry[1]) && entry[1] > 0);
   return Object.fromEntries(entries);
};

/** Saved layout; `null` if there is none or it cannot be read or is broken. */
const readLayout = (storageKey: string): StoredLayout | null => {
   try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return null;
      const layout: unknown = JSON.parse(raw);
      if (typeof layout !== 'object' || layout === null) return null;
      return {
         visible: 'visible' in layout ? toIds(layout.visible) : undefined,
         order: 'order' in layout ? toIds(layout.order) : undefined,
         widths: 'widths' in layout ? toWidths(layout.widths) : undefined,
      };
   } catch {
      return null;
   }
};

const writeLayout = (storageKey: string, layout: StoredLayout | null) => {
   try {
      if (layout === null) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, JSON.stringify(layout));
   } catch {
      // Storage disabled or full: the preference lasts for this session only.
   }
};

/**
 * Saved column layout of a grid (hidden columns, order, widths), kept in localStorage per `gridId` as a user preference.
 * `columnIds` and `defaultVisible` must be stable references.
 *
 * - Visibility: without a readable entry, `defaultVisible` is shown and the rest hidden; an empty `defaultVisible` shows
 *   all. One column always stays visible: a change hiding all is not saved, and if none would show, the default is used.
 * - Order: unknown ids in the saved order are skipped, new columns are appended in `columnIds` order.
 * - Width: only columns the user changed are kept; others use their definition. The grid applies the limits.
 * - `reset` removes the entry: default visible columns, `columnIds` order, defined widths.
 */
export const useGridLayout = (gridId: string, columnIds: readonly string[], defaultVisible: readonly string[]) => {
   const { storagePrefix } = useDataGridConfig();
   const storageKey = `${storagePrefix}:dataGrid:${gridId}`;
   const [stored, setStored] = useState(() => readLayout(storageKey));

   const known = (ids: readonly string[]) => ids.filter((id) => columnIds.includes(id));
   let visible = known(stored?.visible ?? defaultVisible);
   if (visible.length === 0) visible = known(defaultVisible);
   if (visible.length === 0) visible = [...columnIds];
   const hidden: readonly string[] = columnIds.filter((id) => !visible.includes(id));

   const storedOrder = known(stored?.order ?? []);
   const order: readonly string[] = [...storedOrder, ...columnIds.filter((id) => !storedOrder.includes(id))];

   const widths = stored?.widths ?? noWidths;

   const update = (patch: StoredLayout) => {
      // A change that does not touch visibility writes no `visible`, so the default stays in effect if none is saved.
      const next = { ...stored, ...patch };
      setStored(next);
      writeLayout(storageKey, next);
   };

   const setHidden = (next: readonly string[]) => {
      const nextVisible = columnIds.filter((id) => !next.includes(id));
      if (nextVisible.length === 0) return;
      update({ visible: nextVisible });
   };

   const setOrder = (next: readonly string[]) => update({ order: [...next] });

   const setWidths = (next: Readonly<Record<string, number>>) => update({ widths: { ...next } });

   const reset = () => {
      setStored(null);
      writeLayout(storageKey, null);
   };

   return { hidden, setHidden, order, setOrder, widths, setWidths, reset };
};
