// node --test tests/_lib/week.test.ts
// node --test tests/_lib/*

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { monday, shift } from '../../app/_lib/week.ts'


describe('Fetching dates', () => {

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

  it('Shifting into a new month 2', () => {
    const date = '2026-11-30';
    const result = shift(date, 7);

    assert.equal(result, '2026-12-07');
  });

  it('Shifting into a new year', () => {
    const date = '2026-12-28';
    const result = shift(date, 7);

    assert.equal(result, '2027-01-04');
  });

  it('Shifting back to a past year', () => {
    const date = '2026-01-05';
    const result = shift(date, -7);

    assert.equal(result, '2025-12-29');
  });

  it('Leap years', () => {
    const date = '2024-02-22';
    const result = shift(date, 7);

    assert.equal(result, '2024-02-29');
  });
});
