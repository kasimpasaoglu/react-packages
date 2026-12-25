import { Slider } from '@base-ui/react/slider';
import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useInputsConfig } from '../../lib/config';
import { formatColor, parseColor, type ColorFormat, type Hsv } from '../../lib/utils/color';
import { cn } from '../../lib/utils';

type ColorPaletteProps = {
   value: string;
   onChange: (value: string) => void;
   format: ColorFormat;
};

/** Where the palette starts without a valid value: a full colour, so that moving the hue alone already changes it. */
const START_COLOR: Hsv = { h: 0, s: 100, v: 100 };

const thumbClassName = 'size-4 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.35)] ring-ring/50';

const clampPercent = (value: number) => Math.min(100, Math.max(0, value));

/**
 * Palette of `ColorInput`: a shade area (saturation left to right, brightness bottom to top) above a hue slider. The arrow
 * keys move the shade by 1, with Shift by 10.
 */
export const ColorPalette = ({ value, onChange, format }: ColorPaletteProps) => {
   const { locale } = useInputsConfig();
   // The picked colour is kept next to `value`: the text is rounded, and grey, white and black have no hue in it, so
   // reading the colour back from the text would make the thumbs jump. A value written by anyone else wins.
   const [picked, setPicked] = useState<Hsv | null>(null);
   const isOwnValue = picked !== null && formatColor(picked, format) === value;
   const color = (isOwnValue ? picked : parseColor(value)) ?? START_COLOR;

   const pick = (next: Hsv) => {
      setPicked(next);
      const text = formatColor(next, format);
      if (text !== value) onChange(text);
   };

   const pickAtPointer = (event: PointerEvent<HTMLDivElement>) => {
      const area = event.currentTarget.getBoundingClientRect();
      pick({
         h: color.h,
         s: clampPercent(((event.clientX - area.left) / area.width) * 100),
         v: clampPercent(100 - ((event.clientY - area.top) / area.height) * 100),
      });
   };

   const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      const step = event.shiftKey ? 10 : 1;
      const moves: Record<string, [number, number]> = {
         ArrowLeft: [-step, 0],
         ArrowRight: [step, 0],
         ArrowDown: [0, -step],
         ArrowUp: [0, step],
      };
      const move = moves[event.key];
      if (!move) return;
      event.preventDefault();
      pick({ h: color.h, s: clampPercent(color.s + move[0]), v: clampPercent(color.v + move[1]) });
   };

   return (
      <div data-slot="color-palette" className="flex flex-col gap-3">
         <div
            role="slider"
            tabIndex={0}
            aria-label={locale.inputs.colorShade}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(color.s)}
            aria-valuetext={locale.inputs.colorShadeValue(Math.round(color.s), Math.round(color.v))}
            className="group/shade relative h-36 w-full cursor-crosshair touch-none rounded-md outline-none select-none"
            style={{
               backgroundColor: `hsl(${color.h} 100% 50%)`,
               backgroundImage: 'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)',
            }}
            onPointerDown={(event) => {
               if (event.button !== 0) return;
               event.currentTarget.setPointerCapture(event.pointerId);
               pickAtPointer(event);
            }}
            onPointerMove={(event) => {
               if (event.currentTarget.hasPointerCapture(event.pointerId)) pickAtPointer(event);
            }}
            onKeyDown={handleKeyDown}
         >
            <span
               className={cn(thumbClassName, 'pointer-events-none absolute -translate-x-1/2 translate-y-1/2 group-focus-visible/shade:ring-3')}
               style={{ left: `${color.s}%`, bottom: `${color.v}%`, backgroundColor: formatColor(color, 'hex') }}
            />
         </div>
         <Slider.Root
            min={0}
            max={359}
            value={Math.min(359, Math.round(color.h))}
            thumbAlignment="edge"
            onValueChange={(h) => pick({ ...color, h })}
         >
            <Slider.Control className="flex w-full cursor-pointer touch-none items-center py-0.5 select-none">
               <Slider.Track
                  className="h-3 w-full rounded-full"
                  style={{ backgroundImage: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)' }}
               >
                  <Slider.Thumb
                     aria-label={locale.inputs.colorHue}
                     className={cn(thumbClassName, 'has-[:focus-visible]:ring-3')}
                     style={{ backgroundColor: `hsl(${color.h} 100% 50%)` }}
                  />
               </Slider.Track>
            </Slider.Control>
         </Slider.Root>
      </div>
   );
};
