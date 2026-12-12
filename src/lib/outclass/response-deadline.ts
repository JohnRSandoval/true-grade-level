// Leave time for the response to cross the network before the native client's 15-second deadline.
export async function withinMobileDeadline(work: (signal: AbortSignal) => Promise<Response>, failure: string, deadlineMs = 13_500) {
  const controller = new AbortController();
  const unavailable = (status: number) => Response.json({ error: failure }, {
    status, headers: { "Cache-Control": "private, no-store" },
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let response: Response;
  try {
    response = await Promise.race([
      new Promise<Response>(resolve => {
        timer = setTimeout(() => { controller.abort(); resolve(unavailable(504)); }, deadlineMs);
      }),
      work(controller.signal),
    ]);
  } catch {
    response = unavailable(503);
  } finally {
    clearTimeout(timer);
  }
  // Lets support check which backend a device reached without inspecting the learner's session.
  const revision = process.env.VERCEL_GIT_COMMIT_SHA;
  if (revision) response.headers.set("X-Outclass-Revision", revision.slice(0, 12));
  return response;
}
