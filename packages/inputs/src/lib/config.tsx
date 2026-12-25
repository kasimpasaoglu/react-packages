import {
   ArrowBigUpIcon,
   CalendarIcon,
   CheckIcon,
   ChevronDownIcon,
   ChevronLeftIcon,
   ChevronRightIcon,
   ChevronUpIcon,
   EyeIcon,
   EyeOffIcon,
   PaletteIcon,
   XIcon,
} from 'lucide-react';
import { createContext, useContext, type ComponentType, type ReactNode } from 'react';
import { en, type InputsLocale } from './locale';

/** Any component that draws an icon and accepts `className` (lucide, Phosphor, your own SVG component…). */
export type IconComponent = ComponentType<{ className?: string }>;

export type InputIcons = {
   calendar: IconComponent;
   capsLock: IconComponent;
   check: IconComponent;
   chevronDown: IconComponent;
   chevronLeft: IconComponent;
   chevronRight: IconComponent;
   chevronUp: IconComponent;
   close: IconComponent;
   hidePassword: IconComponent;
   palette: IconComponent;
   showPassword: IconComponent;
};

type InputsConfig = { locale: InputsLocale; icons: InputIcons };

const InputsContext = createContext<InputsConfig>({
   locale: en,
   icons: {
      calendar: CalendarIcon,
      capsLock: ArrowBigUpIcon,
      check: CheckIcon,
      chevronDown: ChevronDownIcon,
      chevronLeft: ChevronLeftIcon,
      chevronRight: ChevronRightIcon,
      chevronUp: ChevronUpIcon,
      close: XIcon,
      hidePassword: EyeOffIcon,
      palette: PaletteIcon,
      showPassword: EyeIcon,
   },
});

export const useInputsConfig = () => useContext(InputsContext);

export type InputsProviderProps = {
   /** Texts and formats; English when omitted. */
   locale?: InputsLocale;
   /** Icons to replace; the rest keep their defaults. */
   icons?: Partial<InputIcons>;
   children: ReactNode;
};

/** Optional. Sets the language and icons of every input below it; anything omitted comes from the provider above. */
export const InputsProvider = ({ locale, icons, children }: InputsProviderProps) => {
   const parent = useInputsConfig();
   return (
      <InputsContext value={{ locale: locale ?? parent.locale, icons: { ...parent.icons, ...icons } }}>{children}</InputsContext>
   );
};
