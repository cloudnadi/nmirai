type Cell = string | number;

function escape(value: Cell) {
  let text = String(value);
  // Spreadsheets run cells that start with these as formulas, and visitors write this text.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** The leading BOM makes Excel read Japanese and Malayalam text correctly. */
export const toCsv = (rows: Cell[][]) => `\uFEFF${rows.map((r) => r.map(escape).join(',')).join('\r\n')}\r\n`;
