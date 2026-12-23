# @kasimpasaoglu/react-inputs

Form inputs for React 19: `TextInput`, `NumberInput`, `Select`, `MultiSelect`, `SearchableSelect`, `Checkbox`,
`DateRangePicker`, `RangeSliderInput`. Used by
[`@kasimpasaoglu/react-autotable`](https://www.npmjs.com/package/@kasimpasaoglu/react-autotable). Work in progress, not
published yet.

```tsx
import { DateRangePicker, type DateRangeValue } from '@kasimpasaoglu/react-inputs';

const [range, setRange] = useState<DateRangeValue>({ startDate: null, endDate: null });

<DateRangePicker label="Created" value={range} onChange={setRange} />;
```

## Passwords

`<TextInput type="password" />` has a show / hide button (`revealable={false}` removes it) and warns while Caps Lock is on.

## With a form library

The inputs do not know about forms; pass the parts of the field. With TanStack Form:

```tsx
<TextInput
   label="Password"
   type="password"
   name={field.name}
   value={field.state.value}
   onChange={(event) => field.handleChange(event.target.value)}
   onBlur={field.handleBlur}
   errors={field.state.meta.errors}
/>
```

## Styles

- Without Tailwind: `import '@kasimpasaoglu/react-inputs/styles.css'`
- With Tailwind CSS 4: `@import '@kasimpasaoglu/react-inputs/tailwind.css'` after `tailwindcss`, plus
  `@import '@kasimpasaoglu/react-inputs/theme.css'` if the app does not have the shadcn/ui colour variables

## Language and icons

Texts are English by default; Turkish is included:

```tsx
import { InputsProvider, tr } from '@kasimpasaoglu/react-inputs';

<InputsProvider locale={tr} icons={{ calendar: MyCalendarIcon }}>
   <App />
</InputsProvider>;
```

Override single values with `{ ...en, dateFormat: 'DD/MM/YYYY', datePlaceholder: 'DD/MM/YYYY' }`.

`@kasimpasaoglu/react-inputs/internal` is for `react-autotable` only and can change in any release.

## License

MIT
