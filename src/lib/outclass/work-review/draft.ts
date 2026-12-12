import { isOutclassPath, outclassPath } from "../routing";
import { photoReference, photoSignup } from "./handoff";

// A new batch replaces any abandoned one. Only encrypted bytes are written
// to IndexedDB. A separate, short-lived first-party cookie carries the key
// across redirects and same-browser email verification tabs, never a URL.
const database = "outclass-photo";
const bucket = "drafts";
const slot = "pending";
const lifetime = 60 * 60 * 1000;
const lockName = "oc_photo_";
type Draft = { id: string; expires: number; iv: Uint8Array<ArrayBuffer>; sealed: ArrayBuffer };

function validPhotos(value: unknown): value is string[] {
  return Array.isArray(value) && value.length >= 1 && value.length <= 5 &&
    value.every(s => typeof s === "string" && s.length <= 2_800_000 && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(s));
}

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(database, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(bucket);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("Close other study tabs and try again."));
  });
}

async function access(mode: IDBTransactionMode, callback: (store: IDBObjectStore) => IDBRequest) {
  const db = await openDatabase();
  try {
    return await new Promise<Draft | undefined>((resolve, reject) => {
      const tx = db.transaction(bucket, mode);
      tx.onabort = () => reject(tx.error);
      const req = callback(tx.objectStore(bucket));
      tx.oncomplete = () => resolve(req.result);
    });
  } finally { db.close(); }
}

function cookie(id: string, key = "") {
  const path = outclassPath("/work-review", !isOutclassPath(location.pathname));
  document.cookie = lockName + id + "=" + key + "; Path=" + path + "; Max-Age=" +
    (key ? lifetime / 1000 : 0) + "; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
}

function importKey(bytes: Uint8Array<ArrayBuffer>) {
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function savePhotoDraft(photos: string[]): Promise<string> {
  if (!validPhotos(photos)) throw new Error("Choose up to five clear photos and try again.");
  try {
    if (!navigator.cookieEnabled) throw new Error();
    const id = crypto.randomUUID();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = crypto.getRandomValues(new Uint8Array(32));
    const sealed = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(id) },
      await importKey(key), new TextEncoder().encode(JSON.stringify(photos)));
    const expires = Date.now() + lifetime;
    let old: string | undefined;
    await access("readwrite", store => {
      const prev = store.get(slot);
      prev.onsuccess = () => {
        old = photoReference(prev.result?.id);
        store.put({ id, iv, expires, sealed }, slot);
      };
      return prev;
    });
    if (old) cookie(old);
    cookie(id, btoa(String.fromCharCode(...key)));
    return outclassPath(photoSignup(id), !isOutclassPath(location.pathname));
  } catch {
    throw new Error("This browser couldn’t keep your pages through signup. Allow cookies and site storage, or sign in and choose your photos there.");
  }
}

export async function discardPhotoDraft(id: string) {
  if (!photoReference(id)) return;
  cookie(id);
  await access("readwrite", store => {
    const request = store.get(slot);
    request.onsuccess = () => {
      if (request.result?.id === id) store.delete(slot);
    };
    return request;
  }).catch(() => undefined);
}

export async function readPhotoDraft(id: string): Promise<string[] | null> {
  if (!photoReference(id)) return null;
  try {
    const draft = await access("readonly", store => store.get(slot));
    if (!draft || draft.id !== id) return null;
    const prefix = lockName + id + "=";
    const secret = document.cookie.split(/;\s*/).find(v => v.startsWith(prefix))?.slice(prefix.length);
    if (secret && draft.expires > Date.now() && draft.expires <= Date.now() + lifetime) {
      const bytes = Uint8Array.from(atob(secret), c => c.charCodeAt(0));
      const data = await crypto.subtle.decrypt({ name: "AES-GCM", iv: draft.iv, additionalData: new TextEncoder().encode(id) },
        await importKey(bytes), draft.sealed);
      const photos: unknown = JSON.parse(new TextDecoder().decode(data));
      if (validPhotos(photos)) return photos;
    }
  } catch { /* Show a useful recovery action for unsupported browsers and expired keys. */ }
  await discardPhotoDraft(id);
  return null;
}
