import { useState } from 'react';
import PeriodSheet from './PeriodSheet.jsx';
import { shiftIso } from '../lib/period.js';
import { todayIso } from '../lib/format.js';

// "7 дней / 30 дней / Свой период" (I-62) chips with the custom period sheet.
// `allTime`: also "Всё время" (comparison only, I-58, mockup G-33).
export default function PeriodChips({ period, onChange, allTime = false }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="chips">
        {[
          ['d7', '7 дней'],
          ['d30', '30 дней'],
          ...(allTime ? [['all', 'Всё время']] : []),
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={`chip chip-sm ${period.type === value ? 'chip-on' : ''}`}
            onClick={() => onChange({ type: value })}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          className={`chip chip-sm ${period.type === 'custom' ? 'chip-on' : ''}`}
          onClick={() => setOpen(true)}
        >
          Свой период
        </button>
      </div>

      {open && (
        <PeriodSheet
          from={period.from ?? shiftIso(todayIso(), -13)}
          to={period.to ?? todayIso()}
          onClose={() => setOpen(false)}
          onDone={(from, to) => {
            onChange({ type: 'custom', from, to });
            setOpen(false);
          }}
        />
      )}
    </>
  );
}
