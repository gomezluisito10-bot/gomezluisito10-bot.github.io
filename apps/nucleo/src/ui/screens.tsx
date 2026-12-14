import { useState } from 'react';
import { PROGRAMS, levelOf, programById, type ProgramId } from '../engine/programs';
import { buildTimeline, totalSeconds } from '../engine/session';
import { addDays, dayKey, doneToday, lastDays, streak, totalMinutes, type LogEntry } from '../engine/progress';
import { reminderICS } from '../engine/ics';
import { tr, type Key, type Lang } from '../i18n';
import type { Settings } from '../storage';
import { PulseLine } from './PulseLine';
import { IconCalendar } from './icons';

type T = (k: Key, v?: Record<string, string | number>) => string;
const useT = (lang: Lang): T => (k, v) => tr(lang, k, v);

const minutesOf = (id: ProgramId, level: number) => Math.max(1, Math.round(totalSeconds(buildTimeline(levelOf(id, level))) / 60));

export function LevelText({ t, id, level }: { t: T; id: ProgramId; level: number }) {
  const l = levelOf(id, level);
  return <>{t('pattern', { h: l.hold, r: l.relax })}. {t('repsSets', { n: l.reps, s: l.sets, series: l.sets === 1 ? t('serie') : t('series') })}.</>;
}

/* ---------------- Today ---------------- */
export function Today({ lang, settings, log, now, onStart, onPrograms, onLearn, onDismissIntro }: {
  lang: Lang; settings: Settings; log: LogEntry[]; now: Date;
  onStart: () => void; onPrograms: () => void; onLearn: () => void; onDismissIntro: () => void;
}) {
  const t = useT(lang);
  const p = programById(settings.program), lv = settings.levels[p.id] ?? 0, level = levelOf(p.id, lv);
  const s = streak(log, now), today = doneToday(log, now), week = lastDays(log, now, 7);
  const wd = t('weekdays').split(',');
  const dateLabel = now.toLocaleDateString(lang === 'es' ? 'es' : 'en', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <section className="screen" aria-labelledby="today-h">
      <p className="date">{dateLabel}</p>
      <h1 id="today-h" className="sr">{t('tabToday')}</h1>

      {!settings.onboarded && (
        <div className="intro" role="note">
          <h2>{t('firstTitle')}</h2>
          <ul>
            <li>{t('first1')}</li>
            <li>{t('first2')}</li>
            <li>{t('first3')}</li>
          </ul>
          <div className="row">
            <button className="btn" type="button" onClick={onLearn}>{t('readGuide')}</button>
            <button className="btn ghost" type="button" onClick={onDismissIntro}>{t('gotIt')}</button>
          </div>
        </div>
      )}

      <div className="next">
        <p className="label">{t('nextSession')}</p>
        <h2 className="next-name">{p.name[lang]} <span>{t('level')} {lv + 1}</span></h2>
        <p className="next-detail"><LevelText t={t} id={p.id} level={lv} /> {t('aboutMin', { n: minutesOf(p.id, lv) })}.</p>
        <PulseLine level={level} label={t('pattern', { h: level.hold, r: level.relax })} />
        <button className="btn pri wide" type="button" onClick={onStart}>{today ? t('startAgain') : t('start')}</button>
        <button className="link" type="button" onClick={onPrograms}>{t('change')}</button>
      </div>

      {today > 0 && <p className="note">{t('doneTodayNote')}</p>}

      <dl className="figures">
        <div><dt>{t('streak')}</dt><dd>{s} <small>{s === 1 ? t('day') : t('days')}</small></dd></div>
        <div><dt>{t('today')}</dt><dd>{today} <small>{today === 1 ? t('session1') : t('sessions')}</small></dd></div>
        <div><dt>{t('total')}</dt><dd>{totalMinutes(log)} <small>{t('min')}</small></dd></div>
      </dl>

      <div className="week" aria-label={t('thisWeek')}>
        {week.map((d, i) => {
          const date = addDays(now, i - 6);
          const wdIdx = (date.getDay() + 6) % 7;
          return (
            <div key={d.day} className={`wd${d.sessions ? ' on' : ''}${i === 6 ? ' is-today' : ''}`}>
              <span className="wd-dot" aria-hidden="true" />
              <span className="wd-l">{wd[wdIdx]}</span>
              <span className="sr">{date.toLocaleDateString(lang, { weekday: 'long' })}: {d.sessions} {t('sessions')}</span>
            </div>
          );
        })}
      </div>

      <p className="fine">{t('disclaimerShort')}</p>
    </section>
  );
}

/* ---------------- Programs ---------------- */
export function Programs({ lang, settings, onUse, onLevel }: {
  lang: Lang; settings: Settings; onUse: (id: ProgramId) => void; onLevel: (id: ProgramId, level: number) => void;
}) {
  const t = useT(lang);
  return (
    <section className="screen" aria-labelledby="prog-h">
      <h1 id="prog-h">{t('programsTitle')}</h1>
      <p className="lede">{t('programsLede')}</p>
      <ul className="programs">
        {PROGRAMS.map(p => {
          const lv = settings.levels[p.id] ?? 0, level = levelOf(p.id, lv), inUse = settings.program === p.id;
          return (
            <li key={p.id} className={`program${inUse ? ' in-use' : ''}`}>
              <div className="program-head">
                <h2>{p.name[lang]}</h2>
                {inUse ? <span className="badge">{t('inUse')}</span> : <button className="btn small" type="button" onClick={() => onUse(p.id)}>{t('useThis')}</button>}
              </div>
              <p className="program-sum">{p.summary[lang]}</p>
              <div className="seg" role="group" aria-label={`${p.name[lang]}: ${t('level')}`}>
                {p.levels.map((_, i) => (
                  <button key={i} type="button" aria-pressed={lv === i} onClick={() => onLevel(p.id, i)}>{t('level')} {i + 1}</button>
                ))}
              </div>
              <PulseLine level={level} label={t('pattern', { h: level.hold, r: level.relax })} />
              <p className="program-detail"><LevelText t={t} id={p.id} level={lv} /> {t('aboutMin', { n: minutesOf(p.id, lv) })}.</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------------- Progress ---------------- */
export function Progress({ lang, log, now }: { lang: Lang; log: LogEntry[]; now: Date }) {
  const t = useT(lang);
  const s = streak(log, now), days7 = lastDays(log, now, 7);
  const max = Math.max(5, ...days7.map(d => d.minutes));
  // 5 full weeks ending this week, Monday first.
  const mondayOffset = (now.getDay() + 6) % 7;
  const start = addDays(now, -mondayOffset - 28);
  const cells = Array.from({ length: 35 }, (_, i) => {
    const d = addDays(start, i), key = dayKey(d);
    return { key, d, future: d > now, n: log.filter(e => e.completed && e.day === key).length };
  });
  const wd = t('weekdays').split(',');
  const finished = log.filter(e => e.completed).length;

  return (
    <section className="screen" aria-labelledby="pr-h">
      <h1 id="pr-h">{t('progressTitle')}</h1>
      {log.length === 0 && <p className="empty">{t('emptyProgress')}</p>}
      <dl className="figures big">
        <div><dt>{s === 1 ? t('streakDay') : t('streakDays')}</dt><dd>{s}</dd></div>
        <div><dt>{t('sessionsTotal')}</dt><dd>{finished}</dd></div>
        <div><dt>{t('minutesTotal')}</dt><dd>{totalMinutes(log)}</dd></div>
      </dl>

      <h2 className="h3">{t('last7')}</h2>
      <div className="bars" role="img" aria-label={days7.map(d => `${d.day}: ${d.minutes} min`).join(', ')}>
        {days7.map((d, i) => {
          const date = addDays(now, i - 6);
          return (
            <div key={d.day} className="bar">
              <span className="bar-v">{d.minutes ? d.minutes.toLocaleString(lang) : ''}</span>
              <span className="bar-c"><i style={{ height: `${(d.minutes / max) * 100}%` }} /></span>
              <span className="bar-l">{wd[(date.getDay() + 6) % 7]}</span>
            </div>
          );
        })}
      </div>

      <h2 className="h3">{t('last5w')}</h2>
      <div className="cal" role="grid" aria-label={t('last5w')}>
        {wd.map((w, i) => <span key={'h' + i} className="cal-h" aria-hidden="true">{w}</span>)}
        {cells.map(c => (
          <span key={c.key} role="gridcell" className={`cal-c l${Math.min(c.n, 3)}${c.future ? ' future' : ''}${c.key === dayKey(now) ? ' is-today' : ''}`}
            aria-label={`${c.d.toLocaleDateString(lang, { day: 'numeric', month: 'long' })}: ${c.n} ${t('sessions')}`}>
            {c.d.getDate()}
          </span>
        ))}
      </div>
      <p className="legend" aria-hidden="true">{t('legendLess')} <i className="cal-c l0" /><i className="cal-c l1" /><i className="cal-c l2" /><i className="cal-c l3" /> {t('legendMore')}</p>
    </section>
  );
}

/* ---------------- Settings ---------------- */
export function SettingsScreen({ lang, settings, onChange, onErase }: {
  lang: Lang; settings: Settings; onChange: (s: Partial<Settings>) => void; onErase: () => void;
}) {
  const t = useT(lang);
  const [asking, setAsking] = useState(false);
  const [erased, setErased] = useState(false);

  const download = () => {
    const [h, m] = settings.reminder.split(':').map(Number);
    const ics = reminderICS({ hour: h || 20, minute: m || 0, title: t('reminderTitle'), note: t('reminderBody'), from: new Date(), uid: `nucleo-${Date.now()}@goru.studio` });
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'nucleo-recordatorio.ics' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  return (
    <section className="screen" aria-labelledby="set-h">
      <h1 id="set-h">{t('settingsTitle')}</h1>

      <div className="group">
        <div className="field">
          <span id="lang-l">{t('language')}</span>
          <div className="seg compact" role="group" aria-labelledby="lang-l">
            <button type="button" aria-pressed={lang === 'es'} onClick={() => onChange({ lang: 'es' })}>Español</button>
            <button type="button" aria-pressed={lang === 'en'} onClick={() => onChange({ lang: 'en' })}>English</button>
          </div>
        </div>
        <label className="field toggle">
          <span>{t('sound')}</span>
          <input type="checkbox" role="switch" checked={settings.sound} onChange={e => onChange({ sound: e.target.checked })} />
        </label>
        <label className="field toggle">
          <span>{t('vibration')}<small>{t('vibrationNote')}</small></span>
          <input type="checkbox" role="switch" checked={settings.vibration} onChange={e => onChange({ vibration: e.target.checked })} />
        </label>
      </div>

      <div className="group">
        <label className="field">
          <span>{t('reminder')}<small>{t('reminderNote')}</small></span>
          <input type="time" value={settings.reminder} onChange={e => onChange({ reminder: e.target.value || '20:00' })} />
        </label>
        <button className="btn wide" type="button" onClick={download}><IconCalendar />{t('addCalendar')}</button>
      </div>

      <div className="group">
        <h2 className="h3">{t('install')}</h2>
        <p className="muted">{t('installNote')}</p>
      </div>

      <div className="group">
        <h2 className="h3">{t('privacy')}</h2>
        <p className="muted">{t('privacyNote')}</p>
        {erased ? <p role="status" className="muted">{t('erased')}</p> : asking ? (
          <div className="confirm" role="alertdialog" aria-labelledby="erase-q">
            <p id="erase-q">{t('eraseAsk')}</p>
            <div className="row">
              <button className="btn danger" type="button" onClick={() => { onErase(); setAsking(false); setErased(true); }}>{t('eraseConfirm')}</button>
              <button className="btn" type="button" onClick={() => setAsking(false)}>{t('cancel')}</button>
            </div>
          </div>
        ) : <button className="btn" type="button" onClick={() => setAsking(true)}>{t('erase')}</button>}
      </div>

      <p className="fine">{t('about')} {t('disclaimerShort')}</p>
    </section>
  );
}
