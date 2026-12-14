const test = require('node:test');
const assert = require('node:assert');
const { calculateFee } = require('../lib/calculator');

test('regular book 3 days late: 3 × 50 = 150', () => {
  const result = calculateFee({ dueDate: '2026-09-10', returnDate: '2026-09-13', bookType: 'regular' });
  assert.deepStrictEqual(result, { overdueDays: 3, fee: 150, status: 'late' });
});

test('rare book 7 days late: 7 × 200 = 1400', () => {
  const result = calculateFee({ dueDate: '2026-09-01', returnDate: '2026-09-08', bookType: 'rare' });
  assert.deepStrictEqual(result, { overdueDays: 7, fee: 1400, status: 'late' });
});

test('returned on the due date is on time', () => {
  const result = calculateFee({ dueDate: '2026-09-10', returnDate: '2026-09-10', bookType: 'rare' });
  assert.deepStrictEqual(result, { overdueDays: 0, fee: 0, status: 'on time' });
});

test('returned early is on time, days are not negative', () => {
  const result = calculateFee({ dueDate: '2026-09-10', returnDate: '2026-09-01', bookType: 'regular' });
  assert.deepStrictEqual(result, { overdueDays: 0, fee: 0, status: 'on time' });
});

test('boundary: 99 days regular = 4950, still late', () => {
  const result = calculateFee({ dueDate: '2026-01-01', returnDate: '2026-04-10', bookType: 'regular' });
  assert.deepStrictEqual(result, { overdueDays: 99, fee: 4950, status: 'late' });
});

test('boundary: 100 days regular = 5000, reaches the cap', () => {
  const result = calculateFee({ dueDate: '2026-01-01', returnDate: '2026-04-11', bookType: 'regular' });
  assert.deepStrictEqual(result, { overdueDays: 100, fee: 5000, status: 'capped' });
});

test('rare book 30 days late: 6000 is capped to 5000', () => {
  const result = calculateFee({ dueDate: '2026-09-01', returnDate: '2026-10-01', bookType: 'rare' });
  assert.deepStrictEqual(result, { overdueDays: 30, fee: 5000, status: 'capped' });
});

test('leap year: 27 Feb to 1 Mar 2028 is 3 days', () => {
  const result = calculateFee({ dueDate: '2028-02-27', returnDate: '2028-03-01', bookType: 'regular' });
  assert.deepStrictEqual(result, { overdueDays: 3, fee: 150, status: 'late' });
});