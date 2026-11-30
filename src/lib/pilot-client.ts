export function postPilot(path: string, body: object) {
  return fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  });
}

export function trackPilot(id: string, action: string) {
  void postPilot(`/api/sessions/${id}`, { action }).catch(() => {});
}
