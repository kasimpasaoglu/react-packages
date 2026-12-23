import { InputsProvider, type IconComponent, type InputIcons } from '@kasimpasaoglu/react-inputs';
import { useInputsConfig } from '@kasimpasaoglu/react-inputs/internal';
import {
   ArrowDown,
   ArrowUp,
   Columns3,
   Ellipsis,
   GripVertical,
   Inbox,
   ListFilter,
   RotateCcw,
   RotateCw,
   TriangleAlert,
} from 'lucide-react';
import { createContext, useContext, type ReactNode } from 'react';
import type { DataGridFilterInputs } from '../components/dataGrid/types';
import { en, type DataGridLocale } from './locale';

type GridOnlyIcons = {
   columns: IconComponent;
   drag: IconComponent;
   empty: IconComponent;
   error: IconComponent;
   filter: IconComponent;
   /** Button that opens the row actions menu. */
   more: IconComponent;
   resetLayout: IconComponent;
   retry: IconComponent;
   sortAscending: IconComponent;
   sortDescending: IconComponent;
};

export type DataGridIcons = InputIcons & GridOnlyIcons;

type DataGridConfig = {
   locale: DataGridLocale;
   icons: GridOnlyIcons;
   storagePrefix: string;
   filterInputs: DataGridFilterInputs;
};

const DataGridContext = createContext<DataGridConfig>({
   locale: en,
   icons: {
      columns: Columns3,
      drag: GripVertical,
      empty: Inbox,
      error: TriangleAlert,
      filter: ListFilter,
      more: Ellipsis,
      resetLayout: RotateCcw,
      retry: RotateCw,
      sortAscending: ArrowUp,
      sortDescending: ArrowDown,
   },
   storagePrefix: 'react-autotable',
   filterInputs: {},
});

export const useDataGridConfig = () => {
   const config = useContext(DataGridContext);
   const { icons } = useInputsConfig();
   return { ...config, icons: { ...icons, ...config.icons } satisfies DataGridIcons };
};

export type DataGridProviderProps = {
   /** Texts and formats; English when omitted. */
   locale?: DataGridLocale;
   /** Icons to replace; the rest keep their defaults. */
   icons?: Partial<DataGridIcons>;
   /** Start of the localStorage keys of `useGridLayout` and `useClientGridState`. Default `react-autotable`. */
   storagePrefix?: string;
   /** Your own filter inputs per filter type, for every grid below. `renderInput` of a column overrides them. */
   filterInputs?: DataGridFilterInputs;
   children: ReactNode;
};

/** Optional. App-wide settings of the grids below it; anything omitted comes from the provider above. */
export const DataGridProvider = ({ locale, icons, storagePrefix, filterInputs, children }: DataGridProviderProps) => {
   const parent = useContext(DataGridContext);
   return (
      <InputsProvider locale={locale} icons={icons}>
         <DataGridContext
            value={{
               locale: locale ?? parent.locale,
               icons: { ...parent.icons, ...icons },
               storagePrefix: storagePrefix ?? parent.storagePrefix,
               filterInputs: { ...parent.filterInputs, ...filterInputs },
            }}
         >
            {children}
         </DataGridContext>
      </InputsProvider>
   );
};
