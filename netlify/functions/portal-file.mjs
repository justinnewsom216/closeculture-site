// Serves a file posted to a coaching room. Only that client and admins can open it.
import { getJSON } from "../lib/store.mjs";
import { getSession } from "../lib/session.mjs";
import { adminEmails } from "../lib/products.mjs";

export default async (req) => {
  const s = await getSession(req);
  if (!s || !s.p.includes("cp")) return new Response("Sign in to open this file.", { status: 401 });
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!/^[a-z0-9]{8,40}$/.test(id)) return new Response("Not found", { status: 404 });
  const f = await getJSON("portal:file:" + id);
  if (!f || f.deleted || !f.data) return new Response("Not found", { status: 404 });
  const isAdmin = adminEmails((k) => process.env[k]).includes(s.e);
  if (!isAdmin && f.owner !== s.e) return new Response("Not found", { status: 404 });
  const bin = Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0));
  const safeName = f.name.replace(/[^\w.\- ]+/g, "_");
  const inline = /^(application\/pdf|image\/)/.test(f.type);
  return new Response(bin, {
    status: 200,
    headers: {
      "Content-Type": f.type,
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
};

export const config = { path: "/api/portal/file" };
