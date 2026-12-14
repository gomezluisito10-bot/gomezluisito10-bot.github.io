import type { LogEntry } from './engine/progress';
import type { ProgramId } from './engine/programs';
import type { Lang } from './i18n';

export type Settings = {
  lang: Lang;
  sound: boolean;
  vibration: boolean;
  program: ProgramId;
  levels: Record<ProgramId, number>;
  onboarded: boolean;
  reminder: string; // HH:MM
};

export type Saved = { settings: Settings; log: LogEntry[] };

const KEY = 'nucleo.v1';

export const defaultSettings = (): Settings => ({
  lang: typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en') ? 'en' : 'es',
  sound: true,
  vibration: true,
  program: 'basico',
  levels: { basico: 0, resistencia: 0, rapidas: 0 },
  onboarded: false,
  reminder: '20:00'
});

const isEntry = (e: unknown): e is LogEntry =>
  !!e && typeof e === 'object' &&
  typeof (e as LogEntry).day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test((e as LogEntry).day) &&
  typeof (e as LogEntry).seconds === 'number' && typeof (e as LogEntry).completed === 'boolean';

// A page that embeds the app (the portfolio) can pick its language with ?lang=es or ?lang=en.
const urlLang = (): Lang | null => {
  try {
    const v = new URLSearchParams(globalThis.location?.search ?? '').get('lang');
    return v === 'es' || v === 'en' ? v : null;
  } catch { return null; }
};

export function load(): Saved {
  const saved = loadStored();
  const forced = urlLang();
  if (forced) saved.settings.lang = forced;
  return saved;
}

function loadStored(): Saved {
  const base = { settings: defaultSettings(), log: [] as LogEntry[] };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const data = JSON.parse(raw);
    const s = { ...base.settings, ...(data?.settings ?? {}) };
    s.levels = { ...base.settings.levels, ...(data?.settings?.levels ?? {}) };
    if (!['basico', 'resistencia', 'rapidas'].includes(s.program)) s.program = 'basico';
    if (s.lang !== 'es' && s.lang !== 'en') s.lang = base.settings.lang;
    const log = Array.isArray(data?.log) ? data.log.filter(isEntry).slice(-2000) : [];
    return { settings: s, log };
  } catch {
    // Private mode or a corrupted value: start clean rather than crash.
    return base;
  }
}

export function save(data: Saved): void {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage full or blocked */ }
}

export function erase(): void {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
