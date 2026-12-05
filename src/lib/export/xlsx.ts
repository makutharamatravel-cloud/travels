/** One-sheet .xlsx with a readable table: header, borders, widths, filter, freeze. */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

const STYLE = {
  normal: 0,
  header: 1,
  text: 2,
  textAlt: 3,
  number: 4,
  numberAlt: 5,
  date: 6,
  dateAlt: 7,
} as const;

export type SheetCell = string | number | Date | null;

export type SheetColumn = {
  header: string;
  type?: "text" | "number" | "datetime";
  wrap?: boolean;
  minWidth?: number;
  maxWidth?: number;
};

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function dosDateTime(date: Date): { time: number; date: number } {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, date: day };
}

function zipStore(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const encoder = new TextEncoder();
  const stamp = dosDateTime(new Date());
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = crc32(file.data);
    const local = new Uint8Array(30 + name.length);
    const localView = new DataView(local.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, stamp.time, true);
    localView.setUint16(12, stamp.date, true);
    localView.setUint32(14, crc, true);
    localView.setUint32(18, file.data.length, true);
    localView.setUint32(22, file.data.length, true);
    localView.setUint16(26, name.length, true);
    localView.setUint16(28, 0, true);
    local.set(name, 30);

    const central = new Uint8Array(46 + name.length);
    const centralView = new DataView(central.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, stamp.time, true);
    centralView.setUint16(14, stamp.date, true);
    centralView.setUint32(16, crc, true);
    centralView.setUint32(20, file.data.length, true);
    centralView.setUint32(24, file.data.length, true);
    centralView.setUint16(28, name.length, true);
    centralView.setUint16(30, 0, true);
    centralView.setUint16(32, 0, true);
    centralView.setUint16(34, 0, true);
    centralView.setUint16(36, 0, true);
    centralView.setUint32(38, 0, true);
    centralView.setUint32(42, offset, true);
    central.set(name, 46);

    locals.push(local, file.data);
    centrals.push(central);
    offset += local.length + file.data.length;
  }

  const centralBytes = concatBytes(centrals);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(4, 0, true);
  endView.setUint16(6, 0, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralBytes.length, true);
  endView.setUint32(16, offset, true);
  endView.setUint16(20, 0, true);

  return concatBytes([...locals, centralBytes, end]);
}

function xmlText(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function columnLetter(index: number): string {
  let n = index + 1;
  let letters = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

function textUnits(value: string): number {
  let width = 0;
  for (const ch of value) {
    const code = ch.codePointAt(0) ?? 0;
    width += code > 0x2e80 ? 2.1 : 1.05;
  }
  return width;
}

function columnWidth(column: SheetColumn, values: string[]): number {
  let max = textUnits(column.header);
  for (const value of values) {
    for (const line of value.split("\n")) max = Math.max(max, textUnits(line));
  }
  const min = column.minWidth ?? 12;
  const maxWidth = column.maxWidth ?? (column.wrap ? 36 : 32);
  return Math.round(Math.min(maxWidth, Math.max(min, max + 3)) * 10) / 10;
}

function cellPlain(value: SheetCell): string {
  if (value == null) return "";
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return "";
    return value.toISOString().slice(0, 16).replace("T", " ");
  }
  return String(value);
}

function excelSerial(date: Date): string {
  const serial = date.getTime() / 86400000 + 25569;
  return serial.toFixed(6);
}

function estimateLines(value: string, width: number): number {
  if (!value) return 1;
  const usable = Math.max(width - 2, 8);
  let lines = 0;
  for (const part of value.split("\n")) {
    lines += Math.max(1, Math.ceil(textUnits(part) / usable));
  }
  return Math.max(lines, 1);
}

function stylesXml(): string {
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd hh:mm"/></numFmts>` +
    `<fonts count="2">` +
    `<font><sz val="11"/><color rgb="FF2C2824"/><name val="Calibri"/><family val="2"/></font>` +
    `<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>` +
    `</fonts>` +
    `<fills count="4">` +
    `<fill><patternFill patternType="none"/></fill>` +
    `<fill><patternFill patternType="gray125"/></fill>` +
    `<fill><patternFill patternType="solid"><fgColor rgb="FF2C2824"/><bgColor indexed="64"/></patternFill></fill>` +
    `<fill><patternFill patternType="solid"><fgColor rgb="FFF5F0E8"/><bgColor indexed="64"/></patternFill></fill>` +
    `</fills>` +
    `<borders count="2">` +
    `<border><left/><right/><top/><bottom/><diagonal/></border>` +
    `<border>` +
    `<left style="thin"><color rgb="FFD4CDC3"/></left>` +
    `<right style="thin"><color rgb="FFD4CDC3"/></right>` +
    `<top style="thin"><color rgb="FFD4CDC3"/></top>` +
    `<bottom style="thin"><color rgb="FFD4CDC3"/></bottom>` +
    `<diagonal/>` +
    `</border>` +
    `</borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    `<cellXfs count="8">` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
    `<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="4" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>` +
    `<xf numFmtId="4" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>` +
    `<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>` +
    `<xf numFmtId="164" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>` +
    `</cellXfs>` +
    `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
    `</styleSheet>`
  );
}

function styleIndex(column: SheetColumn, value: SheetCell, alt: boolean): number {
  if (column.type === "number" && typeof value === "number" && Number.isFinite(value)) {
    return alt ? STYLE.numberAlt : STYLE.number;
  }
  if (column.type === "datetime" && value instanceof Date && !Number.isNaN(value.getTime())) {
    return alt ? STYLE.dateAlt : STYLE.date;
  }
  return alt ? STYLE.textAlt : STYLE.text;
}

function cellXml(ref: string, style: number, column: SheetColumn, value: SheetCell): string {
  if (column.type === "number" && typeof value === "number" && Number.isFinite(value)) {
    return `<c r="${ref}" s="${style}"><v>${value}</v></c>`;
  }
  if (column.type === "datetime" && value instanceof Date && !Number.isNaN(value.getTime())) {
    return `<c r="${ref}" s="${style}"><v>${excelSerial(value)}</v></c>`;
  }
  if (value == null || value === "") return `<c r="${ref}" s="${style}"/>`;
  const text = xmlText(String(value));
  const space = text !== text.trim() || /[\n\r]/.test(text) ? ` xml:space="preserve"` : "";
  return `<c r="${ref}" t="inlineStr" s="${style}"><is><t${space}>${text}</t></is></c>`;
}

function worksheetXml(
  sheetTitle: string,
  columns: SheetColumn[],
  rows: SheetCell[][],
): { xml: string; printTitles: string } {
  const colCount = Math.max(columns.length, 1);
  const lastRow = rows.length + 1;
  const lastCol = columnLetter(colCount - 1);
  const dimension = `A1:${lastCol}${lastRow}`;
  const widths = columns.map((column, index) =>
    columnWidth(
      column,
      rows.map((row) => cellPlain(row[index] ?? null)),
    ),
  );

  const header = columns
    .map((column, index) => {
      const ref = `${columnLetter(index)}1`;
      const text = xmlText(column.header);
      return `<c r="${ref}" t="inlineStr" s="${STYLE.header}"><is><t>${text}</t></is></c>`;
    })
    .join("");

  const body = rows
    .map((row, rowIndex) => {
      const alt = rowIndex % 2 === 1;
      const excelRow = rowIndex + 2;
      const cells = columns
        .map((column, index) => {
          const value = row[index] ?? null;
          const style = styleIndex(column, value, alt);
          return cellXml(`${columnLetter(index)}${excelRow}`, style, column, value);
        })
        .join("");
      const lines = Math.max(
        ...columns.map((column, index) =>
          column.wrap || String(row[index] ?? "").includes("\n")
            ? estimateLines(cellPlain(row[index] ?? null), widths[index] ?? 16)
            : 1,
        ),
      );
      const height = lines <= 1 ? 20 : Math.min(16 * lines + 6, 78);
      return `<row r="${excelRow}" ht="${height}" customHeight="1">${cells}</row>`;
    })
    .join("");

  const cols = widths
    .map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`)
    .join("");

  const textColumns = columns
    .map((column, index) => ({ column, index }))
    .filter(({ column }) => column.type !== "number" && column.type !== "datetime");
  const ignored =
    rows.length > 0 && textColumns.length > 0
      ? `<ignoredErrors><ignoredError sqref="${textColumns
          .map(({ index }) => {
            const letter = columnLetter(index);
            return `${letter}2:${letter}${lastRow}`;
          })
          .join(" ")}" numberStoredAsText="1"/></ignoredErrors>`
      : "";

  const quotedSheet = sheetTitle.replace(/'/g, "''");

  return {
    xml:
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      `<sheetPr><tabColor rgb="FF9A7B4F"/><pageSetUpPr fitToPage="1"/></sheetPr>` +
      `<dimension ref="${dimension}"/>` +
      `<sheetViews><sheetView showGridLines="0" tabSelected="1" workbookViewId="0">` +
      `<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>` +
      `<selection pane="bottomLeft" activeCell="A2" sqref="A2"/>` +
      `</sheetView></sheetViews>` +
      `<sheetFormatPr defaultRowHeight="20"/>` +
      `<cols>${cols}</cols>` +
      `<sheetData><row r="1" ht="24" customHeight="1">${header}</row>${body}</sheetData>` +
      `<autoFilter ref="${dimension}"/>` +
      `<pageMargins left="0.4" right="0.4" top="0.6" bottom="0.5" header="0.25" footer="0.25"/>` +
      `<pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="0"/>` +
      `<headerFooter>` +
      `<oddHeader>&amp;L${xmlText(sheetTitle)}&amp;R&amp;D</oddHeader>` +
      `<oddFooter>&amp;CPage &amp;P of &amp;N</oddFooter>` +
      `</headerFooter>` +
      ignored +
      `</worksheet>`,
    printTitles: `'${quotedSheet}'!$1:$1`,
  };
}

function safeSheetName(name: string): string {
  const cleaned = name.replace(/[:\\/?*[\]]/g, " ").trim() || "Sheet1";
  return cleaned.slice(0, 31);
}

export function buildXlsx(sheetName: string, columns: SheetColumn[], rows: SheetCell[][]): Uint8Array {
  const encoder = new TextEncoder();
  const name = safeSheetName(sheetName);
  const sheet = worksheetXml(name, columns, rows);
  const files = [
    {
      name: "[Content_Types].xml",
      data: encoder.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
          `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
          `<Default Extension="xml" ContentType="application/xml"/>` +
          `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
          `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
          `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
          `</Types>`,
      ),
    },
    {
      name: "_rels/.rels",
      data: encoder.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
          `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
          `</Relationships>`,
      ),
    },
    {
      name: "xl/workbook.xml",
      data: encoder.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
          `<sheets><sheet name="${xmlText(name)}" sheetId="1" r:id="rId1"/></sheets>` +
          `<definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">${xmlText(sheet.printTitles)}</definedName></definedNames>` +
          `</workbook>`,
      ),
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      data: encoder.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
          `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
          `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
          `</Relationships>`,
      ),
    },
    { name: "xl/styles.xml", data: encoder.encode(stylesXml()) },
    { name: "xl/worksheets/sheet1.xml", data: encoder.encode(sheet.xml) },
  ];
  return zipStore(files);
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

export function xlsxBlob(sheetName: string, columns: SheetColumn[], rows: SheetCell[][]): Blob {
  const bytes = buildXlsx(sheetName, columns, rows);
  return new Blob([toArrayBuffer(bytes)], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
