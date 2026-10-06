import {
  PathKind,
  SchemaPathRules,
  validate,
  type SchemaPath,
} from '@angular/forms/signals';

/**
 * Shared cross-field rule: `end` must be strictly after `start`.
 * Attaches a `{ kind }` error (default `'dateRange'`) to the end field.
 */
export function dateRange(
  start: SchemaPath<string, SchemaPathRules.Supported, PathKind>,
  end: SchemaPath<string, SchemaPathRules.Supported, PathKind>,
  kind = 'dateRange',
): void {
  validate(end, ({ value, valueOf }) => {
    const startValue = valueOf(start);
    const endValue = value();
    if (startValue && endValue && new Date(endValue) <= new Date(startValue)) {
      return { kind };
    }
    return undefined;
  });
}
