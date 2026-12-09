// Step 1 of sign-in: the buyer types their email. If it bought the course, they get a one-time sign-in link.
import { PRODUCTS } from "../lib/products.mjs";
import { sign, randomId } from "../lib/token.mjs";
import { cfg, stripePurchased, ghlHasTag, ghlContact, ghlSendEmail, ghlFindContact } from "../lib/services.mjs";
import { tracksFromTags } from "../lib/portal.mjs";
import { json, normEmail, validEmail, limited } from "../lib/session.mjs";
import { setJSON } from "../lib/store.mjs";

const SENT = { ok: true, message: "If that email bought this course, a sign-in link is on its way. Check your inbox and spam folder." };

const SENT_CP = { ok: true, message: "If that email has portal access, a sign-in link is on its way. Check your inbox and spam folder." };

export default async (req, context) => {
  if (req.method !== "POST") return json({ ok: false }, 405);
  let body = {};
  try { body = await req.json(); } catch { return json({ ok: false, message: "Something went wrong. Try again." }, 400); }
  const email = normEmail(body.email);
  const key = String(body.p || "");
  if (!PRODUCTS[key]) return json({ ok: false, message: "That course link isn't right. Open the course from your purchase page." }, 400);
  if (!validEmail(email)) return json({ ok: false, message: "Enter the email you used at checkout." }, 400);

  if ((await limited("ip:" + (context.ip || "x"), 20)) || (await limited("email:" + email, 5))) {
    return json({ ok: false, message: "Too many tries. Wait an hour, or email justin@closeculture.io for help." }, 429);
  }

  try {
    const p = PRODUCTS[key];
    let buyer = await stripePurchased(email, key);
    if (!buyer && (await ghlHasTag(email, p.buyerTag))) buyer = { name: "" };
    if (!buyer) return json(key === "cp" ? SENT_CP : SENT);

    const contact = await ghlContact(email, buyer.name);
    if (!contact) throw new Error("no contact");
    if (key === "cp") {
      const nm = [contact.firstName, contact.lastName].filter(Boolean).join(" ").trim() || String(contact.contactName || "").trim();
      if (nm) await setJSON("portal:name:" + email, nm.slice(0, 80));
    }
    const tp = { e: email, p: key, n: randomId(), x: Math.floor(Date.now() / 1000) + 20 * 60 };
    if (key === "cp") tp.t = tracksFromTags(((await ghlFindContact(email)) || contact).tags);
    const token = await sign(tp, await cfg.secret());
    const origin = new URL(req.url).origin;
    const base = /^https:\/\/((www\.)?closeculture\.io|[a-z0-9-]+--closeculture\.netlify\.app)$/.test(origin) ? origin : cfg.site();
    const link = `${base}/api/login/finish?t=${encodeURIComponent(token)}`;
    await ghlSendEmail(contact.id, `Your sign-in link for ${p.name}`, emailHtml(p.name, link));
    return json(key === "cp" ? SENT_CP : SENT);
  } catch (e) {
    console.error("login-start", e.message);
    return json({ ok: false, message: "We couldn't send the link just now. Try again in a minute, or email justin@closeculture.io." }, 502);
  }
};

function emailHtml(course, link) {
  return `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;color:#0B0B0B">
<p style="font-size:12px;letter-spacing:.14em;font-weight:800">CLOSE CULTURE</p>
<h1 style="font-size:24px;font-weight:900;text-transform:uppercase;margin:16px 0 8px">Your sign-in link</h1>
<p style="font-size:16px;line-height:1.6;color:#3A3A3A">Tap the button to open ${course}. The link works once and expires in 20 minutes.</p>
<p style="margin:24px 0"><a href="${link}" style="background:#C76B2B;color:#ffffff;text-decoration:none;font-weight:700;padding:14px 22px;border-radius:999px;display:inline-block">Open ${course}</a></p>
<p style="font-size:14px;line-height:1.6;color:#6B6B6B">Didn't ask for this? You can ignore this email. Questions: justin@closeculture.io</p>
</div>`;
}

export const config = { path: "/api/login/start" };
