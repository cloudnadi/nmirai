'use client';

import type { FormEvent } from 'react';
import { useFormStatus } from 'react-dom';

type Props = { action: () => Promise<void>; label: string; question: string; pending?: string; className?: string };

function Submit({ label, pending: pendingLabel = label, className }: Pick<Props, 'label' | 'pending' | 'className'>) {
  const { pending } = useFormStatus();
  return <button type="submit" className={className} aria-disabled={pending}>{pending ? pendingLabel : label}</button>;
}

export function ConfirmButton({ action, question, label, pending, className = 'text-button danger' }: Props) {
  function onSubmit(event: FormEvent) {
    if (!window.confirm(question)) event.preventDefault();
  }
  return (
    <form action={action} onSubmit={onSubmit}>
      <Submit label={label} pending={pending} className={className} />
    </form>
  );
}
