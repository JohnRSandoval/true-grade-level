import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const localQueues = globalThis as typeof globalThis & { pilotWriteQueues?: Map<string, Promise<void>> };

export async function readLocalPilotData<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw error;
  }
}

// The JSON fallback is for one server process. Serialize writes across route
// bundles and publish each new file only after its contents are complete.
export async function mutateLocalPilotData<T, R>(
  file: string, fallback: T, mutate: (data: T) => R | null,
): Promise<R | null> {
  const queues = localQueues.pilotWriteQueues ??= new Map();
  const pending = (queues.get(file) || Promise.resolve()).then(async () => {
    const data = await readLocalPilotData(file, fallback);
    const result = mutate(data);
    if (result === null) return null;
    await mkdir(path.dirname(file), { recursive: true });
    const temporary = `${file}.${randomUUID()}.tmp`;
    await writeFile(temporary, JSON.stringify(data), { mode: 0o600 });
    await rename(temporary, file);
    return result;
  });
  const tail = pending.then(() => undefined, () => undefined);
  queues.set(file, tail);
  void tail.then(() => {
    if (queues.get(file) === tail) queues.delete(file);
  });
  return pending;
}
