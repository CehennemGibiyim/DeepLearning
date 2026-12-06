import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from '../src/lib/csv.js';

test('basit CSV ayristirir', () => {
  const rows = parseCsv('a,b\n1,2\n3,4');
  assert.deepEqual(rows, [{ a: '1', b: '2' }, { a: '3', b: '4' }]);
});

test('tirnakli virgullu alanlari korur', () => {
  const rows = parseCsv('ad,not\n"Ali, Veli","iyi, cok iyi"');
  assert.equal(rows[0].ad, 'Ali, Veli');
  assert.equal(rows[0].not, 'iyi, cok iyi');
});

test('tek satir hata verir', () => {
  assert.throws(() => parseCsv('a,b'), /en az/);
});
