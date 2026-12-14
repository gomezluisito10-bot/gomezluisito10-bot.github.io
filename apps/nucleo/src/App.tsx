import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { levelOf, programById, type ProgramId } from './engine/programs';
import { dayKey, streak, type LogEntry } from './engine/progress';
import { tr, type Key } from './i18n';
import { defaultSettings, erase, load, save, type Settings } from './storage';
import { IconLearn, IconPrograms, IconProgress, IconSettings, IconToday } from './ui/icons';
import { Learn } from './ui/Learn';
import { Progress, Programs, SettingsScreen, Today } from './ui/screens';
import { Session } from './ui/Session';
import { unlockAudio } from './ui/cues';

type Tab = 'today' | 'programs' | 'progress' | 'learn' | 'settings';

const TABS: { id: Exclude<Tab, 'settings'>; key: Key; Icon: (p: { size?: number }) => React.JSX.Element }[] = [
  { id: 'today', key: 'tabToday', Icon: IconToday },
  { id: 'programs', key: 'tabPrograms', Icon: IconPrograms },
  { id: 'progress', key: 'tabProgress', Icon: IconProgress },
  { id: 'learn', key: 'tabLearn', Icon: IconLearn }
];

export function App() {
  const initial = useMemo(load, []);
  const [settings, setSettings] = useState<Settings>(initial.settings);
  const [log, setLog] = useState<LogEntry[]>(initial.log);
  const [tab, setTab] = useState<Tab>('today');
  const [inSession, setInSession] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const mainRef = useRef<HTMLElement>(null);
  const lang = settings.lang;
  const t = (k: Key) => tr(lang, k);

  useEffect(() => { save({ settings, log }); }, [settings, log]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  // Keep "today" right if the app stays open past midnight.
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(id); }, []);

  const go = (next: Tab) => {
    setTab(next);
    requestAnimationFrame(() => { window.scrollTo({ top: 0 }); mainRef.current?.focus({ preventScroll: true }); });
  };
  const change = (s: Partial<Settings>) => setSettings(prev => ({ ...prev, ...s }));

  const program = programById(settings.program);
  const lv = settings.levels[program.id] ?? 0;
  const level = levelOf(program.id, lv);

  const onFinish = useCallback((seconds: number, completed: boolean) => {
    if (seconds < 3) return;
    setLog(prev => [...prev, { day: dayKey(new Date()), program: settings.program, level: lv, seconds, completed }]);
  }, [settings.program, lv]);

  const streakAfter = useCallback((completed: boolean) => {
    const today = new Date();
    return streak(completed ? [...log, { day: dayKey(today), program: settings.program, level: lv, seconds: 1, completed: true }] : log, today);
  }, [log, settings.program, lv]);

  return (
    <div className="app">
      <header className="top">
        <button className="wordmark" type="button" onClick={() => go('today')} aria-label="Núcleo">
          <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" className="wm-ring" /><circle cx="16" cy="16" r="6" className="wm-core" /></svg>
          <span>Núcleo</span>
        </button>
        <button className={`icon-btn${tab === 'settings' ? ' on' : ''}`} type="button" onClick={() => go('settings')} aria-label={t('settings')} aria-current={tab === 'settings' ? 'page' : undefined}>
          <IconSettings />
        </button>
      </header>

      <main ref={mainRef} tabIndex={-1} key={tab + lang}>
        {tab === 'today' && <Today lang={lang} settings={settings} log={log} now={now}
          onStart={() => { unlockAudio(); setInSession(true); }} onPrograms={() => go('programs')} onLearn={() => { change({ onboarded: true }); go('learn'); }}
          onDismissIntro={() => change({ onboarded: true })} />}
        {tab === 'programs' && <Programs lang={lang} settings={settings}
          onUse={(id: ProgramId) => { change({ program: id }); go('today'); }}
          onLevel={(id, l) => setSettings(prev => ({ ...prev, levels: { ...prev.levels, [id]: l } }))} />}
        {tab === 'progress' && <Progress lang={lang} log={log} now={now} />}
        {tab === 'learn' && <Learn lang={lang} />}
        {tab === 'settings' && <SettingsScreen lang={lang} settings={settings} onChange={change}
          onErase={() => { erase(); setLog([]); setSettings({ ...defaultSettings(), lang }); }} />}
      </main>

      <nav className="tabs" aria-label="Núcleo">
        {TABS.map(({ id, key, Icon }) => (
          <button key={id} type="button" className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
            <Icon size={22} /><span>{t(key)}</span>
          </button>
        ))}
      </nav>

      {inSession && (
        <Session lang={lang} level={level} programName={`${program.name[lang]}, ${t('level').toLowerCase()} ${lv + 1}`}
          sound={settings.sound} vibration={settings.vibration} streakAfter={streakAfter}
          onFinish={onFinish} onClose={() => { setInSession(false); setNow(new Date()); go('today'); }} />
      )}
    </div>
  );
}
