export type CsvCellValue = string | number | boolean | null | undefined;

const SAFE_SIGNED_NUMBER_OR_PHONE = /^(\+[0-9]+|-[0-9]+(\.[0-9]+)?)$/;
const DANGEROUS_FORMULA_PREFIX = /^[=@\t\r+-]/;

/**
 * Escapa una celda bajo RFC 4180 y previene inyección de fórmulas en Excel,
 * conservando intactos números con signo y teléfonos internacionales (+51...).
 */
export function escapeCsvCell(value: CsvCellValue): string {
  if (value === null || value === undefined) {
    return '';
  }

  let text = String(value);

  if (
    DANGEROUS_FORMULA_PREFIX.test(text) &&
    !SAFE_SIGNED_NUMBER_OR_PHONE.test(text)
  ) {
    text = `'${text}`;
  }

  const needsQuotes = /[",\r\n]/.test(text);
  const escaped = text.replaceAll('"', '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

/**
 * Construye una cadena CSV compatible con Microsoft Excel (incluye BOM UTF-8).
 */
export function buildCsvString(
  headers: readonly string[],
  rows: readonly (readonly CsvCellValue[])[],
): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
}

export function downloadCsvFile(
  filename: string,
  headers: readonly string[],
  rows: readonly (readonly CsvCellValue[])[],
): void {
  const csv = buildCsvString(headers, rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
