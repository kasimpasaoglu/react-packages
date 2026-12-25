/** Text format of a colour value. */
export type ColorFormat = 'hex' | 'rgb' | 'hsl';

/** Hue 0–360, saturation and brightness 0–100. Not rounded, so converting back gives the same colour. */
export type Hsv = { h: number; s: number; v: number };

const HEX = /^#?([\da-f]{3}|[\da-f]{6})$/i;
const RGB = /^rgb\(\s*(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})\s*\)$/i;
const HSL = /^hsl\(\s*(\d+(?:\.\d+)?)(?:deg)?(?:\s*,\s*|\s+)(\d+(?:\.\d+)?)%(?:\s*,\s*|\s+)(\d+(?:\.\d+)?)%\s*\)$/i;

const rgbToHsv = (r: number, g: number, b: number): Hsv => {
   const max = Math.max(r, g, b);
   const delta = max - Math.min(r, g, b);
   let h = 0;
   if (delta > 0) {
      if (max === r) h = (g - b) / delta;
      else if (max === g) h = (b - r) / delta + 2;
      else h = (r - g) / delta + 4;
   }
   return { h: (h * 60 + 360) % 360, s: max === 0 ? 0 : (delta / max) * 100, v: (max / 255) * 100 };
};

const hsvToRgb = ({ h, s, v }: Hsv) => {
   const channel = (offset: number) => {
      const k = (offset + h / 60) % 6;
      return Math.round((v / 100) * (1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1))) * 255);
   };
   return [channel(5), channel(3), channel(1)];
};

const hslToHsv = (h: number, s: number, l: number): Hsv => {
   const v = l + (s * Math.min(l, 100 - l)) / 100;
   return { h: h % 360, s: v === 0 ? 0 : 200 * (1 - l / v), v };
};

const hsvToHsl = ({ h, s, v }: Hsv) => {
   const l = v * (1 - s / 200);
   const range = Math.min(l, 100 - l);
   return [Math.round(h) % 360, Math.round(range === 0 ? 0 : ((v - l) / range) * 100), Math.round(l)];
};

/** Reads a colour in any of the formats (`#` is optional, `#38f` is `#3388ff`); `null` if the text is not one. */
export const parseColor = (text: string): Hsv | null => {
   const value = text.trim();

   const hex = HEX.exec(value)?.[1];
   if (hex) {
      const digits = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;
      const rgb = parseInt(digits, 16);
      return rgbToHsv(rgb >> 16, (rgb >> 8) & 255, rgb & 255);
   }

   const rgb = RGB.exec(value)?.slice(1).map(Number);
   if (rgb) return rgb.some((channel) => channel > 255) ? null : rgbToHsv(rgb[0]!, rgb[1]!, rgb[2]!);

   const hsl = HSL.exec(value)?.slice(1).map(Number);
   if (hsl) return hsl[0]! > 360 || hsl[1]! > 100 || hsl[2]! > 100 ? null : hslToHsv(hsl[0]!, hsl[1]!, hsl[2]!);

   return null;
};

export const formatColor = (color: Hsv, format: ColorFormat): string => {
   if (format === 'hsl') {
      const [h, s, l] = hsvToHsl(color);
      return `hsl(${h}, ${s}%, ${l}%)`;
   }
   const rgb = hsvToRgb(color);
   if (format === 'rgb') return `rgb(${rgb.join(', ')})`;
   return `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
};
