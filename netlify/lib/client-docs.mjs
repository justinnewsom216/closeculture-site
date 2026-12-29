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
const T = "/portal/docs/tyron-warne";
const TF = T + "/files";
const F = B + "/files";

export const CLIENT_DOCS = {
  "brittany-marroquin": {
    name: "Brittany Marroquin",
    // Used when no next call has been saved from the admin page.
    nextCall: { at: "2026-12-22T22:00:00.000Z", link: "https://meet.google.com/zjy-uykg-avk", note: "Weekly, Tuesdays 5:00 to 6:00 PM ET" },
    // The card at the top of Home, and the "For today's session" label on My Plan. Both show only on this date (ET).
    session: {
      date: "2026-12-22", title: "Today's session: Tue Dec 22, 5:00 PM ET", docs: ["founder-audit-map", "audit-pitch-worksheet"],
      line: ["Start with ", ["How to Think Like a Business Consultant", B + "/founder-audit-map/"], ", then your ", ["Pitch Section Guide", B + "/pitch-section-guide/"], "."],
    },
    // Home, below the action items: what each place in the portal holds.
    guide: [
      ["Start Here", B + "/start-here/", "your master to-do list"],
      ["My Plan", "/portal/plan/", "your coaching doc, training plan, and active guides"],
      ["Offer", "/portal/offer/", "what you sell from"],
      ["My Documents", "/portal/documents/", "worksheets and templates"],
      ["Call Reviews", "/portal/calls/", "graded sales calls"],
      ["Check-in and Numbers", "/portal/checkin/", "weekly check-in"],
    ],
    // Loom videos. Paste a Loom share link between the quotes after url and it shows at the top of that page.
    // An empty url shows nothing. "tour" is on Home and at the top of Start Here. The rest match a page or document id.
    looms: {
      "tour": [{ title: "Watch first: 3-minute portal tour", url: "" }],
      "coaching-doc": [{ title: "Watch first: your Coaching Doc", url: "" }],
      "training-plan": [{ title: "Watch first: your Training Plan", url: "" }],
      "founder-audit-map": [{ title: "Watch first: How to Think Like a Business Consultant", url: "" }],
      "pitch-section-guide": [{ title: "Watch first: your Pitch Section Guide", url: "" }],
      "offer-build": [{ title: "Watch first: your Offer Build", url: "" }],
      "written-pitch": [{ title: "Watch first: your Written Pitch Exercise", url: "" }],
      // Add another line to a call review for each extra feedback video.
      "call-review-2026-12-07-creator-pathway": [
        { title: "Coaching feedback 1", url: "" },
        { title: "Coaching feedback 2", url: "" },
        { title: "Coaching feedback 3", url: "" },
      ],
      "call-review-2026-12-14-giulia": [
        { title: "Coaching feedback 1", url: "" },
        { title: "Coaching feedback 2", url: "" },
        { title: "Coaching feedback 3", url: "" },
      ],
    },
    // The "Open Sales Script" button on Home jumps to a heading on the Offer tab here, so she can pick the script for the call.
    // Then the headings on the Offer tab (document ids, in order). Anything else on the Offer tab shows under "More for your offer".
    salesScriptLink: "/portal/offer/#sales-scripts",
    offerSections: [
      { title: "Sales Scripts", id: "sales-scripts", docs: ["discovery-script", "pitch-script-darius", "pitch-script-general", "how-your-pitch-works", "training-script", "pitch-section-guide", "written-pitch"] },
      { title: "From Our December 29 Call", id: "dec-29", docs: ["darius-presentation", "offers-and-pricing", "capacity-team-referrals-csm-pipeline"] },
      { title: "Offer & Pitch Assets", docs: ["offer-build", "pitch-deck", "proposal"] },
    ],
    // My Documents: leave out the list of everything in the other tabs.
    hideIndex: true,
    // Items still open from before this week move below this week's, under their own heading.
    groupPastDue: true,
    // until: after that date (ET), laterTitle and laterText show instead.
    // Shown under "New from Justin" on Home, newest first, with anything Justin posts or replies from the admin page.
    updates: [
      { at: "2026-12-22T20:27:00.000Z", title: "New today: How to Think Like a Business Consultant.", text: "Start there before our call.", href: B + "/founder-audit-map/", until: "2026-12-22", laterTitle: "How to Think Like a Business Consultant", laterText: "The Founder Audit Map is on My Plan." },
    ],
    // Every page and file. tab: which portal tab it lives in (plan, offer, docs, calls). group: its heading inside My Documents.
    // check ties a document to a Start Here item, so it shows Done when that item is ticked.
    docs: [
      { id: "start-here", tab: "plan", kind: "page", title: "Start Here", text: "Your checklist, in order. Your one list of what to do next.", href: B + "/start-here/", check: "start-here" },
      { id: "coaching-recap-dec29", tab: "plan", kind: "page", title: "Coaching Recap: Tuesday, December 29", text: "What we worked on, what we decided, and what's next", href: B + "/coaching-recap-2026-12-29/" },
      { id: "founder-audit-map", tab: "plan", kind: "page", title: "How to Think Like a Business Consultant", text: "The Founder Audit Map: how a founder's business fits together, and what to look for in it.", href: B + "/founder-audit-map/", check: "founder-audit-map" },
      { id: "audit-pitch-worksheet", tab: "plan", kind: "page", title: "Dialing In Your Audit, Operator Standard, and Pitch", text: "Your worksheet: six sections with a box for each question. Your answers save as you type.", href: B + "/audit-pitch-worksheet/" },
      { id: "coaching-doc", tab: "plan", kind: "page", title: "Your Coaching Doc", text: "What we worked on, your focus, and the plan for our next session.", href: B + "/coaching-doc/", check: "coaching-doc" },
      { id: "training-plan", tab: "plan", kind: "page", title: "Your Training Plan", text: "Your practice items, pitch homework and offer assignment, with a box for each.", href: B + "/training-plan/", check: "training-plan-1-4" },
      { id: "offer-build", tab: "offer", kind: "file", title: "Offer Build", text: "Your three offers: who they're for, what's in them, and how pricing works.", pdf: F + "/offer-build.pdf", word: F + "/offer-build.docx", check: "offer-build-deck" },
      { id: "pitch-deck", tab: "offer", kind: "file", title: "Pitch Deck", text: "The deck in your brand. It follows discovery, and the script sets the order.", pdf: F + "/pitch-deck.pdf", check: "offer-build-deck" },
      { id: "pitch-section-guide", tab: "offer", kind: "page", title: "Pitch Section Guide", text: "Your pitch, section by section, with what you fill in for each founder.", href: B + "/pitch-section-guide/", check: "pitch-guide" },
      { id: "darius-presentation", tab: "offer", kind: "page", title: "Darius Presentation", text: "The link, how to present it, and your Claude prompt", href: B + "/darius-presentation/" },
      { id: "offers-and-pricing", tab: "offer", kind: "page", title: "Your Offers and Pricing", text: "Your main offer, how to adjust the numbers, your backup offer, and the placement add-on", href: B + "/offers-and-pricing/" },
      { id: "capacity-team-referrals-csm-pipeline", tab: "offer", kind: "page", title: "Capacity, Team, Referrals and Your CSM Pipeline", text: "Where things stand and the ideas from our December 29 call", href: B + "/capacity-team-referrals-csm-pipeline/" },
      { id: "discovery-script", tab: "offer", kind: "file", title: "Discovery Script (Call 1, Book Call 2)", text: "Your questions for the first call with a founder, in order, through booking Call 2.", pdf: F + "/discovery-script.pdf" },
      { id: "pitch-script-darius", tab: "offer", kind: "file", title: "Pitch Script for Darius (Call 2)", text: "Your Call 2 script for Darius, from filling in what you missed on Monday through the close.", pdf: F + "/pitch-script-darius.pdf" },
      { id: "pitch-script-general", tab: "offer", kind: "file", title: "General Pitch Script (Call 2)", text: "Your Call 2 script for any founder. Pick three fixes from the box.", pdf: F + "/pitch-script-general.pdf" },
      { id: "how-your-pitch-works", tab: "offer", kind: "file", title: "How Your Pitch Works", text: "Why each section of the pitch is there, and how it ties together for Darius.", pdf: F + "/how-your-pitch-works.pdf" },
      { id: "training-script", tab: "offer", kind: "file", title: "Training Script", text: "Your full script, with both pitch versions. Keep it as your reference on calls.", pdf: F + "/training-script.pdf", check: "pitch-guide" },
      { id: "proposal", tab: "offer", kind: "file", title: "Founder Proposal Template", text: "Make a copy after each discovery call and fill in the brackets.", pdf: F + "/founder-proposal-template.pdf", word: F + "/founder-proposal-template.docx", check: "proposal" },
      { id: "written-pitch", tab: "docs", alsoIn: ["offer"], group: "Pitch practice", kind: "file", title: "Written Pitch Exercise", text: "Write your three practice pitches, then send them to Justin.", pdf: F + "/written-pitch-exercise.pdf", word: F + "/written-pitch-exercise.docx", check: "written-pitch" },
      { id: "testimonial-kit", tab: "docs", group: "Proof", kind: "file", title: "Testimonial Request Kit", text: "The asks to send the CSMs you trained.", pdf: F + "/testimonial-request-kit.pdf", check: "testimonial-asks" },
      { id: "csm-results", tab: "docs", group: "Proof", kind: "file", title: "CSM Results Template", text: "One results page for each CSM you trained.", pdf: F + "/csm-results-template.pdf", word: F + "/csm-results-template.docx", check: "proof" },
      { id: "proof-portfolio", tab: "docs", group: "Proof", kind: "file", title: "Proof Portfolio Prompt", text: "Turns your screenshots and results into a proof portfolio.", pdf: F + "/proof-portfolio-prompt.pdf", check: "proof" },
      { id: "outreach", tab: "docs", group: "Outreach", kind: "file", title: "Outreach Plan Outline", text: "Read it and fill in what you can. The full plan comes from Justin around Dec 29 or 30.", pdf: F + "/outreach-plan-outline.pdf", word: F + "/outreach-plan-outline.docx", check: "outreach" },
      { id: "review-dec7", tab: "calls", kind: "page", title: "Call review: Creator Pathway, Dec 7", text: "Score 64% on the parts graded. Top fix: ask for the decision right after the price.", href: B + "/call-review-2026-12-07-creator-pathway/", check: "review-dec7", score: "64%" },
      { id: "review-dec14", tab: "calls", kind: "page", title: "Call review: Giulia, Dec 14", text: "Score 54% on the parts graded. Top fix: size the outcome and find why it matters.", href: B + "/call-review-2026-12-14-giulia/", check: "review-dec14", score: "54%" },
      { id: "review-dec28", tab: "calls", kind: "file", title: "Call review: Darius, Dec 28", text: "Follow up set, 41 minutes. Focus for your next call: open Wednesday by asking why the goal matters to him and whether the current setup will get him there, before presenting the roadmap.", pdf: F + "/call-review-2026-12-28-darius.pdf", score: "81 out of 100" },
    ],
    // Pages in the order the Back/Next buttons follow. tab: which portal tab is lit on that page.
    pages: [
      { slug: "start-here", title: "Start Here", tab: "plan" },
      { slug: "coaching-recap-2026-12-29", title: "Coaching Recap: Tuesday, December 29", tab: "plan" },
      { slug: "coaching-doc", title: "Your Coaching Doc", tab: "plan" },
      { slug: "training-plan", title: "Your Training Plan", tab: "plan" },
      { slug: "founder-audit-map", title: "How to Think Like a Business Consultant", tab: "plan" },
      { slug: "audit-pitch-worksheet", title: "Your Audit and Pitch Worksheet", tab: "plan" },
      { slug: "pitch-section-guide", title: "Pitch Section Guide", tab: "offer" },
      { slug: "darius-presentation", title: "Darius Presentation", tab: "offer" },
      { slug: "offers-and-pricing", title: "Your Offers and Pricing", tab: "offer" },
      { slug: "capacity-team-referrals-csm-pipeline", title: "Capacity, Team, Referrals and Your CSM Pipeline", tab: "offer" },
      { slug: "call-review-2026-12-07-creator-pathway", title: "Call review: Creator Pathway", tab: "calls" },
      { slug: "call-review-2026-12-14-giulia", title: "Call review: Giulia", tab: "calls" },
    ],
    // Start Here. due: the date it's due (ET) for sorting and "Due this week". dueText: what she reads.
    checklist: [
      { id: "start-here", title: "Start Here", where: "This page", what: "Read it once, then work down the list.", due: "2026-12-18", dueText: "Fri Dec 18", open: [["This page", B + "/start-here/"]], fixed: true },
      { id: "founder-audit-map", title: "How to Think Like a Business Consultant", where: "Portal page", what: "Read all six parts before our Tuesday call. Bring me any questions you have.", due: "2026-12-22", dueText: "Tue Dec 22", open: [["Open How to Think Like a Business Consultant", B + "/founder-audit-map/"]] },
      { id: "pitch-guide", title: "Pitch Section Guide, and both pitch versions", where: "Portal page, plus your Training Script", what: "Read the guide once, then practice both pitch versions out loud from your Training Script: \"Established, or tried before\" and \"Starting from zero.\" Keep your full Script as your reference on calls.", due: "2026-12-21", dueText: "Mon Dec 21 by 12 PM ET", open: [["Open the Pitch Section Guide", B + "/pitch-section-guide/"], ["Training Script (PDF)", F + "/training-script.pdf"]] },
      { id: "pitch-homework", title: "Pitch homework, 8 items", where: "Portal page (your Training Plan)", what: "Fill in the eight items. They give you what goes in the blanks of your pitch.", due: "2026-12-21", dueText: "Mon Dec 21 by 12 PM ET", open: [["Open the pitch homework", B + "/training-plan/#check-pitch-hw-1"]] },
      { id: "no-brainer", title: "Make your offers a no-brainer, assignment items 6 to 12", where: "Portal page (your Training Plan)", what: "Answer the seven assignment items in the boxes.", due: "2026-12-21", dueText: "Mon Dec 21 by 12 PM ET", open: [["Open the assignment", B + "/training-plan/#check-no-brainer-6"]] },
      { id: "coaching-doc", title: "Your Coaching Doc", where: "Portal page", what: "Read it once, and answer the three questions near the bottom. Come back to it between sessions.", due: "2026-12-18", dueText: "Fri Dec 18", open: [["Open your Coaching Doc", B + "/coaching-doc/"]] },
      { id: "review-dec7", title: "Call review, Creator Pathway, Dec 7", where: "Portal page", what: "Watch the call, read the review, then tick each of the three fixes and write what you'll do differently.", due: "2026-12-18", dueText: "Fri Dec 18", open: [["Open the review", B + "/call-review-2026-12-07-creator-pathway/"]] },
      { id: "review-dec14", title: "Call review, Giulia, Dec 14", where: "Portal page", what: "Same as above. Read the call reviews for the fixes, not the dates in them.", due: "2026-12-18", dueText: "Fri Dec 18", open: [["Open the review", B + "/call-review-2026-12-14-giulia/"]] },
      { id: "testimonial-asks", title: "Testimonial asks", where: "Document (your Testimonial Request Kit)", what: "Send the asks to all 11 CSMs you trained. Goal: at least 8 back, at least 3 on video.", due: "2026-12-18", dueText: "Fri Dec 18", open: [["Testimonial Request Kit (PDF)", F + "/testimonial-request-kit.pdf"]] },
      { id: "training-plan-1-4", title: "Training Plan, items 1 to 4", where: "Portal page", what: "Do the writing work in items 1 to 4, in the boxes under each one.", due: "2026-12-20", dueText: "Sun Dec 20", open: [["Open your Training Plan", B + "/training-plan/"]] },
      { id: "discovery-recordings", title: "Your two discovery recordings", where: "Portal page (your Coaching Doc)", what: "Record yourself running discovery out loud, from the start through the numbers, twice. Write down the order you used and any question you skipped.", due: "2026-12-20", dueText: "Sun Dec 20", open: [["Open the boxes in your Coaching Doc", B + "/coaching-doc/#box-homework-run-1"]] },
      { id: "written-pitch", title: "Written Pitch Exercise", where: "Document", what: "Write all three practice pitches and send them to me.", due: "2026-12-20", dueText: "Sun Dec 20", open: [["Open the PDF", F + "/written-pitch-exercise.pdf"], ["Word file to fill in", F + "/written-pitch-exercise.docx"]], send: true },
      { id: "offer-build-deck", title: "Your Offer Build and Pitch Deck", where: "Documents", what: "Read the Offer Build and answer the four questions for you in section 10. Look through the deck and send me your notes. The deck follows discovery, and the script sets the order.", due: "2026-12-20", dueText: "Sun Dec 20", open: [["Offer Build (PDF)", F + "/offer-build.pdf"], ["Pitch Deck (PDF)", F + "/pitch-deck.pdf"]], send: true },
      { id: "proof", title: "Your proof", where: "Documents, plus no-brainer items 1 to 5 on your Training Plan", what: "Collect the testimonials that come back, fill in one CSM results page per CSM, pull clips and take build snapshots, then gather screenshots and run the Proof Portfolio Prompt. Skip the proposal prompt at the end of the Proof Portfolio Prompt, and use your Founder Proposal Template instead.", due: "2027-01-04", dueText: "Mon Jan 4", open: [["Testimonial Request Kit", F + "/testimonial-request-kit.pdf"], ["CSM Results Template", F + "/csm-results-template.pdf"], ["Proof Portfolio Prompt", F + "/proof-portfolio-prompt.pdf"]], send: true },
      { id: "proposal", title: "Founder Proposal Template", where: "Document", what: "Read the note for you at the top. After each discovery call, make a copy and fill in the brackets with that founder's words and numbers. Send me your first one before it goes to a founder.", due: "", dueText: "When you have a discovery call", open: [["Open the PDF", F + "/founder-proposal-template.pdf"], ["Word file to copy", F + "/founder-proposal-template.docx"]], send: true },
      { id: "outreach", title: "Outreach Plan Outline", where: "Document", what: "Read it and fill in what you can. The full plan comes from me around Dec 29 or 30.", due: "", dueText: "Nothing due from you", open: [["Open the PDF", F + "/outreach-plan-outline.pdf"], ["Word file to fill in", F + "/outreach-plan-outline.docx"]] },
    ],
  },
  "tyron-warne": {
    name: "Tyron Warne",
    track: "rep",
    nextCall: { at: "2026-12-29T17:00:00.000Z", link: "https://meet.google.com/vfo-cbaj-bbv", note: "Tuesdays and Fridays, 12:00 to 1:00 PM ET" },
    // The "Open Sales Script" button on Home, and the headings on the Offer tab (document ids, in order).
    // Add the Discovery Script and the others to "Sales Scripts" when they're ready.
    salesScript: "setter-script",
    offerSections: [
      { title: "Sales Scripts", docs: ["setter-script"] },
    ],
    // Start Here: the opening is his Skool Onboarding page, without the Google Drive links.
    startHere: {
      introHtml: "<p>Tyron, this is your private training space. Only you and the admins can see it. Keep everything in here for you, and please don't share it with anyone else.</p>\n<h2>How this space works</h2>\n<ul>\n<li><a href=\"/portal/docs/tyron-warne/setter-script/\">Playbook</a>: the scripts you run on calls, starting with the Amazon FBA wholesale setter script.</li>\n<li><a href=\"/portal/docs/tyron-warne/calls-on-file/\">Call Reviews</a>: the call clips you've sent me, with notes on each one.</li>\n<li><a href=\"/portal/docs/tyron-warne/session-recordings/\">Session Recordings</a>: my voice notes and screen recordings from our sessions.</li>\n<li><a href=\"/portal/plan/\">Progress Log</a>: every coaching session with its recording, homework and coaching doc, plus your weekly numbers.</li>\n</ul>\n<h2>How to use it each week</h2>\n<ol type=\"1\">\n<li>Before a call block, reread the Progress Log session you're working on.</li>\n<li>After a call you want feedback on, send the recording and I'll add it to Call Reviews.</li>\n<li>Do the homework from your latest session and fill in your numbers.</li>\n</ol>\n<p>Let's lock in, get great fast and make money.</p>\n",
      keyIdea: "",
      attachHint: "A call recording, your notes or anything else. It goes to Justin when you press Submit.",
    },
    updates: [
      { at: "2026-12-19T17:00:00.000Z", title: "Your portal is ready", text: "Everything from your Skool space is in here now: your Setter Script, your Coaching Doc, your calls and the session recordings. Start Here is your list of what to do next.", href: T + "/start-here/" },
    ],
    // Room is left in My Plan for the Training Plan, and in Offer for the Discovery Script, Setter Call Audit Prompt,
    // Pitch Framework and Objection Handling Reference. Add each one here when it's ready.
    docs: [
      { id: "start-here", tab: "plan", kind: "page", title: "Start Here", text: "Your checklist, in order. Your one list of what to do next.", href: T + "/start-here/", check: "start-here" },
      { id: "coaching-doc", tab: "plan", kind: "page", title: "Your Coaching Doc", text: "Sessions 1 to 5: the outcome, leverage and objections, triage and why now, financial outcome frames, and the pitch and close.", href: T + "/coaching-doc/", check: "coaching-doc" },
      { id: "setter-script", tab: "offer", kind: "page", title: "Your Setter Script", text: "The Amazon FBA wholesale setter script: outreach, discovery, current situation, qualifying, and booking the call.", href: T + "/setter-script/", check: "setter-script" },
      { id: "session-recordings", tab: "docs", group: "Session recaps", kind: "page", title: "Session Recordings", text: "The Nov 9 screen recording and my voice notes from Nov 5, 6 and 9.", href: T + "/session-recordings/", check: "session-recordings" },
      { id: "review-krystal", tab: "calls", kind: "file", title: "Call review: Krystal, Nov 30", text: "Sale, 69 minutes. Focus for your next call: when a prospect says she's hesitant or worried, ask what makes her feel that way and get her own proof before you move on.", pdf: TF + "/call-review-2026-11-30-krystal.pdf", check: "review-krystal", score: "51 out of 100" },
      { id: "calls-on-file", tab: "calls", sent: true, kind: "page", title: "Your calls on file", text: "Your call clips from Oct 18 to Nov 12, plus the full Nov 12 call on Fathom.", href: T + "/calls-on-file/" },
    ],
    pages: [
      { slug: "start-here", title: "Start Here", tab: "plan" },
      { slug: "coaching-doc", title: "Your Coaching Doc", tab: "plan" },
      { slug: "setter-script", title: "Your Setter Script", tab: "offer" },
      { slug: "calls-on-file", title: "Your calls on file", tab: "calls" },
      { slug: "session-recordings", title: "Session Recordings", tab: "docs" },
    ],
    // Start Here, plus Sessions 1 to 5 from his Progress Log. Sessions with no homework set are marked done.
    checklist: [
      { id: "start-here", title: "Start Here", where: "This page", what: "Read it once, then work down the list.", due: "2026-12-22", dueText: "Before our call, Tue Dec 22", open: [["This page", T + "/start-here/"]], fixed: true },
      { id: "coaching-doc", title: "Your Coaching Doc", where: "Portal page", what: "Before a call block, reread the session you're working on.", due: "2026-12-22", dueText: "Before our call, Tue Dec 22", open: [["Open your Coaching Doc", T + "/coaching-doc/"]] },
      { id: "setter-script", title: "Your Setter Script", where: "Portal page", what: "The scripts you run on calls, starting with the Amazon FBA wholesale setter script.", due: "2026-12-22", dueText: "Before our call, Tue Dec 22", open: [["Open your Setter Script", T + "/setter-script/"]] },
      { id: "review-krystal", title: "Call review, Krystal, Nov 30", where: "Document", what: "Read the review, then use the focus for your next call.", due: "2026-12-22", dueText: "Before our call, Tue Dec 22", open: [["Open the review", TF + "/call-review-2026-11-30-krystal.pdf"]] },
      { id: "session-recordings", title: "Session Recordings", where: "Portal page", what: "My voice notes and screen recordings from our sessions.", due: "2026-12-22", dueText: "Before our call, Tue Dec 22", open: [["Open Session Recordings", T + "/session-recordings/"]] },
      { id: "session-1", title: "Session 1, Oct 16: Understanding the outcome", where: "Coaching Doc", what: "Homework: none set.", due: "2026-10-16", dueText: "Thu Oct 16", open: [["Open your Coaching Doc", T + "/coaching-doc/"]], fixed: true },
      { id: "session-2", title: "Session 2, Oct 20: Leverage and the objection flow", where: "Coaching Doc", what: "Homework: none set.", due: "2026-10-20", dueText: "Tue Oct 20", open: [["Open your Coaching Doc", T + "/coaching-doc/"]], fixed: true },
      { id: "session-3-homework", title: "Session 3: Triage, probing and the why now question", where: "Coaching Doc", what: "Homework: write down your pre-call process and bring it to the next session.", due: "", dueText: "Session date not on file", open: [["Write it in your Coaching Doc", T + "/coaching-doc/#box-pre-call-process"]], send: true },
      { id: "session-4", title: "Session 4: Financial outcome frames", where: "Coaching Doc", what: "Homework: none set.", due: "", dueText: "Session date not on file", open: [["Open your Coaching Doc", T + "/coaching-doc/"]], fixed: true },
      { id: "session-5-videos", title: "Session 5, Nov 8: Watch the Mar videos", where: "Homework", what: "Watch the Mar videos.", due: "2026-11-08", dueText: "Sun Nov 8", open: [["Open your Coaching Doc", T + "/coaching-doc/"]] },
      { id: "session-5-pitch", title: "Session 5, Nov 8: Build out your pitch framework for Platinum and Diamond", where: "Coaching Doc", what: "Practice. Put it in your own words, but keep the main idea from each pillar. Whatever you revise, keep it short, brief and crisp. Feel free to use AI to tighten it so a fifth grader could understand it.", due: "2026-11-08", dueText: "Sun Nov 8", open: [["Write it in your Coaching Doc", T + "/coaching-doc/#box-pitch-framework"]], send: true },
      { id: "weekly-numbers", title: "Your weekly numbers", where: "Check-in and Numbers", what: "Calls taken, show rate, close rate, cash collected, and the skill you're working on.", due: "", dueText: "Every week", open: [["Open Check-in and Numbers", "/portal/checkin/#numbers"]] },
    ],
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
