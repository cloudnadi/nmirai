'use client';

import type { FormEvent } from 'react';

type Props = { action: () => Promise<void>; label: string; question: string };

export function ConfirmButton({ action, label, question }: Props) {
  function onSubmit(event: FormEvent) {
    if (!window.confirm(question)) event.preventDefault();
  }
  return (
    <form action={action} onSubmit={onSubmit}>
      <button type="submit" className="text-button danger">{label}</button>
    </form>
  );
}
