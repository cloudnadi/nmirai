import { unsubscribe } from '@/lib/mailing';

type Context = { params: Promise<{ token: string }> };

/** Mail apps call this from their own unsubscribe button (RFC 8058). */
export async function POST(_: Request, { params }: Context) {
  return new Response(null, { status: (await unsubscribe((await params).token)) ? 200 : 404 });
}

/** Some mail apps open the address instead. Opening it must not unsubscribe, because scanners open links too. */
export async function GET(request: Request, { params }: Context) {
  return Response.redirect(new URL(`/unsubscribe/${encodeURIComponent((await params).token)}`, request.url));
}
