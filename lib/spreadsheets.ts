// lib/spreadsheets.ts
// Client-side CSV & Excel (.xlsx) parsing and template generation helpers
// All parser/writer libraries are dynamically imported on demand.

export type ParsedSheetRow = Record<string, string>;

/**
 * Parses an uploaded .csv or .xlsx file into normalized key-value string records.
 */
export async function parseSpreadsheetFile(
  file: File
): Promise<{ headers: string[]; rows: ParsedSheetRow[] }> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith(".csv") || file.type === "text/csv") {
    const [text, PapaModule] = await Promise.all([
      file.text(),
      import("papaparse"),
    ]);
    const Papa = PapaModule.default;
    const parsed = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.trim(),
    });

    const headers = (parsed.meta.fields || []).map((f) => f.trim());
    const rows: ParsedSheetRow[] = parsed.data.map((raw) => {
      const normalized: ParsedSheetRow = {};
      for (const [k, v] of Object.entries(raw)) {
        normalized[k.trim()] = v === null || v === undefined ? "" : String(v).trim();
      }
      return normalized;
    });

    return { headers, rows };
  }

  if (lower.endsWith(".xlsx")) {
    const { readSheet } = await import("read-excel-file/browser");
    const rawRows = await readSheet(file);
    if (rawRows.length === 0) {
      return { headers: [], rows: [] };
    }

    const headers = rawRows[0].map((cell) =>
      cell === null || cell === undefined ? "" : String(cell).trim()
    );
    const rows: ParsedSheetRow[] = [];

    for (let i = 1; i < rawRows.length; i++) {
      const cells = rawRows[i];
      const hasAnyValue = cells.some(
        (c) => c !== null && c !== undefined && String(c).trim() !== ""
      );
      if (!hasAnyValue) continue;

      const record: ParsedSheetRow = {};
      headers.forEach((header, colIdx) => {
        if (!header) return;
        const val = cells[colIdx];
        record[header] =
          val === null || val === undefined ? "" : String(val).trim();
      });
      rows.push(record);
    }

    return { headers, rows };
  }

  throw new Error("Unsupported file format. Please upload a .csv or .xlsx file.");
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Downloads an array of rows as a UTF-8 CSV file */
export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
) {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ];
  const csv = lines.join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Downloads an array of rows as an Excel (.xlsx) workbook */
export async function downloadXlsxFile(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
) {
  const writeXlsxFile = (await import("write-excel-file/browser")).default;
  const sheetData = [
    headers.map((h) => ({ value: h, fontWeight: "bold" as const })),
    ...rows.map((r) =>
      r.map((cell) => {
        if (typeof cell === "number" && !Number.isNaN(cell)) {
          return { type: Number, value: cell };
        }
        return {
          type: String,
          value: cell === null || cell === undefined ? "" : String(cell),
        };
      })
    ),
  ];

  await writeXlsxFile(sheetData).toFile(
    filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`
  );
}

/** Case-insensitive column lookup helper */
export function getCellByAliases(
  row: ParsedSheetRow,
  aliases: string[]
): string {
  const normalizedMap = new Map<string, string>();
  for (const [key, val] of Object.entries(row)) {
    normalizedMap.set(key.toLowerCase().replace(/[\s_-]+/g, ""), val);
  }
  for (const alias of aliases) {
    const clean = alias.toLowerCase().replace(/[\s_-]+/g, "");
    const found = normalizedMap.get(clean);
    if (found !== undefined && found !== "") return found;
  }
  return "";
}
