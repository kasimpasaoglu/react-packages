/**
 * Option of the selection inputs. `description` is secondary text (e.g. the API name of a role); only `Select` shows it,
 * under the label in the list; the other inputs ignore it.
 */
export type InputOption<T extends string = string> = { value: T; label: string; description?: string };
