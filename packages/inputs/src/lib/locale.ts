import { enUS, tr as trCalendar, type DayPickerLocale } from 'react-day-picker/locale';

/** How dates are shown and typed. `-` is not offered as a separator: it splits the two ends of a date range. */
export type DateFormat = 'DD.MM.YYYY' | 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY.MM.DD' | 'YYYY/MM/DD';

export type InputsMessages = {
   /** Placeholder of `Select` and `MultiSelect`. */
   select: string;
   /** Placeholder of `SearchableSelect`. */
   searchOrSelect: string;
   noResults: string;
   /** Labels of the two boxes of `RangeSliderInput`. */
   minimum: string;
   maximum: string;
   openCalendar: string;
   /** Screen reader name of the shortcut list in `DateRangePicker`. */
   quickRanges: string;
   today: string;
   thisWeek: string;
   thisMonth: string;
   showPassword: string;
   hidePassword: string;
   capsLockOn: string;
   openColorPalette: string;
   /** Screen reader names of the two controls of the `ColorInput` palette. */
   colorShade: string;
   colorHue: string;
   /** Screen reader text of the shade: saturation and brightness in percent. */
   colorShadeValue: (saturation: number, brightness: number) => string;
};

/** Texts and formats of the inputs. Start from `en` or `tr` and override what differs. */
export type InputsLocale = {
   /** BCP 47 code, used for number formatting. */
   code: string;
   dateFormat: DateFormat;
   /** Shown in an empty date box, in the user's language (e.g. `GG.AA.YYYY` in Turkish). */
   datePlaceholder: string;
   /** Month and day names and the first day of the week, from `react-day-picker/locale`. */
   calendar: DayPickerLocale;
   inputs: InputsMessages;
};

export const en: InputsLocale = {
   code: 'en-US',
   dateFormat: 'MM/DD/YYYY',
   datePlaceholder: 'MM/DD/YYYY',
   calendar: enUS,
   inputs: {
      select: 'Select',
      searchOrSelect: 'Search or select',
      noResults: 'No results found.',
      minimum: 'Min',
      maximum: 'Max',
      openCalendar: 'Open calendar',
      quickRanges: 'Quick ranges',
      today: 'Today',
      thisWeek: 'This week',
      thisMonth: 'This month',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      capsLockOn: 'Caps Lock is on.',
      openColorPalette: 'Open color palette',
      colorShade: 'Shade',
      colorHue: 'Hue',
      colorShadeValue: (saturation, brightness) => `Saturation ${saturation}%, brightness ${brightness}%`,
   },
};

export const tr: InputsLocale = {
   code: 'tr-TR',
   dateFormat: 'DD.MM.YYYY',
   datePlaceholder: 'GG.AA.YYYY',
   calendar: trCalendar,
   inputs: {
      select: 'Seçiniz',
      searchOrSelect: 'Ara veya seç',
      noResults: 'Sonuç bulunamadı.',
      minimum: 'En az',
      maximum: 'En çok',
      openCalendar: 'Takvimi aç',
      quickRanges: 'Hazır aralıklar',
      today: 'Bugün',
      thisWeek: 'Bu hafta',
      thisMonth: 'Bu ay',
      showPassword: 'Şifreyi göster',
      hidePassword: 'Şifreyi gizle',
      capsLockOn: 'Caps Lock açık.',
      openColorPalette: 'Renk paletini aç',
      colorShade: 'Renk tonu',
      colorHue: 'Ana renk',
      colorShadeValue: (saturation, brightness) => `Doygunluk %${saturation}, parlaklık %${brightness}`,
   },
};
