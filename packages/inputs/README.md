# @kasimpasaoglu/react-inputs

Form inputs for React 19 with a floating label, description and error text: text, password, number, select, multi-select,
searchable select, checkbox, colour, date range and number range. They work with any form library, with or without Tailwind CSS.

- [Setup](#setup)
- [First input](#first-input)
- [Props every input has](#props-every-input-has)
- [The inputs](#the-inputs)
- [With a form library](#with-a-form-library)
- [Language](#language)
- [Icons](#icons)
- [Colours and dark mode](#colours-and-dark-mode)

## Setup

```sh
npm install @kasimpasaoglu/react-inputs
```

Then add the styles once, in one of two ways.

**The app does not use Tailwind.** Import the finished CSS in the entry file (`main.tsx`):

```ts
import '@kasimpasaoglu/react-inputs/styles.css';
```

**The app uses Tailwind CSS 4.** Import this in the app's main CSS file instead, so that Tailwind generates the classes:

```css
@import 'tailwindcss';
@import '@kasimpasaoglu/react-inputs/tailwind.css';
/* Only if the app does not have the shadcn/ui colour variables: */
@import '@kasimpasaoglu/react-inputs/theme.css';
```

## First input

Every input is controlled: you keep the value, the input reports changes.

```tsx
import { useState } from 'react';
import { TextInput } from '@kasimpasaoglu/react-inputs';

export const NameField = () => {
   const [name, setName] = useState('');
   return <TextInput label="Name" value={name} onChange={(event) => setName(event.target.value)} />;
};
```

`TextInput` passes the change event, like a plain `<input>`. All other inputs pass the new value itself.

## Props every input has

| Prop           | Type                       | Notes                                                                      |
| -------------- | -------------------------- | -------------------------------------------------------------------------- |
| `label`        | `string`                   | Required, except on `Checkbox`                                             |
| `errors`       | `{ message: string }[]`    | Red text below the box; the field looks invalid. `undefined` items are fine |
| `description`  | `ReactNode`                | Help text below the box                                                    |
| `size`         | `'sm' \| 'md' \| 'lg'`     | Box height: 36, 44 (default) or 50 px                                      |
| `disabled`     | `boolean`                  |                                                                            |
| `onBlur`       | `() => void`               | Called when the user leaves the field, after the value is written          |
| `name`, `id`   | `string`                   | `id` is generated when omitted                                             |
| `className`    | `string`                   | Goes to the outer element                                                  |
| `boxClassName` | `string`                   | Goes to the box, e.g. for a background                                     |

`Checkbox` has no `size` and `boxClassName`. `RangeSliderInput` has only the props listed in its section.

## The inputs

### TextInput

Takes every prop of `<input>` (`type`, `autoComplete`, `maxLength`…) and these:

| Prop          | Type        | Notes                                                             |
| ------------- | ----------- | ----------------------------------------------------------------- |
| `prefix`      | `ReactNode` | Fixed text on the left, e.g. `+90`. Do not combine with `startIcon` |
| `suffix`      | `ReactNode` | Fixed text on the right, e.g. `@example.com`                      |
| `startIcon`   | `ReactNode` | Icon on the left                                                  |
| `endAction`   | `ReactNode` | Button on the right, e.g. copy                                    |
| `labelAction` | `ReactNode` | Link below the box on the right, e.g. "Forgot password?"          |
| `revealable`  | `boolean`   | Show / hide button of a password box, default `true`              |
| `inputClassName`, `suffixClassName` | `string` | Extra classes for the `<input>` and the suffix |

`type="password"` adds a show / hide button and warns while Caps Lock is on:

```tsx
<TextInput
   label="Password"
   type="password"
   autoComplete="current-password"
   value={password}
   onChange={(event) => setPassword(event.target.value)}
/>
```

### NumberInput

```tsx
const [price, setPrice] = useState<number | null>(null);

<NumberInput label="Price" min={0} maxFractionDigits={2} value={price} onChange={setPrice} />;
```

The value is a `number`, or `null` when the box is empty. `onChange` runs when the user leaves the box, not on every key.
Separators follow the language.

| Prop                | Type     | Notes                                      |
| ------------------- | -------- | ------------------------------------------ |
| `min`, `max`        | `number` | A value outside is moved to the bound      |
| `minFractionDigits` | `number` | Decimals always shown, default 0           |
| `maxFractionDigits` | `number` | Extra decimals are rounded, default 4      |
| `placeholder`       | `string` | Shown on focus                             |

### Select, SearchableSelect and MultiSelect

All three take `options`, a list of `{ value, label }` with string values:

```tsx
import { useState } from 'react';
import { MultiSelect, SearchableSelect, Select, type InputOption } from '@kasimpasaoglu/react-inputs';

const cities: InputOption[] = [
   { value: 'ber', label: 'Berlin' },
   { value: 'ist', label: 'Istanbul' },
   { value: 'tyo', label: 'Tokyo' },
];

export const CityFields = () => {
   const [home, setHome] = useState<string | null>(null);
   const [work, setWork] = useState<string | null>(null);
   const [visited, setVisited] = useState<string[]>([]);

   return (
      <>
         <Select label="Home" options={cities} value={home} onChange={setHome} />
         <SearchableSelect label="Work" options={cities} value={work} onChange={setWork} />
         <MultiSelect label="Visited" options={cities} value={visited} onChange={setVisited} />
      </>
   );
};
```

| Input              | Value              | Search | User can clear it       |
| ------------------ | ------------------ | ------ | ----------------------- |
| `Select`           | `string` or `null` | no     | no                      |
| `SearchableSelect` | `string` or `null` | yes    | yes, `onChange(null)`   |
| `MultiSelect`      | `string[]`         | yes    | yes, one by one         |

Search ignores case and accents. `placeholder` replaces the default text. An option of `Select` may also have a
`description`, shown under its label in the list; `triggerClassName` and `itemClassName` style the box and the list items.

### Checkbox

```tsx
const [accepted, setAccepted] = useState(false);

<Checkbox label="I accept the terms" checked={accepted} onChange={setAccepted} />;
```

It uses `checked` instead of `value`. `label` can be any content; without one, give the box a name for screen readers with
`ariaLabel`. `indeterminate` draws a minus sign, for "some of the group are checked".

### ColorInput

```tsx
const [color, setColor] = useState('');

<ColorInput label="Colour" value={color} onChange={setColor} />;
```

The user types a colour or picks one from the palette behind the button on the right. The value is a string, `''` when the
box is empty.

| Prop          | Type                      | Notes                                                                 |
| ------------- | ------------------------- | --------------------------------------------------------------------- |
| `format`      | `'hex' \| 'rgb' \| 'hsl'` | `#3b82f6` (default), `rgb(59, 130, 246)` or `hsl(217, 91%, 60%)`      |
| `placeholder` | `string`                  | Shown on focus; an example in the chosen format when omitted          |

Any of the three formats can be typed, also `3b82f6` and `#38f`; the text is converted to `format` when the user leaves the
box. `onChange` runs on every key, so the value can be unfinished or invalid text: validate it on blur, as with
`TextInput`. Transparency and colour names (`red`) are not supported.

### DateRangePicker

```tsx
import { useState } from 'react';
import { DateRangePicker, type DateRangeValue } from '@kasimpasaoglu/react-inputs';

export const CreatedField = () => {
   const [range, setRange] = useState<DateRangeValue>({ startDate: null, endDate: null });
   return <DateRangePicker label="Created" value={range} onChange={setRange} />;
};
```

The user can pick from the calendar, use a shortcut (today, this week, this month) or type both dates. A single typed date
is a one-day range.

`startDate` and `endDate` are UTC ISO strings of the start and end of the day **in the user's time zone**. In Istanbul
(UTC+3), 24 to 25 September 2026 gives `2026-09-23T21:00:00.000Z` and `2026-09-25T20:59:59.999Z`. An API can compare them
directly with stored UTC times.

| Prop                 | Type     | Notes                                              |
| -------------------- | -------- | -------------------------------------------------- |
| `minDate`, `maxDate` | `Dayjs`  | First and last day that can be picked, e.g. `dayjs()` |
| `maxDays`            | `number` | Most days allowed between start and end            |

`minDate` and `maxDate` need [`dayjs`](https://day.js.org) in the app: `npm install dayjs`.

### RangeSliderInput

Two number boxes above a slider, for whole numbers:

```tsx
import { useState } from 'react';
import { RangeSliderInput, type RangeSliderValue } from '@kasimpasaoglu/react-inputs';

export const ScoreField = () => {
   const [score, setScore] = useState<RangeSliderValue>([0, 100]);
   return <RangeSliderInput label="Score" min={0} max={100} value={score} onChange={setScore} />;
};
```

`label`, `min`, `max`, `value` and `onChange` are its only props, all required. `label` is read by screen readers and not
shown.

## With a form library

The inputs do not depend on a form library; connect the value, the change, the blur and the errors. With
[TanStack Form](https://tanstack.com/form):

```tsx
<form.Field name="email">
   {(field) => (
      <TextInput
         label="E-mail"
         type="email"
         name={field.name}
         value={field.state.value}
         onChange={(event) => field.handleChange(event.target.value)}
         onBlur={field.handleBlur}
         errors={field.state.meta.errors}
      />
   )}
</form.Field>
```

The other inputs give the value itself, so `onChange={field.handleChange}` is enough.

`errors` expects objects with a `message`, which is what Zod and other Standard Schema validators produce. If your
validators return plain strings, convert them: `errors={messages.map((message) => ({ message }))}`.

## Language

Texts are English by default. Turkish is included; wrap the app once:

```tsx
import { InputsProvider, tr } from '@kasimpasaoglu/react-inputs';

<InputsProvider locale={tr}>
   <App />
</InputsProvider>;
```

The language also sets the date format, the number separators and the calendar. To change single values, start from an
existing language:

```tsx
import { en, type InputsLocale } from '@kasimpasaoglu/react-inputs';

const british: InputsLocale = { ...en, code: 'en-GB', dateFormat: 'DD/MM/YYYY', datePlaceholder: 'DD/MM/YYYY' };
```

For another language, translate `inputs` as well and take `calendar` from `react-day-picker/locale`
(`npm install react-day-picker`). TypeScript lists the texts through the `InputsLocale` type.

## Icons

Replace any icon with a component that accepts `className`:

```tsx
<InputsProvider icons={{ calendar: MyCalendarIcon }}>
   <App />
</InputsProvider>
```

Names: `calendar`, `capsLock`, `check`, `chevronDown`, `chevronLeft`, `chevronRight`, `chevronUp`, `close`,
`hidePassword`, `palette`, `showPassword`.

## Colours and dark mode

Colours are the [shadcn/ui variables](https://ui.shadcn.com/docs/theming). An app that already has them needs nothing more.
Otherwise set the ones you want to change:

```css
:root {
   --primary: rebeccapurple;
   --radius: 0.25rem;
}
```

Dark mode starts at an element with the class `dark`, usually `<html class="dark">`. In a Tailwind app it follows the app's
own `dark` variant.

## Related

[`@kasimpasaoglu/react-autotable`](https://www.npmjs.com/package/@kasimpasaoglu/react-autotable) is a data grid that uses
these inputs as column filters. `@kasimpasaoglu/react-inputs/internal` exists only for it and can change in any release.

## License

MIT
