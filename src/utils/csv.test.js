import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from './csv.js';

test('CSV commas inside quoted values and doubled quotes are parsed', () => {
  const result = parseCsv('name,note\nAda,"Merhaba, ""Dünya"""\n');
  assert.deepEqual(result.headers, ['name', 'note']);
  assert.deepEqual(result.rows, [['Ada', 'Merhaba, "Dünya"']]);
});

test('quoted multiline fields and CRLF records are preserved', () => {
  const result = parseCsv('id,text\r\n1,"ilk satır\r\nikinci satır"\r\n2,son\r\n');
  assert.deepEqual(result.rows, [['1', 'ilk satır\r\nikinci satır'], ['2', 'son']]);
});

test('custom delimiter, BOM and blank rows work', () => {
  const result = parseCsv('\uFEFFşehir;değer\nHopa;42\n\n', ';');
  assert.deepEqual(result.headers, ['şehir', 'değer']);
  assert.deepEqual(result.rows, [['Hopa', '42']]);
  assert.equal(result.blankRows, 1);
});

test('malformed quote placement is rejected', () => {
  assert.throws(() => parseCsv('a,b\n1,not"valid'), /tırnak alanın ortasında başladı/);
  assert.throws(() => parseCsv('a,b\n1,"kapanmadı'), /kapanmamış tırnak/);
  assert.throws(() => parseCsv('a,b\n1,"ok"sonra'), /beklenmeyen karakter/);
});

test('missing records and unsupported separators are rejected', () => {
  assert.throws(() => parseCsv(''), /boş/);
  assert.throws(() => parseCsv('a,b\n'), /veri satırı yok/);
  assert.throws(() => parseCsv('a,b\n1,2', '|'), /Desteklenmeyen ayraç/);
});
