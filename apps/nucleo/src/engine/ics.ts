const pad = (n: number) => String(n).padStart(2, '0');

/**
 * A calendar file with one daily event, so the reminder lives in the phone's own
 * calendar app. No server, no notifications permission, no account.
 */
export function reminderICS(opts: { hour: number; minute: number; title: string; note: string; from: Date; uid: string }): string {
  const { hour, minute, title, note, from, uid } = opts;
  const date = `${from.getFullYear()}${pad(from.getMonth() + 1)}${pad(from.getDate())}`;
  const start = `${date}T${pad(hour)}${pad(minute)}00`;
  const endMin = hour * 60 + minute + 5;
  const end = `${date}T${pad(Math.floor(endMin / 60) % 24)}${pad(endMin % 60)}00`;
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Goru Studio//Nucleo//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    // Floating local time: the reminder follows the phone's time zone.
    `DTSTART:${start}`,
    `DTEND:${end}`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(note)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(title)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    ''
  ].join('\r\n');
}
