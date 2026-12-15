import type { StudentIdentity } from "./types";

const KEY = "component-workshop-student";

export function loadIdentity(): StudentIdentity | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as StudentIdentity;
    if (!data.classCode || !data.seat || !data.name) return null;
    return data;
  } catch {
    return null;
  }
}

export function saveIdentity(identity: StudentIdentity): void {
  window.localStorage.setItem(KEY, JSON.stringify(identity));
}

export function clearIdentity(): void {
  window.localStorage.removeItem(KEY);
}
