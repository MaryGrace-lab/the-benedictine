// lib/spreadsheets.ts
// Client-side CSV & Excel (.xlsx) parsing and template generation helpers
// All parser/writer libraries are dynamically imported on demand.

export type ParsedSheetRow = Record<string, string>;

function formatExcelCell(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (val instanceof Date) {
    return val.toISOString().split("T")[0];
  }
  return String(val).trim();
}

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

    const fatalErrors = (parsed.errors || []).filter(
      (e) => e.type === "Quotes" || e.code === "TooFewFields"
    );
    if (fatalErrors.length > 0 && parsed.data.length === 0) {
      throw new Error(
        `CSV formatting error: ${fatalErrors[0].message || "Unable to parse file."}`
      );
    }

    const headers = (parsed.meta.fields || []).map((f) => f.trim());
    const rows: ParsedSheetRow[] = parsed.data.map((raw) => {
      const normalized: ParsedSheetRow = {};
      for (const [k, v] of Object.entries(raw)) {
        if (k === "__parsed_extra") continue;
        const cleanKey = k.trim();
        const strVal = v === null || v === undefined ? "" : String(v).trim();
        // Avoid overwriting a non-empty value with an empty duplicate header
        if (!normalized[cleanKey] || strVal !== "") {
          normalized[cleanKey] = strVal;
        }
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
        const strVal = formatExcelCell(cells[colIdx]);
        if (!record[header] || strVal !== "") {
          record[header] = strVal;
        }
      });
      rows.push(record);
    }

    return { headers, rows };
  }

  throw new Error("Unsupported file format. Please upload a .csv or .xlsx file.");
}

/**
 * Escapes a CSV cell and neutralizes spreadsheet formula injection (=, +, -, @, tab, CR).
 */
function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Downloads an array of rows as a UTF-8 CSV file (with BOM for Windows Excel) */
export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
) {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ];
  const csv = `\uFEFF${lines.join("\r\n")}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
        let strVal = cell === null || cell === undefined ? "" : String(cell);
        if (/^[=+\-@\t\r]/.test(strVal)) {
          strVal = `'${strVal}`;
        }
        return {
          type: String,
          value: strVal,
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
    const normKey = key.toLowerCase().replace(/[\s_-]+/g, "");
    if (!normalizedMap.get(normKey) || val !== "") {
      normalizedMap.set(normKey, val);
    }
  }
  for (const alias of aliases) {
    const clean = alias.toLowerCase().replace(/[\s_-]+/g, "");
    const found = normalizedMap.get(clean);
    if (found !== undefined && found !== "") return found;
  }
  return "";
}
