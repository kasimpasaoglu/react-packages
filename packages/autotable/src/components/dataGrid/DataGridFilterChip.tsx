import { useQuery } from '@tanstack/react-query';
import type { DataGridFilterValue } from '../../lib/types/dataGridFilter';
import type { InputOption } from '@kasimpasaoglu/react-inputs';
import dayjs from 'dayjs';
import { useDataGridConfig } from '../../lib/config';
import type { DataGridLocale } from '../../lib/locale';
import type { DataGridColumnFilter, DataGridFilterOptions, DataGridOptionsQuery, DataGridRow } from './types';

const noOptions: readonly InputOption[] = [];

const isStaticOptions = (source: DataGridFilterOptions): source is readonly InputOption[] => Array.isArray(source);

/** A chip lists at most this many selected labels, the rest become "+N". */
const chipOptionCount = 2;

const formatDay = (iso: string | null, format: string) => {
   if (!iso) return '';
   return dayjs(iso).format(format);
};

const formatOptions = (values: readonly string[], options: readonly InputOption[]) => {
   const labels = values.map((value) => options.find((option) => option.value === value)?.label ?? value);
   if (labels.length <= chipOptionCount) return labels.join(', ');
   return `${labels.slice(0, chipOptionCount).join(', ')} +${labels.length - chipOptionCount}`;
};

/**
 * Short text of an active filter: quoted text, selected labels, dates as days (an open end stays empty), a number range
 * with its ends (`≥` / `≤` when one end is at the column limit).
 */
const formatFilterValue = <TRow extends DataGridRow>(
   filter: DataGridColumnFilter<TRow>,
   value: DataGridFilterValue,
   options: readonly InputOption[],
   locale: DataGridLocale,
) => {
   if (typeof value === 'boolean') {
      if (value) return locale.grid.yes;
      return locale.grid.no;
   }
   if (Array.isArray(value)) return formatOptions(value, options);
   if (typeof value === 'object' && 'min' in value) {
      if (filter.type !== 'numberRange') return '';
      const format = filter.formatValue ?? String;
      if (value.min === value.max) return format(value.min);
      if (value.max === filter.max) return `≥ ${format(value.min)}`;
      if (value.min === filter.min) return `≤ ${format(value.max)}`;
      return `${format(value.min)} – ${format(value.max)}`;
   }
   if (typeof value === 'object') return `${formatDay(value.startDate, locale.dateFormat)}–${formatDay(value.endDate, locale.dateFormat)}`;
   if (filter.type === 'text') return `“${value}”`;
   return formatOptions([value], options);
};

type ChipValueProps<TRow extends DataGridRow> = {
   filter: DataGridColumnFilter<TRow>;
   value: DataGridFilterValue;
};

/** Labels of a filter whose options come from a query; same query as the filter input, read from the cache. */
const QueryChipValue = <TRow extends DataGridRow>({ query, ...props }: ChipValueProps<TRow> & { query: DataGridOptionsQuery }) => {
   const { locale } = useDataGridConfig();
   const { data } = useQuery(query);
   return formatFilterValue(props.filter, props.value, data ?? noOptions, locale);
};

const ChipValue = <TRow extends DataGridRow>({ filter, value }: ChipValueProps<TRow>) => {
   const { locale } = useDataGridConfig();
   if (filter.type !== 'select' && filter.type !== 'multiSelect') return formatFilterValue(filter, value, noOptions, locale);
   if (isStaticOptions(filter.options)) return formatFilterValue(filter, value, filter.options, locale);
   return <QueryChipValue filter={filter} value={value} query={filter.options} />;
};

type DataGridFilterChipProps<TRow extends DataGridRow> = {
   /** Column header. */
   label: string;
   filter: DataGridColumnFilter<TRow>;
   value: DataGridFilterValue;
   /** Opens the filter popover of the column. */
   onOpen: () => void;
   onRemove: () => void;
};

/** An active filter in the toolbar: "Header: value". Clicking edits it, the cross removes it. */
export const DataGridFilterChip = <TRow extends DataGridRow>({ label, filter, value, onOpen, onRemove }: DataGridFilterChipProps<TRow>) => {
   const { locale, icons } = useDataGridConfig();
   return (
   <div className="flex h-6.5 items-center overflow-hidden rounded-full bg-signal-subtle text-xs text-foreground">
      <button
         type="button"
         className="flex h-full items-center gap-1 pr-1 pl-2.5 whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
         onClick={onOpen}
      >
         <span className="font-bold">{label}:</span>
         <span>
            <ChipValue filter={filter} value={value} />
         </span>
      </button>
      <button
         type="button"
         aria-label={locale.grid.removeFilter(label)}
         title={locale.grid.removeFilter(label)}
         className="flex h-full w-6 items-center justify-center opacity-70 outline-none hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
         onClick={onRemove}
      >
         <icons.close className="size-3.5" />
      </button>
   </div>
   );
};
