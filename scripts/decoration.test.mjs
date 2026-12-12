import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { selectScene } from '../assets/js/features/decoration/calendar.js';

const data = JSON.parse(readFileSync(new URL('../data/decoration/lunar_months.json', import.meta.url), 'utf8'));
const years = Object.keys(data).sort().map(year => {
    const { months, leap, leapLen } = data[year];
    const mask = months.reduce((bits, length, i) => bits | ((length === 30) << i), 0);
    return mask | (leap << 12) | ((leapLen === 30) << 16);
});
const rule = (scene, start, end = start, calendar = 'solar') => ({ scene, calendar, start, end });
const select = (rules, year, month, day) => selectScene(rules, new Date(year, month - 1, day, 12), years);

test('solar rules are inclusive and use the supplied local date', () => {
    const rules = [rule('christmas', 1215, 1231)];
    assert.equal(select(rules, 2026, 12, 14), null);
    assert.equal(select(rules, 2026, 12, 15), 'christmas');
    assert.equal(select(rules, 2026, 12, 31), 'christmas');
    assert.equal(select(rules, 2027, 1, 1), null);
    assert.equal(select([rule('birthday', 229)], 2028, 2, 29), 'birthday');
});

test('first matching rule wins, even across calendar types', () => {
    const birthday = rule('birthday', 312, 312, 'lunar');
    const spring = rule('chunjie', 401, 430);
    assert.equal(select([birthday, spring], 2026, 4, 28), 'birthday');
    assert.equal(select([spring, birthday], 2026, 4, 28), 'chunjie');
    assert.equal(select([birthday], 2026, 4, 27), null);
});

test('lunar ranges wrap through the new year and include both boundaries', () => {
    const rules = [rule('chunjie', 1229, 115, 'lunar')];
    for (const [year, month, day, expected] of [
        [2026, 2, 15, null], [2026, 2, 16, 'chunjie'],
        [2026, 2, 17, 'chunjie'], [2026, 3, 3, 'chunjie'], [2026, 3, 4, null],
        [2027, 2, 5, 'chunjie'], [2027, 2, 6, 'chunjie'],
    ]) assert.equal(select(rules, year, month, day), expected);
});

test('leap months do not match, and unsupported dates still allow solar rules', () => {
    const rules = [rule('birthday', 601, 601, 'lunar'), rule('christmas', 701, 731)];
    assert.equal(select(rules, 2025, 6, 25), 'birthday');
    assert.equal(select(rules, 2025, 7, 25), 'christmas'); // Intercalary sixth month.
    assert.equal(select([rule('birthday', 101, 1230, 'lunar'), rule('christmas', 1225)], 2200, 12, 25), 'christmas');
    assert.equal(select([rule('birthday', 101, 1230, 'lunar')], 1899, 12, 31), null);
    assert.equal(select([rule('birthday', 101, 101, 'lunar')], 1900, 1, 31), 'birthday');
});
