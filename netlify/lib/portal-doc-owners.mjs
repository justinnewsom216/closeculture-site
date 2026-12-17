// Private client pages live under /portal/docs/<client-folder>/.
// Only the emails listed for a folder (and admins) can open that folder's pages.
// A folder that isn't listed here can only be opened by admins.
export const DOC_OWNERS = {
  "brittany-marroquin": ["brittany@explainedcs.com"],
  // TEMPORARY live-test folders (admins are not let through these two). Removed after the test.
  "zz-lock-test-not-yours": ["nobody@example.com"],
  "zz-lock-test-yours": ["justin@closeculture.io"],
};

export function canOpenDoc(path, email, isAdmin) {
  const parts = path.split("/");
  if (parts[1] !== "portal" || parts[2] !== "docs") return true;
  const folder = parts[3] || "";
  if (isAdmin && !folder.startsWith("zz-lock-test-")) return true;
  const owners = DOC_OWNERS[folder] || [];
  return !!email && owners.map((x) => x.toLowerCase()).includes(String(email).toLowerCase());
}
