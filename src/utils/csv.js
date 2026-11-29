export const MAX_CSV_BYTES = 10 * 1024 * 1024;
export const MAX_CSV_ROWS = 100_000;

export function parseCsv(text, delimiter = ',') {
  if (typeof text !== 'string' || !text.trim()) throw new Error('CSV dosyası boş.');
  if (![';', ',', '\t'].includes(delimiter)) throw new Error('Desteklenmeyen ayraç.');

  const source = text.replace(/^\uFEFF/, '');
  const records = [];
  let record = [];
  let cell = '';
  let quoted = false;
  let quoteClosed = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          quoted = false;
          quoteClosed = true;
        }
      } else {
        cell += char;
      }
      continue;
    }

    if (quoteClosed && char !== delimiter && char !== '\n' && char !== '\r') {
      throw new Error(`Satır ${records.length + 1}: kapatılmış tırnaktan sonra beklenmeyen karakter.`);
    }
    if (char === '"') {
      if (cell.length) throw new Error(`Satır ${records.length + 1}: tırnak alanın ortasında başladı.`);
      quoted = true;
      continue;
    }
    if (char === delimiter) {
      record.push(cell);
      cell = '';
      quoteClosed = false;
      continue;
    }
    if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') index += 1;
      record.push(cell);
      records.push(record);
      if (records.length > MAX_CSV_ROWS + 1) throw new Error(`Dosya ${MAX_CSV_ROWS.toLocaleString('tr-TR')} satır sınırını aşıyor.`);
      record = [];
      cell = '';
      quoteClosed = false;
      continue;
    }
    cell += char;
  }

  if (quoted) throw new Error('CSV dosyasının sonunda kapanmamış tırnak var.');
  if (cell.length || record.length || quoteClosed) {
    record.push(cell);
    records.push(record);
  }
  if (records.length > MAX_CSV_ROWS + 1) throw new Error(`Dosya ${MAX_CSV_ROWS.toLocaleString('tr-TR')} satır sınırını aşıyor.`);

  const nonEmpty = records.filter((row) => row.some((value) => value.trim() !== ''));
  if (nonEmpty.length < 2) throw new Error('Başlık satırından sonra incelenecek veri satırı yok.');
  const [headers, ...rows] = nonEmpty;
  return { headers, rows, blankRows: records.length - nonEmpty.length };
}
