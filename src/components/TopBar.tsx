import type { ReactNode } from 'react';
import { Header } from './Header';

// The top of every batch screen: a Back or Cancel button, the title, and one line of context.
export function TopBar({
  title,
  subtitle,
  left,
}: {
  title: string;
  subtitle?: ReactNode;
  left?: ReactNode;
}) {
  return (
    <header className="flow-top">
      {left}
      <div className="flow-title">
        <Header title={title} />
        {subtitle && <p className="flow-muted">{subtitle}</p>}
      </div>
    </header>
  );
}
