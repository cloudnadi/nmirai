export const formatWhen = (date: Date) =>
  date.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });

export const whatsappLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, '')}`;

/** A positive integer from the address bar, or null. */
export function positiveInt(value: string | undefined) {
  return value && /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
}
