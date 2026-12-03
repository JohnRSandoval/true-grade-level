// Leave time for the response to cross the network before the native client's 15-second deadline.
export async function withinMobileDeadline(work: (signal: AbortSignal) => Promise<Response>, failure: string) {
  const controller = new AbortController();
  const unavailable = (status: number) => Response.json({ error: failure }, {
    status, headers: { "Cache-Control": "private, no-store" },
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      new Promise<Response>(resolve => {
        timer = setTimeout(() => { controller.abort(); resolve(unavailable(504)); }, 13_500);
      }),
      work(controller.signal),
    ]);
  } catch {
    return unavailable(503);
  } finally {
    clearTimeout(timer);
  }
}
