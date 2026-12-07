import { getSession, json } from "../lib/session.mjs";

export default async (req) => {
  const s = await getSession(req);
  if (!s) return json({ signedIn: false }, 401);
  return json({ signedIn: true, email: s.e, products: s.p });
};

export const config = { path: "/api/me" };
