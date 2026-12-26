// Back arrow of the start screens, which have no small logo (G-36 v2).
export default function BackArrow({ onBack }) {
  return (
    <div className="top-bar">
      <button type="button" className="back-btn" onClick={onBack} aria-label="Назад">
        <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
          <path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}
