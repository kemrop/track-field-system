const test = require('node:test');
const assert = require('node:assert/strict');
const { parsePerformance, formatPerformance, rankEntries }: typeof Fieldhouse = require('./core.js');

test('parses and formats timed and field performances', () => {
  assert.equal(parsePerformance('1:04.25', 'time'), 6425);
  assert.equal(formatPerformance(6425, 'time'), '1:04.25');
  assert.equal(parsePerformance('6.42', 'distance'), 642);
  assert.equal(formatPerformance(642, 'distance'), '6.42');
  for (const invalid of ['', '0', '-1', '1:60', '1.234', 'abc']) {
    assert.throws(() => parsePerformance(invalid, 'time'));
  }
});

test('ranks timed performances ascending with competition ties and statuses last', () => {
  const event: Pick<Fieldhouse.CompetitionEvent, 'type' | 'entries'> = { type: 'time', entries: [{ athleteId: '1', value: 1200 }, { athleteId: '2', status: 'DQ' }, { athleteId: '3', value: 1100 }, { athleteId: '4', value: 1100 }, { athleteId: '5', value: 1300 }] };
  assert.deepEqual(rankEntries(event).map(e => e.rank), [1, 1, 3, 4, null]);
});

test('ranks field performances descending and leaves unrecorded entries unranked', () => {
  const event: Pick<Fieldhouse.CompetitionEvent, 'type' | 'entries'> = { type: 'distance', entries: [{ athleteId: '1', value: 450 }, { athleteId: '2' }, { athleteId: '3', value: 520 }, { athleteId: '4', status: 'DNS' }] };
  assert.deepEqual(rankEntries(event).map(e => [e.value, e.rank]), [[520, 1], [450, 2], [undefined, null], [undefined, null]]);
});

export {};
