// Shared helpers for the coaching portal.
import { getJSON, setJSON } from "./store.mjs";

export async function touchClient(email) {
  const k = "portal:user:" + email;
  const rec = (await getJSON(k)) || { email, done: {}, firstSeen: Date.now() };
  rec.lastSeen = Date.now();
  if (!rec.nameSet) {
    const n = await getJSON("portal:name:" + email);
    if (n) rec.name = n;
  }
  const idx = (await getJSON("portal:clients")) || [];
  if (!idx.includes(email)) { idx.push(email); await setJSON("portal:clients", idx); }
  return rec;
}

// ---------- client data ----------
export const LIMITS = { text: 1500, long: 4000, title: 120, link: 500, list: 300 };

export function clean(v, max) {
  return String(v == null ? "" : v).replace(/\r\n/g, "\n").trim().slice(0, max);
}
export function cleanLink(v) {
  const s = clean(v, LIMITS.link);
  if (!s) return "";
  try { const u = new URL(s); return u.protocol === "https:" ? u.toString() : null; } catch { return null; }
}
export function num(v, max = 10000000) {
  if (v === "" || v == null) return null;
  const n = Number(String(v).replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 100) / 100 : undefined;
}
export function weekOf(d = new Date()) {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = x.getUTCDay() || 7;
  x.setUTCDate(x.getUTCDate() - day + 1);
  return x.toISOString().slice(0, 10);
}
export function rid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

const EMPTY = () => ({ checkins: [], numbers: {}, calls: [], room: [], actions: [], nextCall: null });

export async function loadData(email) {
  const d = (await getJSON("portal:data:" + email)) || {};
  return { ...EMPTY(), ...d };
}
export async function saveData(email, d) {
  await setJSON("portal:data:" + email, d);
}
