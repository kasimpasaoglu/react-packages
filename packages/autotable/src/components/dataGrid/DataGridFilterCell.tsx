import {
   DateRangePicker,
   MultiSelect,
   RangeSliderInput,
   SearchableSelect,
   Select,
   TextInput,
   type DateRangeValue,
   type InputOption,
} from '@kasimpasaoglu/react-inputs';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useDataGridConfig } from '../../lib/config';
import type { DataGridFilterValue } from '../../lib/types/dataGridFilter';
import type {
   DataGridColumnFilter,
   DataGridFilterInputs,
   DataGridFilterOptions,
   DataGridOptionsQuery,
   DataGridRow,
} from './types';

/** `undefined` removes the filter. */
type FilterChange = (value: DataGridFilterValue | undefined) => void;

type FilterCellProps = {
   /** Label and screen reader name of the input. */
   label: string;
   /** Draft of the popover; written when the popover applies it. */
   value: DataGridFilterValue | undefined;
   onChange: FilterChange;
   /** Writes the value without waiting for "Apply" and closes the popover. */
   onApply: FilterChange;
};

const filterClassName = 'w-full';

/** Value of the "All" option that removes the filter; cannot clash with a real value. */
const allValue = '*';
/** Longer lists are searched by typing (`SearchableSelect`). */
const searchableOptionCount = 8;

const noOptions: InputOption[] = [];
const emptyRange: DateRangeValue = { startDate: null, endDate: null };

const isStaticOptions = (source: DataGridFilterOptions): source is readonly InputOption[] => Array.isArray(source);

const asDateRange = (value: DataGridFilterValue | undefined) =>
   typeof value === 'object' && 'startDate' in value ? value : undefined;

const asNumberRange = (value: DataGridFilterValue | undefined) => (typeof value === 'object' && 'min' in value ? value : undefined);

type SingleChoiceProps = {
   label: string;
   options: readonly InputOption[];
   value: string | null;
   disabled?: boolean;
   onChange: (value: string | undefined) => void;
};

/** Closed list with an "All" option on top. */
const SingleChoice = ({ options, onChange, ...props }: SingleChoiceProps) => {
   const { locale } = useDataGridConfig();
   return (
      <Select
         {...props}
         className={filterClassName}
         options={[{ value: allValue, label: locale.grid.all }, ...options]}
         onChange={(next) => onChange(next === allValue ? undefined : next)}
      />
   );
};

const BooleanFilter = ({ label, value, onApply }: FilterCellProps) => {
   const { locale } = useDataGridConfig();
   return (
      <SingleChoice
         label={label}
         options={[
            { value: 'true', label: locale.grid.yes },
            { value: 'false', label: locale.grid.no },
         ]}
         value={typeof value === 'boolean' ? String(value) : null}
         onChange={(next) => onApply(next === undefined ? undefined : next === 'true')}
      />
   );
};

type OptionsFilterProps = FilterCellProps & {
   type: 'select' | 'multiSelect';
   inputs: DataGridFilterInputs;
   options: readonly InputOption[];
   /** The options could not be loaded: the filter is unusable, the page keeps working. */
   disabled?: boolean;
};

const OptionsFilter = ({ type, inputs, label, value, onChange, onApply, options, disabled = false }: OptionsFilterProps): ReactNode => {
   if (type === 'multiSelect') {
      const selected = Array.isArray(value) ? value : undefined;
      if (inputs.multiSelect) return inputs.multiSelect({ label, value: selected, onChange, onApply, options, disabled });
      return (
         <MultiSelect
            label={label}
            className={filterClassName}
            options={options}
            value={selected ?? []}
            disabled={disabled}
            onChange={(next) => onChange(next.length === 0 ? undefined : next)}
         />
      );
   }

   const selected = typeof value === 'string' ? value : undefined;
   if (inputs.select) return inputs.select({ label, value: selected, onChange, onApply, options, disabled });
   if (options.length > searchableOptionCount) {
      return (
         <SearchableSelect
            label={label}
            className={filterClassName}
            options={options}
            value={selected ?? null}
            disabled={disabled}
            onChange={(next) => onApply(next ?? undefined)}
         />
      );
   }
   return <SingleChoice label={label} options={options} value={selected ?? null} disabled={disabled} onChange={onApply} />;
};

/** Loads the options with the query; if it fails the filter is disabled and reporting the error is up to the app. */
const QueryOptionsFilter = ({ query, ...props }: Omit<OptionsFilterProps, 'options' | 'disabled'> & { query: DataGridOptionsQuery }) => {
   const { data, isError } = useQuery(query);
   return <OptionsFilter {...props} options={data ?? noOptions} disabled={isError} />;
};

type DataGridFilterCellProps<TRow extends DataGridRow> = FilterCellProps & {
   filter: DataGridColumnFilter<TRow>;
   /** Custom inputs by filter type; types missing here use the built-in input. */
   inputs: DataGridFilterInputs;
};

/**
 * The input inside the filter popover: the custom one if there is one, otherwise the built-in input of the filter type.
 * Built-in single-choice inputs apply on selection; the others edit the draft.
 */
export const DataGridFilterCell = <TRow extends DataGridRow>({ filter, inputs, ...props }: DataGridFilterCellProps<TRow>): ReactNode => {
   const { label, value, onChange, onApply } = props;

   if (filter.type === 'text') {
      const text = typeof value === 'string' ? value : undefined;
      if (inputs.text) return inputs.text({ label, value: text, onChange, onApply });
      return (
         <TextInput label={label} className={filterClassName} value={text ?? ''} onChange={(event) => onChange(event.target.value)} />
      );
   }

   if (filter.type === 'dateRange') {
      const range = asDateRange(value);
      if (inputs.dateRange) return inputs.dateRange({ label, value: range, onChange, onApply });
      return <DateRangePicker label={label} className={filterClassName} value={range ?? emptyRange} onChange={onChange} />;
   }

   if (filter.type === 'numberRange') {
      const { min, max } = filter;
      const range = asNumberRange(value);
      if (inputs.numberRange) return inputs.numberRange({ label, value: range, onChange, onApply, min, max });
      return (
         <RangeSliderInput
            label={label}
            min={min}
            max={max}
            value={[range?.min ?? min, range?.max ?? max]}
            onChange={([low, high]) => onChange({ min: low, max: high })}
         />
      );
   }

   if (filter.type === 'boolean') {
      if (inputs.boolean) return inputs.boolean({ label, value: typeof value === 'boolean' ? value : undefined, onChange, onApply });
      return <BooleanFilter {...props} />;
   }

   if (isStaticOptions(filter.options)) return <OptionsFilter {...props} inputs={inputs} type={filter.type} options={filter.options} />;
   return <QueryOptionsFilter {...props} inputs={inputs} type={filter.type} query={filter.options} />;
};
