'use client';

import {
  createContext,
  startTransition,
  useActionState,
  useContext,
  useEffect,
  useRef,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import type { FormState } from '@/lib/form-state';

const Errors = createContext<Record<string, string>>({});

type Action = (state: FormState, form: FormData) => Promise<FormState>;

type Props = {
  action: Action;
  submit: string;
  pending: string;
  children: ReactNode;
  /** Shown in place of the form once it has been sent. */
  success?: ReactNode;
};

export function ActionForm({ action, submit, pending: pendingLabel, children, success }: Props) {
  const [state, run, pending] = useActionState(action, {});
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.errors) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    if (state.ok) done.current?.focus();
  }, [state]);

  // React clears a form after its action runs. Submitting by hand keeps what the visitor typed.
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => run(data));
  }

  if (state.ok && success) {
    return <div className="form-done" ref={done} tabIndex={-1}>{success}</div>;
  }

  return (
    <Errors value={state.errors ?? {}}>
      <form ref={form} action={run} onSubmit={onSubmit} className="form" noValidate>
        {children}
        {state.message && (
          <p role={state.ok ? 'status' : 'alert'} className={state.ok ? 'notice good' : 'notice bad'}>
            {state.message}
          </p>
        )}
        <button className="button" type="submit" aria-disabled={pending}>{pending ? pendingLabel : submit}</button>
      </form>
    </Errors>
  );
}

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'name' | 'defaultValue'> & {
  name: string;
  label: string;
  hint?: string;
  optional?: boolean;
  defaultValue?: string | number;
  /** Renders a multi-line box. */
  rows?: number;
  /** Renders a dropdown. */
  options?: { value: string; label: string; disabled?: boolean }[];
};

export function Field({ name, label, hint, optional, rows, options, defaultValue, ...input }: FieldProps) {
  const error = useContext(Errors)[name];
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(' ') || undefined;
  const shared = {
    id: name,
    name,
    defaultValue,
    required: !optional,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
  };
  return (
    <div className="field">
      <label htmlFor={name}>{label}{optional && <span className="muted"> (optional)</span>}</label>
      {hint && <p id={`${name}-hint`} className="hint">{hint}</p>}
      {options ? (
        <select {...shared}>
          {options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
        </select>
      ) : rows ? (
        <textarea {...shared} rows={rows} />
      ) : (
        <input type="text" {...input} {...shared} />
      )}
      {error && <p id={`${name}-error`} className="field-error">{error}</p>}
    </div>
  );
}

export function Checkbox({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="checkbox">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} />
      {label}
    </label>
  );
}

/** Hidden from people. Only bots fill it in. */
export const Trap = () => (
  <div className="trap" aria-hidden="true">
    <label>Leave this empty<input type="text" name="nm_ref" tabIndex={-1} autoComplete="off" /></label>
  </div>
);
