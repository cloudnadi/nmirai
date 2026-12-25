/**
 * Neon's address asks for `sslmode=require`, which pg treats as `verify-full` but warns about on every start.
 * Saying `verify-full` keeps the certificate check, and keeps it when pg 9 changes what `require` means.
 */
export const strictSsl = (url: string | undefined) =>
  url?.replace(/([?&]sslmode=)(?:prefer|require|verify-ca)(?=&|$)/, '$1verify-full');
