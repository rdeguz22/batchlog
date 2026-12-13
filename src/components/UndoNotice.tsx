import { Icon } from './Icon';

// "Removed Penne. Undo" after ✕ (T65–T67), and "Put back Penne. Redo" after that Undo
// (T68–T71). Removing is easy to do by accident, so it's reversible right away instead of
// asking first; leaving the screen ends the chance to undo or redo.
export function UndoNotice({
  message,
  action,
  onUndo,
  verb = 'Undo',
}: {
  message: string;
  action: string;
  onUndo: () => void;
  verb?: 'Undo' | 'Redo';
}) {
  return (
    <div className="undo-notice" role="status">
      <span>{message}</span>
      <button type="button" className="undo-action" data-action={action} onClick={onUndo}>
        <Icon name={verb === 'Undo' ? 'undo' : 'redo'} size={16} /> {verb}
      </button>
    </div>
  );
}
