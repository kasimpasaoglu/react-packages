import type { ComponentProps } from 'react';
import { useInputsConfig, type InputIcons } from './config';

/** Draws the icon chosen in `InputsProvider`. Components use these instead of importing an icon library. */
const configuredIcon = (name: keyof InputIcons) => {
   const ConfiguredIcon = (props: ComponentProps<'svg'>) => {
      const Icon = useInputsConfig().icons[name];
      return <Icon {...(props as { className?: string })} />;
   };
   return ConfiguredIcon;
};

export const CalendarIcon = configuredIcon('calendar');
export const CheckIcon = configuredIcon('check');
export const ChevronDownIcon = configuredIcon('chevronDown');
export const ChevronLeftIcon = configuredIcon('chevronLeft');
export const ChevronRightIcon = configuredIcon('chevronRight');
export const ChevronUpIcon = configuredIcon('chevronUp');
export const PaletteIcon = configuredIcon('palette');
export const XIcon = configuredIcon('close');
