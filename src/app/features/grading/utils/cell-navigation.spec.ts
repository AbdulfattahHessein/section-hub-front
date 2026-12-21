import { describe, expect, it } from 'vitest';
import { nextCell, nextRow } from './cell-navigation';

/**
 * The grid only moves by one cell, and the RTL direction is the part that is
 * easy to get backwards: the first column is on the right.
 */
describe('nextCell', () => {
  const size = { rows: 3, cols: 2 };

  it('moves down on Enter and ArrowDown', () => {
    expect(nextCell('Enter', { row: 0, col: 1 }, size.rows, size.cols)).toEqual({
      row: 1,
      col: 1,
    });
    expect(nextCell('ArrowDown', { row: 1, col: 0 }, size.rows, size.cols)).toEqual({
      row: 2,
      col: 0,
    });
  });

  it('moves up on ArrowUp', () => {
    expect(nextCell('ArrowUp', { row: 2, col: 0 }, size.rows, size.cols)).toEqual({
      row: 1,
      col: 0,
    });
  });

  it('moves to the next column on ArrowLeft (RTL)', () => {
    expect(nextCell('ArrowLeft', { row: 1, col: 0 }, size.rows, size.cols)).toEqual({
      row: 1,
      col: 1,
    });
    expect(nextCell('ArrowRight', { row: 1, col: 1 }, size.rows, size.cols)).toEqual({
      row: 1,
      col: 0,
    });
  });

  it('stays put at the edges', () => {
    expect(nextCell('ArrowUp', { row: 0, col: 0 }, size.rows, size.cols)).toBeNull();
    expect(nextCell('Enter', { row: 2, col: 0 }, size.rows, size.cols)).toBeNull();
    expect(nextCell('ArrowLeft', { row: 0, col: 1 }, size.rows, size.cols)).toBeNull();
    expect(nextCell('ArrowRight', { row: 0, col: 0 }, size.rows, size.cols)).toBeNull();
  });

  it('ignores keys that are not moves', () => {
    expect(nextCell('Tab', { row: 0, col: 0 }, size.rows, size.cols)).toBeNull();
    expect(nextCell('a', { row: 0, col: 0 }, size.rows, size.cols)).toBeNull();
  });
});

describe('nextRow', () => {
  it('walks to the last row and stops', () => {
    expect(nextRow(0, 2)).toBe(1);
    expect(nextRow(1, 2)).toBeNull();
    expect(nextRow(0, 0)).toBeNull();
  });
});
