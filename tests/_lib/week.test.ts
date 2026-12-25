import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { monday, shift } from '../../app/_lib/week.ts'


describe('Week calculations', () => {

  it('Monday returns itself', () => {
    const date = '2026-12-21';
    const result = monday(date);

    assert.equal(result, date);
  });

  it('Wednesday returns the Monday of the same week', () => {
    const date = '2026-12-23';
    const result = monday(date);

    assert.equal(result, '2026-12-21');
  });

  it('Sunday returns the Monday of the same week', () => {
    const date = '2026-12-27';
    const result = monday(date);

    assert.equal(result, '2026-12-21');
  });

  it('shift() crosses a month boundary', () => {
    const date = '2026-11-30';
    const result = shift(date, 7);

    assert.equal(result, '2026-12-07');
  });

  it('shift() advances into the next year', () => {
    const date = '2026-12-28';
    const result = shift(date, 7);

    assert.equal(result, '2027-01-04');
  });

  it('shift() moves into the previous year', () => {
    const date = '2026-01-05';
    const result = shift(date, -7);

    assert.equal(result, '2025-12-29');
  });

  it('shift() includes leap day', () => {
    const date = '2024-02-22';
    const result = shift(date, 7);

    assert.equal(result, '2024-02-29');
  });
});
