import type { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { todayIST } from '@/lib/courses';
import { toCsv } from '@/lib/csv';
import { formatWhen } from '@/lib/format';
import { listRegistrations } from '@/lib/registrations';
import { STATUSES } from '@/lib/validation';

export async function GET(request: NextRequest) {
  await requireAdmin();
  const rows = await listRegistrations(Object.fromEntries(request.nextUrl.searchParams));
  const csv = toCsv([
    ['Received (IST)', 'Name', 'Course', 'Status', 'WhatsApp', 'Email', 'Age', 'Main goal', 'Heard about us', 'Their note', 'Your notes', 'Agreed to promotions'],
    ...rows.map((r) => [
      formatWhen(r.created_at), r.name, r.level, STATUSES[r.status], r.phone, r.email, r.age, r.goal, r.source, r.message, r.notes,
      r.offers_ok ? 'Yes' : 'No',
    ]),
  ]);
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="nmirai-registrations-${todayIST()}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
