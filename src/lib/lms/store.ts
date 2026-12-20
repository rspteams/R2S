// The only place that reads or writes the browser's saved LMS data.
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { SEED } from "./seed";
import type { DB, User } from "./types";

const DATA_KEY = "r2s-lms-data-v1";
const SESSION_KEY = "r2s-lms-session";

let cache: DB | null = null;
let sessionCache: string | null | undefined;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function load(): DB {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DB>;
      cache = { ...SEED, ...parsed, settings: { ...SEED.settings, ...(parsed.settings ?? {}) } };
      return cache;
    }
  } catch {
    // fall through to seed
  }
  cache = SEED;
  return cache;
}

export function getDB(): DB {
  if (typeof window === "undefined") return SEED;
  return load();
}

/** Applies a change and saves it. Returns false (and tells the user) if the browser storage is full. */
export function updateDB(change: (db: DB) => void): boolean {
  const next = structuredClone(load());
  change(next);
  try {
    window.localStorage.setItem(DATA_KEY, JSON.stringify(next));
  } catch {
    toast.error("Could not save: this browser's storage is full. Remove some uploaded files and try again.");
    return false;
  }
  cache = next;
  emit();
  return true;
}

export function resetDB() {
  window.localStorage.removeItem(DATA_KEY);
  cache = null;
  emit();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === DATA_KEY) cache = null;
    if (e.key === SESSION_KEY) sessionCache = undefined;
    cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useDB(): DB {
  return useSyncExternalStore(subscribe, getDB, () => SEED);
}

/* ---------- Session (who is signed in on this browser) ---------- */

function readSession(): string | null {
  if (typeof window === "undefined") return null;
  if (sessionCache !== undefined) return sessionCache;
  sessionCache = window.localStorage.getItem(SESSION_KEY) ?? window.sessionStorage.getItem(SESSION_KEY);
  return sessionCache;
}

export function useSessionUser(): User | null {
  const db = useDB();
  const id = useSyncExternalStore(subscribe, readSession, () => null);
  if (!id) return null;
  return db.users.find((u) => u.id === id) ?? null;
}

export type LoginResult = { ok: true; user: User } | { ok: false; error: string };

export function login(identifier: string, password: string, role: "admin" | "student", remember: boolean): LoginResult {
  const db = load();
  const idf = identifier.trim().toLowerCase();
  const user = db.users.find(
    (u) => u.role === role && (u.email.toLowerCase() === idf || u.username.toLowerCase() === idf),
  );
  if (!user || user.password !== password) return { ok: false, error: "Incorrect login details. Please check and try again." };
  if (user.role === "student") {
    const student = db.students.find((s) => s.id === user.studentId);
    if (!student) return { ok: false, error: "This student record no longer exists." };
    if (student.accountStatus !== "Active")
      return { ok: false, error: `Your account is ${student.accountStatus.toLowerCase()}. Please contact the office.` };
  }
  window.localStorage.removeItem(SESSION_KEY);
  window.sessionStorage.removeItem(SESSION_KEY);
  (remember ? window.localStorage : window.sessionStorage).setItem(SESSION_KEY, user.id);
  sessionCache = user.id;
  emit();
  return { ok: true, user };
}

export function logout() {
  window.localStorage.removeItem(SESSION_KEY);
  window.sessionStorage.removeItem(SESSION_KEY);
  sessionCache = null;
  emit();
}

export function uid(): string {
  return crypto.randomUUID();
}

export function logAudit(db: DB, actor: string, action: string, detail: string) {
  db.audit.unshift({ id: uid(), at: new Date().toISOString(), actor, action, detail });
  if (db.audit.length > 300) db.audit.length = 300;
}

export const MAX_FILE_BYTES = 1024 * 1024;

export function readFile(file: File): Promise<{ name: string; data: string; size: number }> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_FILE_BYTES) {
      reject(new Error(`"${file.name}" is larger than 1 MB. Files are kept in this browser, so please use a smaller file or a link.`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, data: String(reader.result), size: file.size });
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.readAsDataURL(file);
  });
}
