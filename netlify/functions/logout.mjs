export default async () => {
  const headers = new Headers({ Location: "/login/?signedout=1", "Cache-Control": "no-store" });
  headers.append("Set-Cookie", "cc_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax");
  return new Response(null, { status: 302, headers });
};
export const config = { path: "/api/logout" };
