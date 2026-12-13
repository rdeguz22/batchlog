import { useEffect } from 'react';

// Ctrl+Z (⌘Z on a Mac) triggers the Undo that's on screen, and Ctrl+Y or Ctrl+Shift+Z (⌘⇧Z)
// the Redo, if there is one. Keyboard events arrive at the window from outside React, so this
// is an effect. While typing in a field the browser's own text undo wins, so the shortcut
// never swallows an edit.
export function useUndoShortcut(undo: (() => void) | null, redo: (() => void) | null = null): void {
  useEffect(() => {
    if (!undo && !redo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      const run = key === 'y' || (key === 'z' && e.shiftKey) ? redo : key === 'z' ? undo : null;
      if (!run) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest('input, textarea, select, [contenteditable="true"]')) return;
      e.preventDefault();
      run();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);
}
