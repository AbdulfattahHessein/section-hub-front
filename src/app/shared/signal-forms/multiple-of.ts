import {
  PathKind,
  SchemaPathRules,
  validate,
  type SchemaPath,
} from '@angular/forms/signals';

/**
 * Shared rule: the numeric value must be a multiple of `step`
 * (e.g. 0.5). Attaches a `{ kind: 'multipleOf', step }` error.
 */
export function multipleOf(
  path: SchemaPath<number, SchemaPathRules.Supported, PathKind>,
  step: number,
  kind = 'multipleOf',
): void {
  validate(path, ({ value }) => {
    const v = value();
    if (typeof v !== 'number' || Number.isNaN(v)) return undefined;
    if (Math.abs(v / step - Math.round(v / step)) > 1e-9) {
      return { kind, step };
    }
    return undefined;
  });
}
