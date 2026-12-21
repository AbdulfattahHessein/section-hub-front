export interface Cell {
  row: number;
  col: number;
}

/**
 * Where a key press moves in the grade grid, or null when the key is not a move
 * or would leave the grid.
 *
 * The grid is RTL: the first column sits on the right, so ArrowLeft moves to the
 * next column and ArrowRight back. Enter behaves like ArrowDown - the TA types a
 * score, presses Enter and lands on the next student.
 */
export function nextCell(key: string, cell: Cell, rows: number, cols: number): Cell | null {
  let target: Cell;

  switch (key) {
    case 'Enter':
    case 'ArrowDown':
      target = { row: cell.row + 1, col: cell.col };
      break;
    case 'ArrowUp':
      target = { row: cell.row - 1, col: cell.col };
      break;
    case 'ArrowLeft':
      target = { row: cell.row, col: cell.col + 1 };
      break;
    case 'ArrowRight':
      target = { row: cell.row, col: cell.col - 1 };
      break;
    default:
      return null;
  }

  if (target.row < 0 || target.col < 0 || target.row >= rows || target.col >= cols) return null;
  return target;
}

/** The next row for Enter in a one-column list, or null at the end. */
export function nextRow(row: number, rows: number): number | null {
  return row + 1 < rows ? row + 1 : null;
}
