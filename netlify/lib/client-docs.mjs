import { DOC_OWNERS } from "./portal-doc-owners.mjs";

// One place for each private client's plan and documents. Read by:
// - tools/build-client-docs.mjs, which writes the client's Start Here page from `checklist`
// - netlify/functions/portal-data.mjs, which sends it to Home, My Plan, Offer, My Documents and Call Reviews
// - netlify/edge-functions/guard.js, which adds the portal header and the Back/Next buttons to the client's pages
// Start Here's checklist is the client's one to-do list. Its ticks save to the client's account.
//
// Folder names match DOC_OWNERS in portal-doc-owners.mjs. File paths are under /portal/docs/<folder>/files/,
// which only that client and admins can open.

const B = "/portal/docs/brittany-marroquin";
const F = B + "/files";

export const CLIENT_DOCS = {
  "brittany-marroquin": {
    name: "Brittany Marroquin",
    // Used when no next call has been saved from the admin page.
    nextCall: { at: "2026-12-22T22:00:00.000Z", link: "https://meet.google.com/zjy-uykg-avk", note: "Weekly, Tuesdays 5:00 to 6:00 PM ET" },
    // Shown under "New from Justin" on Home, newest first, with anything Justin posts or replies from the admin page.
    updates: [
      { at: "2026-12-17T23:00:00.000Z", title: "Your portal has a new layout", text: "Your plan, your documents and your call reviews each have their own tab now. Start Here is your one to-do list, and your ticks and answers save to your account.", href: B + "/start-here/" },
    ],
    // Every page and file. tab: which portal tab it lives in (plan, offer, docs, calls). group: its heading inside My Documents.
    // check ties a document to a Start Here item, so it shows Done when that item is ticked.
    docs: [
      { id: "start-here", tab: "plan", kind: "page", title: "Start Here", text: "Your checklist, in order. Your one list of what to do next.", href: B + "/start-here/", check: "start-here" },
      { id: "coaching-doc", tab: "plan", kind: "page", title: "Your Coaching Doc", text: "What we worked on, your focus, and the plan for our next session.", href: B + "/coaching-doc/", check: "coaching-doc" },
      { id: "training-plan", tab: "plan", kind: "page", title: "Your Training Plan", text: "Your practice items, pitch homework and offer assignment, with a box for each.", href: B + "/training-plan/", check: "training-plan-1-4" },
      { id: "offer-build", tab: "offer", kind: "file", title: "Offer Build", text: "Your three offers: who they're for, what's in them, and how pricing works.", pdf: F + "/offer-build.pdf", word: F + "/offer-build.docx", check: "offer-build-deck" },
      { id: "pitch-deck", tab: "offer", kind: "file", title: "Pitch Deck", text: "The deck in your brand. It follows discovery, and the script sets the order.", pdf: F + "/pitch-deck.pdf", check: "offer-build-deck" },
      { id: "pitch-section-guide", tab: "offer", kind: "page", title: "Pitch Section Guide", text: "Your pitch, section by section, with what you fill in for each founder.", href: B + "/pitch-section-guide/", check: "pitch-guide" },
      { id: "training-script", tab: "offer", kind: "file", title: "Training Script", text: "Your full script, with both pitch versions. Keep it as your reference on calls.", pdf: F + "/training-script.pdf", check: "pitch-guide" },
      { id: "proposal", tab: "offer", kind: "file", title: "Founder Proposal Template", text: "Make a copy after each discovery call and fill in the brackets.", pdf: F + "/founder-proposal-template.pdf", word: F + "/founder-proposal-template.docx", check: "proposal" },
      { id: "written-pitch", tab: "docs", group: "Pitch practice", kind: "file", title: "Written Pitch Exercise", text: "Write your three practice pitches, then send them to Justin.", pdf: F + "/written-pitch-exercise.pdf", word: F + "/written-pitch-exercise.docx", check: "written-pitch" },
      { id: "testimonial-kit", tab: "docs", group: "Proof", kind: "file", title: "Testimonial Request Kit", text: "The asks to send the CSMs you trained.", pdf: F + "/testimonial-request-kit.pdf", check: "testimonial-asks" },
      { id: "csm-results", tab: "docs", group: "Proof", kind: "file", title: "CSM Results Template", text: "One results page for each CSM you trained.", pdf: F + "/csm-results-template.pdf", word: F + "/csm-results-template.docx", check: "proof" },
      { id: "proof-portfolio", tab: "docs", group: "Proof", kind: "file", title: "Proof Portfolio Prompt", text: "Turns your screenshots and results into a proof portfolio.", pdf: F + "/proof-portfolio-prompt.pdf", check: "proof" },
      { id: "outreach", tab: "docs", group: "Outreach", kind: "file", title: "Outreach Plan Outline", text: "Read it and fill in what you can. The full plan comes from Justin around Dec 29 or 30.", pdf: F + "/outreach-plan-outline.pdf", word: F + "/outreach-plan-outline.docx", check: "outreach" },
      { id: "review-dec7", tab: "calls", kind: "page", title: "Call review: Creator Pathway, Dec 7", text: "Score 64% on the parts graded. Top fix: ask for the decision right after the price.", href: B + "/call-review-2026-12-07-creator-pathway/", check: "review-dec7", score: "64%" },
      { id: "review-dec14", tab: "calls", kind: "page", title: "Call review: Giulia, Dec 14", text: "Score 54% on the parts graded. Top fix: size the outcome and find why it matters.", href: B + "/call-review-2026-12-14-giulia/", check: "review-dec14", score: "54%" },
    ],
    // Pages in the order the Back/Next buttons follow. tab: which portal tab is lit on that page.
    pages: [
      { slug: "start-here", title: "Start Here", tab: "plan" },
      { slug: "coaching-doc", title: "Your Coaching Doc", tab: "plan" },
      { slug: "call-review-2026-12-07-creator-pathway", title: "Call review: Creator Pathway", tab: "calls" },
      { slug: "call-review-2026-12-14-giulia", title: "Call review: Giulia", tab: "calls" },
      { slug: "training-plan", title: "Your Training Plan", tab: "plan" },
      { slug: "pitch-section-guide", title: "Pitch Section Guide", tab: "offer" },
    ],
    // Start Here. due: the date it's due (ET) for sorting and "Due this week". dueText: what she reads.
    checklist: [
      { id: "start-here", title: "Start Here", where: "This page", what: "Read it once, then work down the list.", due: "2026-12-18", dueText: "Fri Dec 18", open: [["This page", B + "/start-here/"]], fixed: true },
      { id: "coaching-doc", title: "Your Coaching Doc", where: "Portal page", what: "Read it once, and answer the three questions near the bottom. Come back to it between sessions.", due: "2026-12-18", dueText: "Fri Dec 18", open: [["Open your Coaching Doc", B + "/coaching-doc/"]] },
      { id: "review-dec7", title: "Call review, Creator Pathway, Dec 7", where: "Portal page", what: "Watch the call, read the review, then tick each of the three fixes and write what you'll do differently.", due: "2026-12-18", dueText: "Fri Dec 18", open: [["Open the review", B + "/call-review-2026-12-07-creator-pathway/"]] },
      { id: "review-dec14", title: "Call review, Giulia, Dec 14", where: "Portal page", what: "Same as above. Read the call reviews for the fixes, not the dates in them.", due: "2026-12-18", dueText: "Fri Dec 18", open: [["Open the review", B + "/call-review-2026-12-14-giulia/"]] },
      { id: "training-plan-1-4", title: "Training Plan, items 1 to 4", where: "Portal page", what: "Do the writing work in items 1 to 4, in the boxes under each one.", due: "2026-12-20", dueText: "Sun Dec 20", open: [["Open your Training Plan", B + "/training-plan/"]] },
      { id: "discovery-recordings", title: "Your two discovery recordings", where: "Portal page (your Coaching Doc)", what: "Record yourself running discovery out loud, from the start through the numbers, twice. Write down the order you used and any question you skipped.", due: "2026-12-20", dueText: "Sun Dec 20", open: [["Open the boxes in your Coaching Doc", B + "/coaching-doc/#box-homework-run-1"]] },
      { id: "pitch-guide", title: "Pitch Section Guide, and both pitch versions", where: "Portal page, plus your Training Script", what: "Read the guide once, then practice both pitch versions out loud from your Training Script: \"Established, or tried before\" and \"Starting from zero.\" Keep your full Script as your reference on calls.", due: "2026-12-21", dueText: "Mon Dec 21 by 12 PM ET", open: [["Open the Pitch Section Guide", B + "/pitch-section-guide/"], ["Training Script (PDF)", F + "/training-script.pdf"]] },
      { id: "written-pitch", title: "Written Pitch Exercise", where: "Document", what: "Write all three practice pitches and send them to me.", due: "2026-12-20", dueText: "Sun Dec 20", open: [["Open the PDF", F + "/written-pitch-exercise.pdf"], ["Word file to fill in", F + "/written-pitch-exercise.docx"]], send: true },
      { id: "pitch-homework", title: "Pitch homework, 8 items", where: "Portal page (your Training Plan)", what: "Fill in the eight items. They give you what goes in the blanks of your pitch.", due: "2026-12-21", dueText: "Mon Dec 21 by 12 PM ET", open: [["Open the pitch homework", B + "/training-plan/#check-pitch-hw-1"]] },
      { id: "no-brainer", title: "Make your offers a no-brainer, assignment items 6 to 12", where: "Portal page (your Training Plan)", what: "Answer the seven assignment items in the boxes.", due: "2026-12-21", dueText: "Mon Dec 21 by 12 PM ET", open: [["Open the assignment", B + "/training-plan/#check-no-brainer-6"]] },
      { id: "offer-build-deck", title: "Your Offer Build and Pitch Deck", where: "Documents", what: "Read the Offer Build and answer the four questions for you in section 10. Look through the deck and send me your notes. The deck follows discovery, and the script sets the order.", due: "2026-12-20", dueText: "Sun Dec 20", open: [["Offer Build (PDF)", F + "/offer-build.pdf"], ["Pitch Deck (PDF)", F + "/pitch-deck.pdf"]], send: true },
      { id: "testimonial-asks", title: "Testimonial asks", where: "Document (your Testimonial Request Kit)", what: "Send the asks to all 11 CSMs you trained. Goal: at least 8 back, at least 3 on video.", due: "2026-12-18", dueText: "Fri Dec 18", open: [["Testimonial Request Kit (PDF)", F + "/testimonial-request-kit.pdf"]] },
      { id: "proof", title: "Your proof", where: "Documents, plus no-brainer items 1 to 5 on your Training Plan", what: "Collect the testimonials that come back, fill in one CSM results page per CSM, pull clips and take build snapshots, then gather screenshots and run the Proof Portfolio Prompt. Skip the proposal prompt at the end of the Proof Portfolio Prompt, and use your Founder Proposal Template instead.", due: "2027-01-04", dueText: "Mon Jan 4", open: [["Testimonial Request Kit", F + "/testimonial-request-kit.pdf"], ["CSM Results Template", F + "/csm-results-template.pdf"], ["Proof Portfolio Prompt", F + "/proof-portfolio-prompt.pdf"]], send: true },
      { id: "proposal", title: "Founder Proposal Template", where: "Document", what: "Read the note for you at the top. After each discovery call, make a copy and fill in the brackets with that founder's words and numbers. Send me your first one before it goes to a founder.", due: "", dueText: "When you have a discovery call", open: [["Open the PDF", F + "/founder-proposal-template.pdf"], ["Word file to copy", F + "/founder-proposal-template.docx"]], send: true },
      { id: "outreach", title: "Outreach Plan Outline", where: "Document", what: "Read it and fill in what you can. The full plan comes from me around Dec 29 or 30.", due: "", dueText: "Nothing due from you", open: [["Open the PDF", F + "/outreach-plan-outline.pdf"], ["Word file to fill in", F + "/outreach-plan-outline.docx"]] },
    ],
  },
  "tyron-warne": {
    name: "Tyron Warne",
    track: "rep",
    nextCall: { at: "2026-12-22T17:00:00.000Z", link: "https://meet.google.com/vfo-cbaj-bbv", note: "Tuesdays and Fridays, 12:00 to 1:00 PM ET" },
    updates: [],
    docs: [],
    pages: [],
    checklist: [],
  },
};

// The client folder for an email, or null.
export function clientFolderFor(email) {
  const e = String(email || "").toLowerCase();
  for (const [folder, owners] of Object.entries(DOC_OWNERS)) if (owners.map((x) => x.toLowerCase()).includes(e)) return folder;
  return null;
}
// The pages a client's documents can save answers on: "<slug>".
export function pageSlugs(folder) {
  const c = CLIENT_DOCS[folder];
  return c ? c.pages.map((p) => p.slug) : [];
}
