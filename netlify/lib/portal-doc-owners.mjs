// Private client pages live under /portal/docs/<client-folder>/.
// Only the emails listed for a folder (and admins) can open that folder's pages.
// A folder that isn't listed here can only be opened by admins.
export const DOC_OWNERS = {
  "brittany-marroquin": ["brittany@explainedcs.com"],
  "tyron-warne": ["tyronwarne@gmail.com"],
};

export function canOpenDoc(path, email, isAdmin) {
  const parts = path.split("/");
  if (parts[1] !== "portal" || parts[2] !== "docs") return true;
  if (isAdmin) return true;
  const folder = parts[3] || "";
  const owners = DOC_OWNERS[folder] || [];
  return !!email && owners.map((x) => x.toLowerCase()).includes(String(email).toLowerCase());
}
