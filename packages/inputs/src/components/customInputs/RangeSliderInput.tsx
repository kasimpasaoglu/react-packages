import { useInputsConfig } from '../../lib/config';
import { Slider } from '../ui/slider';
import { NumberInput } from './NumberInput';

/** Lower and upper end of the range (integers). */
export type RangeSliderValue = [number, number];

type RangeSliderInputProps = {
   /** Screen reader name of the group; the boxes are labelled with the locale's `minimum` / `maximum`. */
   label: string;
   min: number;
   max: number;
   value: RangeSliderValue;
   onChange: (value: RangeSliderValue) => void;
};

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/**
 * Integer range picker: two number boxes (min / max) above a two-thumb slider (shadcn `Slider`, Base UI). The ends cannot
 * cross. Dragging a thumb writes the value; a typed value is applied on leaving the box or on Enter (`NumberInput`) and
 * clamped to `min`–`max` and to the other end. Clearing a box resets that end to its bound.
 */
export const RangeSliderInput = ({ label, min, max, value, onChange }: RangeSliderInputProps) => {
   const { locale } = useInputsConfig();
   const [low, high] = value;

   return (
      <div role="group" aria-label={label} className="flex flex-col gap-3">
         <div className="flex items-center gap-1.5">
            <NumberInput
               label={locale.inputs.minimum}
               size="sm"
               className="min-w-0 flex-1"
               maxFractionDigits={0}
               min={min}
               max={max}
               value={low}
               onChange={(next) => onChange([clamp(Math.round(next ?? min), min, high), high])}
            />
            <span aria-hidden="true" className="text-muted-foreground">
               –
            </span>
            <NumberInput
               label={locale.inputs.maximum}
               size="sm"
               className="min-w-0 flex-1"
               maxFractionDigits={0}
               min={min}
               max={max}
               value={high}
               onChange={(next) => onChange([low, clamp(Math.round(next ?? max), low, max)])}
            />
         </div>
         <Slider
            min={min}
            max={max}
            value={value}
            thumbCollisionBehavior="none"
            onValueChange={(next) => {
               if (Array.isArray(next)) onChange([next[0], next[1]]);
            }}
         />
      </div>
   );
};
