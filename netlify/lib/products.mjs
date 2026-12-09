// One entry per paid course. "guarded" turns the login on for that course.
export const PRODUCTS = {
  oa: {
    name: "Offer Activation",
    slug: "offer-activation",
    accessPath: "/access/oa-b3c12078b2/",
    paymentLinks: ["plink_1UiG9aKmLhM0o5Aa47zcG2P7"],
    buyerTag: "buyer-offer-activation",
    guarded: true,
  },
  ptp: {
    name: "Pitch to Paid",
    slug: "pitch-to-paid",
    accessPath: "/access/ptp-a2de8ddf49/",
    paymentLinks: ["plink_1UiTsEKmLhM0o5AaCMC6EpzN"],
    buyerTag: "buyer-pitch-to-paid",
    guarded: false,
  },
  fu: {
    name: "Follow-Up and Recovery",
    slug: "follow-up-and-recovery",
    accessPath: "/access/fu-d88f5ca02c/",
    paymentLinks: ["plink_1UiP6KKmLhM0o5AamlpQsHgS"],
    buyerTag: "buyer-follow-up-and-recovery",
    guarded: false,
  },
  lrr: {
    name: "Land the Right Role",
    slug: "land-the-right-role",
    accessPath: "/access/lrr-4f929cd077/",
    paymentLinks: ["plink_1UiPAEKmLhM0o5AaFOweYWW7"],
    buyerTag: "buyer-land-the-right-role",
    guarded: false,
  },
  iim: {
    name: "Is It Me or the Offer?",
    slug: "is-it-me",
    accessPath: "/access/iim-a9ff32f05f/",
    paymentLinks: ["plink_1UiPDsKmLhM0o5AaAqm9rc53"],
    buyerTag: "buyer-is-it-me",
    guarded: false,
  },
  cp: {
    name: "the Close Culture coaching portal",
    slug: "coaching-portal",
    accessPath: "/portal/",
    paymentLinks: [],
    buyerTag: "portal-client",
    guarded: true,
  },
  stc: {
    name: "Setter to Closer",
    slug: "setter-to-closer",
    accessPath: "/access/stc-2fc0ad56e3/",
    paymentLinks: ["plink_1UiPDtKmLhM0o5Aa4rHHHjEu"],
    buyerTag: "buyer-setter-to-closer",
    guarded: false,
  },
};

export function productForPath(pathname) {
  for (const [key, p] of Object.entries(PRODUCTS)) {
    const base = p.accessPath.replace(/\/$/, "");
    if (pathname === base || pathname.startsWith(base + "/")) return key;
  }
  return null;
}

// Emails that can open /portal/admin/. Set ADMIN_EMAILS in Netlify (comma separated) to change.
export function adminEmails(get) {
  const v = (get && get("ADMIN_EMAILS")) || "justin@closeculture.io";
  return v.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
}
