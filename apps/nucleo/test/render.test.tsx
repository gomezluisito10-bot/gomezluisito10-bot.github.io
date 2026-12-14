import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { App } from '../src/App';
import { Learn } from '../src/ui/Learn';
import { Progress, Programs, SettingsScreen } from '../src/ui/screens';
import { Session } from '../src/ui/Session';
import { defaultSettings } from '../src/storage';
import type { LogEntry } from '../src/engine/progress';

const s = defaultSettings();
const now = new Date(2026, 11, 14, 10);
const log: LogEntry[] = [
  { day: '2026-12-13', program: 'basico', level: 0, seconds: 125, completed: true },
  { day: '2026-12-14', program: 'basico', level: 0, seconds: 125, completed: true }
];

describe('screens render without errors', () => {
  it('app shell starts on Today with the first-run note and the session button', () => {
    const html = renderToString(<App />);
    expect(html).toContain('Núcleo');
    expect(html).toMatch(/Empezar sesión|Start session/);
    expect(html).toMatch(/Antes de empezar|Before you start/);
  });

  it('programs, progress, learn and settings in both languages', () => {
    for (const lang of ['es', 'en'] as const) {
      const set = { ...s, lang };
      expect(renderToString(<Programs lang={lang} settings={set} onUse={() => {}} onLevel={() => {}} />)).toContain(lang === 'es' ? 'Resistencia' : 'Endurance');
      const pr = renderToString(<Progress lang={lang} log={log} now={now} />);
      expect(pr.match(/role="gridcell"/g)).toHaveLength(35);
      expect(renderToString(<Learn lang={lang} />)).toContain(lang === 'es' ? 'Cuándo hablar con un profesional' : 'When to talk to a professional');
      expect(renderToString(<SettingsScreen lang={lang} settings={set} onChange={() => {}} onErase={() => {}} />)).toContain(lang === 'es' ? 'Borrar mis datos' : 'Delete my data');
    }
  });

  it('session opens in the get-ready phase', () => {
    const html = renderToString(<Session lang="es" level={{ hold: 3, relax: 3, reps: 10, sets: 1, rest: 0 }} programName="Básico" sound={false} vibration={false}
      streakAfter={() => 1} onFinish={() => {}} onClose={() => {}} />);
    expect(html).toContain('Prepárate');
    expect(html).toContain('Serie 1 de 1');
  });
});
