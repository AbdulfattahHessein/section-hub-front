import {
  PathKind,
  SchemaPathRules,
  validate,
  type SchemaPath,
} from '@angular/forms/signals';

/**
 * Shared rule: `end` time must be strictly after `start` time.
 * Times are zero-padded 24h `"HH:mm"` strings, so lexicographic
 * comparison is correct. Skipped unless both are present.
 * Attaches a `{ kind }` error (default `'timeRange'`) to the end field.
 */
export function timeRange(
  start: SchemaPath<string, SchemaPathRules.Supported, PathKind>,
  end: SchemaPath<string, SchemaPathRules.Supported, PathKind>,
  kind = 'timeRange',
): void {
  validate(end, ({ value, valueOf }) => {
    const startValue = valueOf(start);
    const endValue = value();
    if (startValue && endValue && endValue <= startValue) {
      return { kind };
    }
    return undefined;
  });
}
