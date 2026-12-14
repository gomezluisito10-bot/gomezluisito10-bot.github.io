import { describe, expect, it } from 'vitest';
import { dayKey, doneToday, lastDays, streak, totalMinutes, type LogEntry } from '../src/engine/progress';
import { reminderICS } from '../src/engine/ics';

const e = (day: string, seconds = 120, completed = true): LogEntry => ({ day, program: 'basico', level: 0, seconds, completed });
const today = new Date(2026, 11, 14, 21, 30); // 14 Dec 2026, 9:30 pm local

describe('dayKey', () => {
  it('uses the local calendar day, not UTC', () => {
    expect(dayKey(new Date(2026, 11, 14, 23, 59))).toBe('2026-12-14');
    expect(dayKey(new Date(2026, 0, 3))).toBe('2026-01-03');
  });
});

describe('streak', () => {
  it('counts consecutive days ending today', () => {
    expect(streak([e('2026-12-12'), e('2026-12-13'), e('2026-12-14')], today)).toBe(3);
  });
  it('keeps yesterday’s streak alive before today’s session', () => {
    expect(streak([e('2026-12-12'), e('2026-12-13')], today)).toBe(2);
  });
  it('breaks on a missed day and ignores unfinished sessions', () => {
    expect(streak([e('2026-12-11'), e('2026-12-13', 60, false)], today)).toBe(0);
    expect(streak([e('2026-12-10'), e('2026-12-12'), e('2026-12-13')], today)).toBe(2);
  });
  it('crosses month and year boundaries', () => {
    expect(streak([e('2026-12-31'), e('2027-01-01')], new Date(2027, 0, 1))).toBe(2);
  });
});

describe('totals', () => {
  const log = [e('2026-12-14', 150), e('2026-12-14', 90), e('2026-12-08', 60), e('2026-12-14', 30, false)];
  it('sums minutes per day for the last N days, oldest first', () => {
    const days = lastDays(log, today, 7);
    expect(days).toHaveLength(7);
    expect(days[0].day).toBe('2026-12-08');
    expect(days[6]).toEqual({ day: '2026-12-14', minutes: 4.5, sessions: 2 });
  });
  it('counts total minutes and today’s finished sessions', () => {
    expect(totalMinutes(log)).toBe(6);
    expect(doneToday(log, today)).toBe(2);
  });
});

describe('reminder file', () => {
  const ics = reminderICS({ hour: 20, minute: 58, title: 'Núcleo, 3 minutos', note: 'Hoy; tu sesión, sin prisa', from: today, uid: 'x@nucleo' });
  it('repeats daily at local time with a 5-minute event', () => {
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(ics).toContain('DTSTART:20261214T205800');
    expect(ics).toContain('DTEND:20261214T210300');
    expect(ics).not.toMatch(/DTSTART:.*Z/);
  });
  it('escapes commas and semicolons and uses CRLF', () => {
    expect(ics).toContain('SUMMARY:Núcleo\\, 3 minutos');
    expect(ics).toContain('DESCRIPTION:Hoy\; tu sesión\\, sin prisa');
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR');
  });
});
