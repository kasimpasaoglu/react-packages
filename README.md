# react-packages

React 19 components, published as two npm packages. They work with or without Tailwind CSS, in English and Turkish, in light
and dark mode.

![Data grid with an active filter and selected rows](docs/grid.png)

| Package | What it is | Guide |
| ------- | ---------- | ----- |
| `@kasimpasaoglu/react-autotable` | Data grid: sorting, column filters, pagination, row selection, columns the user can move, resize and hide | [Read the guide](packages/autotable/README.md) |
| `@kasimpasaoglu/react-inputs` | Form inputs: text, password, number, selects, checkbox, date range, number range | [Read the guide](packages/inputs/README.md) |

The grid uses the inputs for its filters, and npm installs them along with it. If you only need the inputs, install only
`react-inputs`.

Not published on npm yet.

## Development

```sh
npm install
npm run dev        # demo page, uses the source of both packages
npm run typecheck
npm run build      # writes dist/ in both packages
```

- `packages/inputs`, `packages/autotable`: the packages. Only what `src/index.ts` exports is public.
- `demo`: a page that shows the grid in `client` and `cursor` mode.

To try the packages in another project before publishing, build and pack them, then install the `.tgz` files there:

```sh
npm run build
npm pack --workspaces
```

## License

MIT
