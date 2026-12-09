// Shared helpers for the coaching portal.
import { getJSON, setJSON } from "./store.mjs";

export async function touchClient(email) {
  const k = "portal:user:" + email;
  const rec = (await getJSON(k)) || { email, done: {}, firstSeen: Date.now() };
  rec.lastSeen = Date.now();
  const idx = (await getJSON("portal:clients")) || [];
  if (!idx.includes(email)) { idx.push(email); await setJSON("portal:clients", idx); }
  return rec;
}
