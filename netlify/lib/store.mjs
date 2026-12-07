// Small key-value store on Netlify Blobs. Falls back to memory when run outside Netlify (local tests).
let mem = null;
async function store() {
  try {
    const { getStore } = await import("@netlify/blobs");
    return getStore({ name: "course-access", consistency: "strong" });
  } catch {
    mem = mem || new Map();
    return {
      get: async (k, o) => (mem.has(k) ? (o && o.type === "json" ? JSON.parse(mem.get(k)) : mem.get(k)) : null),
      setJSON: async (k, v) => { mem.set(k, JSON.stringify(v)); },
      set: async (k, v) => { mem.set(k, v); },
    };
  }
}
export async function getJSON(k) {
  const s = await store();
  try { return await s.get(k, { type: "json" }); } catch { return null; }
}
export async function setJSON(k, v) {
  const s = await store();
  await s.setJSON(k, v);
}
