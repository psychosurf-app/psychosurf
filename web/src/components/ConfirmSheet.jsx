import { useState } from 'react';

// "Are you sure" sheet for actions on the server. Stays open with an error if
// the action failed, so the person never thinks it is done when it is not.
export default function ConfirmSheet({ title, text, action, cancel, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function confirm() {
    setBusy(true);
    setFailed(false);
    try {
      await onConfirm();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <div className="sheet-backdrop" onClick={busy ? undefined : onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <span className="sheet-handle" />
        <h2 className="sheet-title">{title}</h2>
        <p className="sheet-text">{text}</p>
        {failed && <p className="login-error" role="alert">Не получилось. Проверь интернет-соединение и попробуй ещё раз.</p>}
        <button type="button" className="btn-primary" disabled={busy} onClick={confirm}>{action}</button>
        <button type="button" className="btn-link" disabled={busy} onClick={onClose}>{cancel}</button>
      </div>
    </div>
  );
}
