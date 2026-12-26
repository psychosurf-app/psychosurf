import { useState } from 'react';
import WaveChart from '../components/WaveChart.jsx';
import BagIcon from '../components/BagIcon.jsx';
import CatchView from '../components/CatchView.jsx';
import PeriodChips from '../components/PeriodChips.jsx';
import { useTelegramBackButton } from '../telegram.js';
import { OPTION_BY_CODE } from '../data/options.js';
import { BAGS, bagOf } from '../lib/bags.js';
import { countText } from '../lib/format.js';
import { describePeriod, inRange, shortDate } from '../lib/period.js';
import { usePeriod } from '../lib/usePeriod.js';
import { AXIS_WORDS, axisLabelIndexes } from '../lib/axis.js';
import { emotionPoint, motivationPoint, sortEntries } from '../lib/points.js';
import { diarySummary } from '../lib/analysis/diary.js';
import { BurnoutArticleButton, RedFlagText } from '../components/ArticleCards.jsx';

// Diary of one sport with charts, mockup G-16 v1 (ideas I-14, I-17, I-27).
// Tabs "Графики" and "Улов" (G-4) share one period: 7 days, 30 days or custom (I-62).
// "Коротко" card from Yana's phrases D-1 — D-13 (I-32).
// With a red flag the card shows the red flag text instead (R-22, phrases doc).

const TRAININGS = ['тренировка', 'тренировки', 'тренировок'];
const LIST_PREVIEW = 5;

const CHART_MODES = [
  ['emotions', 'Эмоции'],
  ['motivation', 'Мотивация'],
  ['both', 'Вместе'],
];

export default function Diary({ diary, entries, onBack, onAddEntry, onOpenEntry, redFlag, onOpenArticle }) {
  const telegramHandlesBack = useTelegramBackButton(onBack);
  const [tab, setTab] = useState('charts');
  const [period, setPeriod] = usePeriod('diary');
  const [mode, setMode] = useState('both');
  const [showAll, setShowAll] = useState(false);

  const sorted = sortEntries(entries);
  const range = describePeriod(period);
  const { title, phrase } = range;
  const list = inRange(sorted, range);
  const summary = diarySummary(list, sorted);
  // "Nothing" entries sit at 0 on the emotion chart (R-25).
  const series = [];
  if (mode !== 'motivation')
    series.push({ name: 'Эмоции', color: 'var(--teal)', values: list.map(emotionPoint) });
  if (mode !== 'emotions')
    series.push({ name: 'Мотивация', color: 'var(--orange)', values: list.map(motivationPoint) });

  // X axis: a date under every point up to 6 trainings, then an even step
  // with ticks for the points in between (V-60).
  const labelIdx = axisLabelIndexes(list.length);
  const xPos = (i) => `${list.length === 1 ? 50 : (i / (list.length - 1)) * 100}%`;

  const newestFirst = [...sorted].reverse();
  const shown = showAll ? newestFirst : newestFirst.slice(0, LIST_PREVIEW);

  return (
    <main className="screen diary">
      <div className="top-bar">
        {!telegramHandlesBack ? (
          <button type="button" className="back-btn" onClick={onBack} aria-label="Назад">
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
              <path
                d="M15 4 7 12l8 8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          className="diary-add"
          style={{ background: diary.color }}
          onClick={onAddEntry}
          aria-label="Записать тренировку"
        >
          +
        </button>
      </div>

      <h1 className="diary-title">
        <span className="dot dot-big" style={{ background: diary.color }} />
        {diary.name}
      </h1>

      <div className="segmented">
        {[
          ['charts', 'Графики'],
          ['catch', 'Улов'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={tab === value ? 'on' : ''}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'catch' && (
        <>
          <h2 className="catch-title">Твой улов</h2>
          <p className="page-text catch-sub">Смотри, что наловил {phrase}</p>
        </>
      )}

      <PeriodChips period={period} onChange={setPeriod} />

      {tab === 'catch' && <CatchView entries={list} />}

      {tab === 'charts' && (
        <>
          <section className="chart-card">
            <h2>
              {title} · {countText(list.length, TRAININGS)}
            </h2>

            {list.length === 0 ? (
              <p className="chart-empty">
                За этот период записей нет. Нажми&nbsp;+, чтобы добавить тренировку.
              </p>
            ) : (
              <>
                <div className="segmented segmented-sm">
                  {CHART_MODES.map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      className={mode === value ? 'on' : ''}
                      onClick={() => setMode(value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <p className="axis-plus">↑ {AXIS_WORDS[mode].up}</p>
                <WaveChart series={series} pairs={mode === 'both'} />
                <p className="axis-minus">↓ {AXIS_WORDS[mode].down}</p>

                <div className="x-labels">
                  {list.map((_, i) =>
                    labelIdx.includes(i) ? (
                      <span key={i} style={{ left: xPos(i) }}>
                        {shortDate(list[i].trainingDate)}
                      </span>
                    ) : (
                      <i key={i} className="x-tick" style={{ left: xPos(i) }} aria-hidden="true" />
                    ),
                  )}
                </div>
                <p className="x-caption">даты тренировок</p>

                <div className="chart-legend">
                  {series.map((s) => (
                    <span key={s.name}>
                      <span className="legend-line" style={{ background: s.color }} />
                      {s.name}
                    </span>
                  ))}
                </div>
                <p className="chart-note">
                  Точка на краю — чувства были цельными. Ближе к середине — к ним примешалось «и
                  другое».
                </p>
              </>
            )}
          </section>

          {redFlag && (
            <section className="chart-card short-card">
              <h2>Давай остановимся на минутку</h2>
              <RedFlagText />
              <BurnoutArticleButton onClick={onOpenArticle} />
            </section>
          )}

          {!redFlag && summary.length > 0 && (
            <section className="chart-card short-card">
              <h2>Коротко {phrase}</h2>
              {summary.map((p, i) => (
                <p key={`${p.id}-${i}`} className="short-text">
                  {p.text}
                </p>
              ))}
            </section>
          )}

          <div className="list-head">
            <h2 className="section-title">Тренировки</h2>
            {sorted.length > LIST_PREVIEW && (
              <button type="button" className="link-sm" onClick={() => setShowAll(!showAll)}>
                {showAll ? 'Свернуть' : `Все ${sorted.length}`}
              </button>
            )}
          </div>

          <div className="training-list">
            {shown.map((e) => {
              const bagKey = bagOf(e);
              const bag = bagKey ? BAGS[bagKey] : null;
              const labels = e.emotions
                .map((c) => OPTION_BY_CODE[c]?.label)
                .filter(Boolean)
                .join(', ');
              return (
                <button
                  key={e.id}
                  type="button"
                  className="training-row"
                  onClick={() => onOpenEntry(e)}
                >
                  {/* One neutral color: bag colors look like the chart lines here (I-65 item 1). */}
                  <span className="row-bag-icon">{bag && <BagIcon color="#9aa0a5" size={26} />}</span>
                  <span className="row-date">{shortDate(e.trainingDate)}</span>
                  <span className="row-text">
                    <span className="row-bag">{bag?.name ?? 'Ничего не чувствую'}</span>
                    {labels && <span className="row-emotions">{labels}</span>}
                  </span>
                  <span className="row-arrow" aria-hidden="true">
                    ›
                  </span>
                </button>
              );
            })}
            {sorted.length === 0 && <p className="hint">Пока ни одной тренировки.</p>}
          </div>
        </>
      )}
    </main>
  );
}
