// localStorage wrapper that never throws (private mode, blocked or full storage).
export const storage = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): boolean {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },
  getJSON<T>(key: string, fallback: T): T {
    try {
      const v = localStorage.getItem(key);
      return v ? (JSON.parse(v) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  setJSON(key: string, value: unknown): boolean {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
};

/** A random id for this device, used to avoid double-counting (never linked to a person). */
export function deviceId(): string {
  let id = storage.get('deviceId');
  if (!id) {
    id = crypto.randomUUID();
    storage.set('deviceId', id);
  }
  return id;
}
