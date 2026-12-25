import type { Errors } from './validation.ts';

export type FormState = { ok?: boolean; message?: string; errors?: Errors };

export const invalid = (errors: Errors): FormState => ({ errors, message: 'Please check the marked fields.' });
