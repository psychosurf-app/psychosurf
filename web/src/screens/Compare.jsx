import { useState } from 'react';
import raccoonPeek from '../assets/raccoon-peek.png';
import WaveChart from '../components/WaveChart.jsx';
import PeriodChips from '../components/PeriodChips.jsx';
import { useTelegramBackButton } from '../telegram.js';
import { emotionPoint, motivationPoint, sortEntries } from '../lib/points.js';
import { daysBetween, describePeriod, inRange, shortDate } from '../lib/period.js';
import { usePeriod } from '../lib/usePeriod.js';
import { AXIS_WORDS } from '../lib/axis.js';
import { trainingXs, trainingAxisLabels, sportSpan } from '../lib/byTraining.js';
import { todayIso } from '../lib/format.js';
import { compareSummary, sportStats } from '../lib/analysis/compare.js';

// Sport comparison, mockup G-18 v1, with the "Коротко" card from Yana's phrases A-1 — A-10 (I-31).
// A sport with exactly one training in the period is marked "мало записей" (V-28, q.2).
// "Всё время" and "По датам / По тренировкам" (I-58, mockup G-33): by training,
// every line starts at the left with the sport's own 1st training, so sports
// done at different times lie on top of each other. By default lines go by
// training in "Всё время" and by date in the other periods; a tap changes it.

// A label on the axis: the first and the last stick to the edges.
const edgeStyle = (at) =>
  at === 0
    ? { left: 0, transform: 'none' }
    : at === 1
      ? { left: 'auto', right: 0, transform: 'none' }
      : { left: `${at * 100}%` };

// One full-width bar: bright = plus, pale = minus, grey = "ничего не чувствую" (I-63).
function SplitBar({ label, color, plus, minus, numb = 0, words }) {
  const part = (n, style) => n > 0 && <span style={{ flexGrow: n, ...style }} />;
  return (
    <div className="split">
      <span className="split-label">{label}</span>
      <span className="split-track" aria-hidden="true">
        {part(plus, { background: color })}
        {part(minus, { background: color, opacity: 0.28 })}
        {part(numb, { background: '#9aa0a5' })}
      </span>
      <span className="split-words">
        {words[0]} {plus} · {words[1]} {minus}
        {numb > 0 && ` · ${numb} ничего не чувствую`}
      </span>
    </div>
  );
}

export default function Compare({ diaries, entries, onBack }) {
  const telegramHandlesBack = useTelegramBackButton(onBack);
  const [period, setPeriod] = usePeriod('compare');
  const [mode, setMode] = useState('emotions');
  const [axis, setAxis] = useState(null); // null = default for the period

  const firstDay = entries.reduce((min, e) => (e.trainingDate < min ? e.trainingDate : min), todayIso());
  const range = describePeriod(period.type === 'all' ? { type: 'all', from: firstDay } : period);
  const byTraining = (axis ?? (period.type === 'all' ? 'trainings' : 'dates')) === 'trainings';
  const span = Math.max(1, daysBetween(range.from, range.to));

  const rows = diaries.map((diary) => {
    const list = sortEntries(inRange(entries.filter((e) => e.diaryKey === diary.key), range));
    // Place points by calendar date; trainings on the same day get a small shift (R-26).
    const perDay = {};
    const xs = list.map((e) => {
      perDay[e.trainingDate] = (perDay[e.trainingDate] ?? 0) + 1;
      return Math.min(1, (daysBetween(range.from, e.trainingDate) + (perDay[e.trainingDate] - 1) * 0.25) / span);
    });
    return { diary, list, xs, stats: sportStats(list) };
  });

  const summary = compareSummary(rows, diaries.length);

  const shown = rows.filter((r) => r.list.length > 0);
  const counts = shown.map((r) => r.list.length);
  const maxCount = Math.max(0, ...counts);
  const series = shown.map((r) => ({
    name: r.diary.name,
    color: r.diary.color,
    xs: byTraining ? trainingXs(r.list.length, maxCount) : r.xs,
    values: r.list.map(mode === 'emotions' ? emotionPoint : motivationPoint),
  }));
  const today = todayIso();

  const midIso = new Date((Date.parse(range.from) + Date.parse(range.to)) / 2).toISOString().slice(0, 10);

  return (
    <main className="screen compare">
      <div className="top-bar">
        {!telegramHandlesBack ? (
          <button type="button" className="back-btn" onClick={onBack} aria-label="Назад">
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
              <path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ) : (
          <span />
        )}
      </div>

      <h1 className="page-title">Сравнение</h1>
      <p className="page-text cmp-sub">Какой спорт заряжает, а какой забирает силы</p>

      <PeriodChips
        period={period}
        allTime
        onChange={(p) => {
          setPeriod(p);
          setAxis(null); // each period starts with its own default
        }}
      />

      <section className="chart-card">
        <h2 className="cmp-card-title">{range.title} · эмоции и мотивация после тренировок</h2>
        {rows.map((r) => (
          <div key={r.diary.key} className="cmp-sport">
            <div className="cmp-sport-head">
              <span className="dot dot-big" style={{ background: r.diary.color }} />
              <strong>{r.diary.name}</strong>
              {r.list.length === 1 && <span className="cmp-few">мало записей</span>}
            </div>
            {period.type === 'all' && r.list.length > 0 && (
              <p className="cmp-span">{sportSpan(r.list, today)}</p>
            )}
            {r.list.length === 0 ? (
              <p className="chart-empty">За этот период тренировок нет.</p>
            ) : (
              <>
                <SplitBar
                  label="Эмоции"
                  color={r.diary.color}
                  plus={r.stats.ePlus}
                  minus={r.stats.eMinus}
                  numb={r.stats.total - r.stats.emoTotal}
                  words={['хорошо', 'непросто']}
                />
                <SplitBar
                  label="Мотивация"
                  color={r.diary.color}
                  plus={r.stats.mPlus}
                  minus={r.stats.mMinus}
                  words={['тянет', 'не тянет']}
                />
              </>
            )}
          </div>
        ))}
        {rows.some((r) => r.list.length > 0) && (
          <p className="chart-note">
            Яркая часть — хорошо или тянет вперёд, бледная — непросто или не тянет.
          </p>
        )}
      </section>

      {series.length > 0 && (
        <section className="chart-card">
          <h2>Линии {range.phrase}</h2>
          <div className="segmented segmented-sm">
            {[
              ['emotions', 'Эмоции'],
              ['motivation', 'Мотивация'],
            ].map(([value, label]) => (
              <button key={value} type="button" className={mode === value ? 'on' : ''} onClick={() => setMode(value)}>
                {label}
              </button>
            ))}
          </div>
          <div className="segmented segmented-sm">
            {[
              ['dates', 'По датам'],
              ['trainings', 'По тренировкам'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={(byTraining ? 'trainings' : 'dates') === value ? 'on' : ''}
                onClick={() => setAxis(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="axis-plus">↑ {AXIS_WORDS[mode].up}</p>
          <WaveChart series={series} />
          <p className="axis-minus">↓ {AXIS_WORDS[mode].down}</p>
          {byTraining ? (
            <div className="x-labels">
              {trainingAxisLabels(counts).map((l) => (
                <span key={l.text} style={edgeStyle(l.at)}>
                  {l.text}
                </span>
              ))}
            </div>
          ) : (
            <div className="x-labels">
              <span style={{ left: '0%', transform: 'none' }}>{shortDate(range.from)}</span>
              <span style={{ left: '50%' }}>{shortDate(midIso)}</span>
              <span style={{ left: 'auto', right: 0, transform: 'none' }}>{shortDate(range.to)}</span>
            </div>
          )}
          <div className="chart-legend cmp-legend">
            {series.map((s) => (
              <span key={s.name}>
                <span className="legend-line" style={{ background: s.color }} />
                {s.name}
              </span>
            ))}
          </div>
          {byTraining && series.length > 1 && (
            <p className="chart-note">
              {series.length === 2 ? 'Обе линии' : 'Все линии'} начинаются с первой тренировки, даже если
              спорт был в разное время.
            </p>
          )}
        </section>
      )}

      {summary.length > 0 && (
        <section className="chart-card short-card">
          <h2>Коротко</h2>
          {summary.map((p, i) => (
            <p key={`${p.id}-${i}`} className="short-text">
              {p.text}
            </p>
          ))}
        </section>
      )}

      <img className="raccoon-peek cmp-raccoon" src={raccoonPeek} alt="" />
    </main>
  );
}
