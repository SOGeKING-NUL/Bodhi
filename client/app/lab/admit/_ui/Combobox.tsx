import { Field, type FieldProps } from "./Field";

/** A ruled line with suggestions. The list is the browser's own datalist. */
export function Combobox(props: FieldProps & { options: readonly string[] }) {
  return <Field autoComplete="off" {...props} />;
}
