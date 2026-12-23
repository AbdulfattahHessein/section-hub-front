import { describe, expect, it } from 'vitest';
import { csvCell } from './csv-export.service';

/**
 * A quoted cell is not a safe cell: Excel runs anything starting with = + - @.
 * These pin the defusing and the ordinary quoting.
 */
describe('csvCell', () => {
  it('quotes and escapes ordinary text', () => {
    expect(csvCell('مرحبا')).toBe('"مرحبا"');
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
  });

  it('renders null and undefined as empty cells', () => {
    expect(csvCell(null)).toBe('""');
    expect(csvCell(undefined)).toBe('""');
  });

  it('defuses formulas', () => {
    expect(csvCell('=HYPERLINK("http://evil")')).toBe('"\'=HYPERLINK(""http://evil"")"');
    expect(csvCell('+1')).toBe('"\'+1"');
    expect(csvCell('-1')).toBe('"\'-1"');
    expect(csvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
  });

  it('leaves a number that merely contains a minus alone', () => {
    expect(csvCell('8.5')).toBe('"8.5"');
    expect(csvCell('S1-S2')).toBe('"S1-S2"');
  });
});
