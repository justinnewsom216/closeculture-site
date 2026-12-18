// Shared helpers for the coaching portal.
import { getJSON, setJSON } from "./store.mjs";
import { ghlFindContact, ghlSendEmail } from "./services.mjs";
import { adminEmails } from "./products.mjs";

// Which course tracks a client gets, from their HighLevel tags.
// portal-rep -> rep courses, portal-founder -> founder courses. No track tag means rep.
export function tracksFromTags(tags) {
  const t = (tags || []).map((x) => String(x).toLowerCase());
  const out = [];
  if (t.includes("portal-rep")) out.push("rep");
  if (t.includes("portal-founder")) out.push("founder");
  return out.length ? out : ["rep"];
}
export function sessionTracks(s) {
  return s && Array.isArray(s.t) && s.t.length ? s.t : ["rep"];
}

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

const EMPTY = () => ({ checkins: [], numbers: {}, calls: [], room: [], actions: [], nextCall: null, docs: {} });

export async function loadData(email) {
  const d = (await getJSON("portal:data:" + email)) || {};
  return { ...EMPTY(), ...d };
}
export async function saveData(email, d) {
  await setJSON("portal:data:" + email, d);
}

// ---------- files clients and admins attach ----------
export const MAX_FILE = 4 * 1024 * 1024;
const FILE_TYPES = /^(application\/pdf|image\/(png|jpe?g|gif|webp)|text\/plain|text\/csv|application\/(msword|vnd\.openxmlformats-officedocument\.[a-z.]+|vnd\.ms-excel|vnd\.ms-powerpoint))$/;
const FILE_EXT = /\.(pdf|png|jpe?g|gif|webp|txt|csv|docx?|xlsx?|pptx?)$/i;
// Saves an uploaded file for one client. Returns { file } or { error }.
export async function saveUpload(owner, f) {
  if (!f || !f.data) return { file: null };
  const name = clean(f.name, 120) || "file";
  const type = String(f.type || "application/octet-stream").slice(0, 100);
  if (!FILE_TYPES.test(type) && !FILE_EXT.test(name)) return { error: "That file type isn't supported. Use PDF, Word, Excel, PowerPoint, an image or a text file." };
  const data = String(f.data);
  if (!/^[A-Za-z0-9+/=]+$/.test(data)) return { error: "That file didn't upload correctly. Try again." };
  const size = Math.floor((data.length * 3) / 4);
  if (size > MAX_FILE) return { error: "That file is over 4 MB. Share it as a Google Drive link instead." };
  const id = rid() + rid();
  await setJSON("portal:file:" + id, { owner, name, type, size, data, at: Date.now() });
  return { file: { id, name, type, size } };
}

// ---------- email to Justin when a client does something ----------
export async function notifyCoach(clientName, what, detail, link) {
  try {
    const to = adminEmails((k) => process.env[k])[0];
    const c = await ghlFindContact(to);
    if (!c || !c.id) return;
    const esc = (s) => String(s || "").replace(/[&<>"]/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[x]);
    const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;color:#0B0B0B">
<p style="font-size:12px;letter-spacing:.14em;font-weight:800">CLOSE CULTURE PORTAL</p>
<p style="font-size:18px;font-weight:800;margin:12px 0 6px">${esc(clientName)} ${esc(what)}</p>
${detail ? `<p style="font-size:15px;line-height:1.6;color:#3A3A3A;white-space:pre-wrap">${esc(detail)}</p>` : ""}
<p style="margin:20px 0"><a href="${esc(link)}" style="background:#C76B2B;color:#0B0B0B;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:999px;display:inline-block">Open their admin page</a></p></div>`;
    await ghlSendEmail(c.id, `${clientName} ${what}`, html);
  } catch (e) {
    console.error("notifyCoach", e.message);
  }
}
