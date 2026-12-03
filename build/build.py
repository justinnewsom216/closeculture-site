#!/usr/bin/env python3
"""Builds the Close Culture static site into ../site. Run: python3 build.py"""
import os, html, json, re, shutil, secrets

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(ROOT, "..", "site")
SRC = os.path.join(ROOT, "..", "site_src", "Offer_Activation_Production_v01")

# Private access folder name for Offer Activation. Keep it stable once shared.
TOKEN_FILE = os.path.join(ROOT, "oa_token.txt")
if os.path.exists(TOKEN_FILE):
    OA_TOKEN = open(TOKEN_FILE).read().strip()
else:
    OA_TOKEN = "oa-" + secrets.token_hex(5)
    open(TOKEN_FILE, "w").write(OA_TOKEN)
OA_ACCESS = f"/access/{OA_TOKEN}/"

PLAT_LIVE = False   # Platinum opens once the Proof Sprint lessons are in Skool
SKOOL = '<img src="/assets/skool-logo.png" alt="Skool" style="height:1em;width:auto;display:inline-block;vertical-align:-0.12em">'
def skool_badge(size=22):
    return f'<span style="display:inline-flex;align-items:center;gap:10px;background:#fff;border:1px solid var(--line);border-radius:999px;padding:8px 16px 8px 14px;font-size:15px;font-weight:700;color:var(--ink2)">Free on <img src="/assets/skool-logo.png" alt="Skool" style="height:{size}px;width:auto"></span>'

ARROW = '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'

def esc(s): return html.escape(s, quote=True)

# ---------- products ----------
PRODUCTS = [
  dict(slug="offer-activation", num="07", title="Offer Activation", color="orange", price="$27",
       line="Get clear on a new offer in one page before your first call.",
       tagk="INSIDE", tagv="9", tags="lessons, plus your Offer Card", live=True),
  dict(slug="5c-system", num="08", title="5C System", color="orange", price="$27",
       line="Run the whole call on purpose, from prep to the decision.",
       tagk="INSIDE", tagv="10", tags="lessons, plus your Next-Move Plan", live=False),
  dict(slug="pitch-to-paid", num="09", title="Pitch to Paid", color="orange", price="$27",
       line="Go from what the buyer told you to cash collected on the call.",
       tagk="INSIDE", tagv="10", tags="lessons, plus your Pitch to Paid Card", live=True),
  dict(slug="follow-up-and-recovery", num="10", title="Follow-Up and Recovery", color="orange", price="$27",
       line="Know what to send when a buyer goes quiet or misses the call.",
       tagk="INSIDE", tagv="10", tags="lessons, plus your Recovery Card", live=True),
  dict(slug="is-it-me", num="11", title="Is It Me or the Offer?", color="orange", price="$27",
       line="Find what's hurting your results and check it against your own numbers.",
       tagk="INSIDE", tagv="10", tags="lessons, plus your one-page diagnosis", live=True),
  dict(slug="setter-to-closer", num="12", title="Setter to Closer", color="orange", price="$27",
       line="Book calls closers want to take, and earn the move into closing.",
       tagk="INSIDE", tagv="9", tags="lessons, plus your Setter Scoreboard", live=True),
  dict(slug="land-the-right-role", num="13", title="Land the Right Role", color="orange", price="$27",
       line="Pick a legitimate closing role, show your work and interview like an operator.",
       tagk="INSIDE", tagv="10", tags="lessons, plus your proof portfolio", live=True),
]
FREE = [
  dict(num="00", title="Become a Sales Conversion Operator", line="See the whole system before you fix one part.", ey="Start here", tagv="FREE", tags="Start with this one"),
  dict(num="01", title="Offer Entry", line="Check the offer before your first call.", ey="Free drop 01", tagv="FREE", tags="Free for members"),
  dict(num="02", title="Conversation Awareness", line="See what the conversation needs next.", ey="Free drop 02", tagv="FREE", tags="Free for members"),
  dict(num="03", title="First Ten Conversations", line="Learn the offer from real calls, honestly.", ey="Free drop 03", tagv="FREE", tags="Free for members"),
  dict(num="04", title="Diagnose Before You Pitch", line="Stop pitching everyone the same thing.", ey="Free drop 04", tagv="FREE", tags="Free for members"),
  dict(num="05", title="Follow-Up Has a Job", line="Every message gets one job.", ey="Free drop 05", tagv="FREE", tags="Free for members"),
  dict(num="06", title="What Counts as Proof?", line="Turn experience into evidence people trust.", ey="Free drop 06", tagv="FREE", tags="Free for members"),
]
FREEBIES = [
  dict(slug="offer-entry-checklist", pdf="03-offer-entry-checklist.pdf", file="Offer-Entry-Checklist.pdf", num="01", title="Offer Entry Checklist", color="white",
       who="Starting a new offer", line="Nine things to check before your first call on a new offer.", tagk="PRICE", tagv="FREE", tags="One-page download",
       h1="Check the offer <em>before</em> your first call.",
       lede="When a rep joined one of my teams, I didn't start with their close rate. I checked whether they could explain the offer, say who it wasn't for, and name what they still didn't know. This is the one page I'd want them to fill in first.",
       next_slug="offer-activation", next_title="Offer Activation", next_desc="Turn the checklist into a full Offer Map, a Don't Promise Sheet, your questions for the owner and an Offer Card you check before every call."),
  dict(slug="follow-up-decision-card", pdf="08-follow-up-decision-card.pdf", file="Follow-Up-Decision-Card.pdf", num="02", title="Follow-Up Decision Card", color="white",
       who="Deals going quiet", line="Before you send anything: what kind of stall it is, and what the message has to do.", tagk="PRICE", tagv="FREE", tags="One-page download",
       h1="Stop sending <em>\u201cjust checking in.\u201d</em>",
       lede="When I review a rep's pipeline, \u201cjust checking in\u201d tells me they don't know where the deal stands. Every follow-up needs one job, tied to something the buyer actually said. This card makes you name it before you hit send.",
       next_slug="follow-up-and-recovery", next_title="Follow-Up and Recovery", next_desc="What to send when a buyer goes quiet or misses the call, with a message for every kind of stall."),
  dict(slug="proof-statement-builder", pdf="09-proof-statement-builder.pdf", file="Proof-Statement-Builder.pdf", num="03", title="Proof Statement Builder", color="white",
       who="Looking for a role", line="Turn one result into one statement a hiring manager can trust.", tagk="PRICE", tagv="FREE", tags="One-page download",
       h1="\u201cTop closer\u201d is a claim. <em>Proof has context.</em>",
       lede="When I was hiring, experience got a rep the interview. Evidence got them the job. This page turns one of your results into a statement with the offer, the time period and what you actually controlled.",
       next_slug="land-the-right-role", next_title="Land the Right Role", next_desc="Pick a legitimate closing role, show your work and interview like an operator."),
]

COMMUNITY_ONLY = [
  dict(num="KIT", title="Free Resources", line="Ten one-page tools, one next action each.", ey="Field kit", tagk="INSIDE", tagv="10", tags="one-page tools, free for members"),
  dict(num="REC", title="Film Room", line="Review your own calls and spot where they turned.", ey="Self-review", tagk="INSIDE", tagv="REC", tags="review your own calls"),
  dict(num="ASK", title="Questions and Diagnostics", line="Bring the moment. Get the read.", ey="Open floor", tagk="PRICE", tagv="FREE", tags="Ask anything, any time"),
]
for f in FREE:
    f.update(color="white", tagk=f.get("tagk","PRICE"))
for f in COMMUNITY_ONLY:
    f.update(color="white")

PLAT = dict(slug="platinum", num="ALL", title="Platinum", color="black", price="$97",
            line="Written feedback on your real work, vetted roles and a monthly live session.",
            tagk="ONE-TIME", tagv="$97", tags="Proof Sprint, vetted roles, live sessions, pods", eyebrow="Upgrade")
COHORT = dict(num="4WK", title="The Cohort", color="gray", eyebrow="By application",
              line="Four weeks of live classes and install office hours.",
              tagk="INSIDE", tagv="4 WK", tags="small group, by application")
ONE = dict(num="1:1", title="1:1 Coaching", color="gray", eyebrow="Private",
           line="Private coaching on your offer and your calls.",
           tagk="INSIDE", tagv="1:1", tags="private coaching, by call")

def card(p, eyebrow=None):
    ey = eyebrow or p.get("eyebrow") or f"Drop {p['num']}"
    code = "CC-" + re.sub(r"[^A-Z0-9]", "", p["num"].upper()) + "-2026"
    return f'''<div class="gc {p['color']}" role="img" aria-label="{esc(p['title'])} card">
  <img class="wm" src="/assets/cc-mark.png" alt="">
  <div class="logo"><img src="/assets/cc-mark.png" alt=""></div>
  <div class="txt"><div class="ey">{esc(ey)}</div><div class="tt">{esc(p['title'])}</div><div class="ds">{esc(p['line'])}</div></div>
  <div class="num">{esc(p['num'])}</div>
  <div class="tag"><div class="k">{esc(p['tagk'])}</div><div class="v">{esc(p['tagv'])}</div><div class="s">{esc(p['tags'])}</div><div class="bar"></div><div class="code">{code}</div></div>
</div>'''

# ---------- layout ----------
def header(active=""):
    def a(href, label, key, cls=""):
        on = ' class="on"' if key == active else (f' class="{cls}"' if cls else "")
        return f'<a href="{href}"{on}>{label}</a>'
    return f'''<header class="site-header"><div class="wrap">
<a class="brand" href="/" aria-label="Close Culture home"><img src="/assets/cc-mark.png" alt=""><span>CLOSE <b>CULTURE</b></span></a>
<nav class="nav" aria-label="Main">
{a("/#community-home","Community","community","hide-sm")}
{a("/courses/","Courses","courses")}
{a("/#coaching","Coaching","coaching","hide-sm")}
{a("/#about","About","about","hide-sm")}
<a class="btn" data-link="skool" href="/#community">Join free</a>
</nav></div></header>'''

FOOTER = '''<footer class="site-footer"><div class="wrap">
<p style="margin:0;color:var(--ink);font-weight:800;letter-spacing:.14em">CLOSE <span style="color:var(--deep)">CULTURE</span></p>
<div class="links"><a href="/courses/">Courses</a><a href="/refund/">All sales final</a><a href="/terms/">Terms</a><a href="/privacy/">Privacy</a><a href="/contact/">Contact</a></div>
<p style="margin:0 0 8px">Close Culture is the seller of all products offered on this site. Payments are processed by Stripe.</p>
<p style="margin:0">Results vary and depend on your offer, your company and the work you put in. Nothing on this site promises a job, placement, income or close rate. Not affiliated with or endorsed by Skool. &copy; <span data-year>2026</span> Close Culture.</p>
</div></footer>'''

import hashlib as _h
def _asset_v():
    try: return _h.md5(open(os.path.join(SITE, "assets", "links.js"),"rb").read()+open(os.path.join(SITE, "assets", "site.css"),"rb").read()).hexdigest()[:8]
    except Exception: return "1"
ASSET_V = _asset_v()
def page(path, title, body, desc="", active="", noindex=False, footer=True, head_extra=""):
    robots = '<meta name="robots" content="noindex, nofollow">' if noindex else ""
    doc = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
{robots}
<meta name="color-scheme" content="light">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="/assets/og.png">
<link rel="icon" href="/assets/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v={ASSET_V}">
{head_extra}
</head>
<body>
{header(active)}
<main>
{body}
</main>
{FOOTER if footer else ""}
<script src="/assets/links.js?v={ASSET_V}"></script>
</body>
</html>
'''
    out = os.path.join(SITE, path.strip("/"), "index.html") if path != "/" else os.path.join(SITE, "index.html")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w").write(doc)

def faq(items):
    return "\n".join(f'<details class="faq"><summary>{esc(q)}<span class="plus">+</span></summary><p>{a}</p></details>' for q, a in items)

# ======================================================================
# HOMEPAGE
# ======================================================================
def homepage():
    body = f'''
<section class="hero center"><div class="wrap">
<p class="eyebrow">For setters and closers on high-ticket booked-call offers</p>
<h1 class="display" style="max-width:16ch;margin-left:auto;margin-right:auto">What is affecting conversion <em>around your role right now?</em></h1>
<p class="lede">Most reps blame the script or the leads. Close Culture teaches you to find what's really affecting conversion, starting in a free community.</p>
<div class="vsl" data-vsl><span class="play"><svg width="28" height="28" viewBox="0 0 24 24" fill="#050505" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span><span style="font-size:20px;font-weight:700">Video coming soon</span></div>
<div style="margin-top:36px;display:flex;flex-direction:column;align-items:center;gap:14px">
<a class="btn btn-lg" data-link="skool" href="/#community">Join the free community {ARROW}</a>
<span style="font-size:18px;color:var(--muted)">Free on {SKOOL}. Want to work with me directly? <a class="textlink" data-link="booking" href="/contact/">Book a call</a></span>
</div></div></section>

<section class="proof"><div class="wrap">
<div><div class="n">$17M+</div><div class="l">cash collected</div></div>
<div><div class="n">37%</div><div class="l">close rate</div></div>
<div><div class="n">70%</div><div class="l">show rate</div></div>
<div><div class="n">50+</div><div class="l">reps trained</div></div>
</div></section>

<section class="sec"><div class="wrap">
<p class="eyebrow">Choose where to start</p>
<h2 class="h2" style="margin-bottom:40px">Three ways in. Start with the one that fits.</h2>
<div class="grid g3">
<div class="box" id="community"><p class="eyebrow" style="font-size:13px;margin-bottom:8px">Free</p><h3 style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">The community <img src="/assets/skool-logo.png" alt="on Skool" style="height:20px;width:auto"></h3><p class="muted" style="font-size:18px;margin:0 0 22px">Seven free courses, practice rooms and role plays with other reps working real offers.</p><a class="btn" data-link="skool" href="/#community">Join free {ARROW}</a></div>
<div class="box"><p class="eyebrow" style="font-size:13px;margin-bottom:8px">From $27</p><h3>Courses</h3><p class="muted" style="font-size:18px;margin:0 0 22px">Short, focused products on one part of the job, plus Platinum for feedback on your real work.</p><a class="btn btn-dark" href="/courses/">See the courses {ARROW}</a></div>
<div class="box" id="coaching"><p class="eyebrow" style="font-size:13px;margin-bottom:8px">By application</p><h3>Work with me</h3><p class="muted" style="font-size:18px;margin:0 0 22px">The four-week cohort, or private 1:1 coaching on your offer and your calls.</p><a class="btn btn-ghost" data-link="booking" href="/contact/">Book a call {ARROW}</a></div>
</div></div></section>

<section class="sec" style="background:#fff;border-top:1px solid var(--line);border-bottom:1px solid var(--line)" id="community-home"><div class="wrap">
<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:20px;margin-bottom:36px">
<div><p class="eyebrow">The free community</p>
<h2 class="h2" style="max-width:20ch">Start in the free Close Culture community on Skool.</h2>
<p class="lede" style="margin-bottom:0">Seven free courses, ten one-page tools, practice rooms and call self-review. Built for setters and closers on booked-call offers.</p></div>
<img src="/assets/skool-logo.png" alt="Skool" style="height:56px;width:auto">
</div>
<div class="grid g3">{"".join(f'<div>{card(f, eyebrow=f["ey"])}</div>' for f in FREE[:3])}</div>
<p class="muted" style="font-size:18px;margin:20px 0 0">Plus Diagnose Before You Pitch, Follow-Up Has a Job, What Counts as Proof?, the Free Resources kit, Film Room and the open floor.</p>
<div style="margin-top:32px;display:flex;flex-wrap:wrap;gap:14px 20px;align-items:center"><a class="btn btn-lg" data-link="skool" href="/#community-home">Join the free community {ARROW}</a></div>
</div></section>

<section class="sec panel"><div class="wrap">
<p class="eyebrow">The problem</p>
<h2 class="h2">Same skill. Different first month.</h2>
<p class="lede">Most owners think they have a rep problem. Most reps think they have a company problem. Sometimes both are partly right.</p>
<div class="grid g2">
<div class="box" style="background:var(--black);color:#F5F5F5;border:0"><div style="font-size:15px;font-weight:800;letter-spacing:.12em;color:#C9C9C9;margin-bottom:8px">REP A</div><p style="margin:0 0 16px;font-size:27px;font-weight:800;line-height:1.25">Learns the offer on real leads.</p><p style="margin:0;font-size:18px;color:#C9C9C9">Strong closer. Learned the offer from a Slack thread and two recordings. No practice. First live call on day two.</p></div>
<div class="box" style="background:var(--orange);color:#050505;border:0"><div style="font-size:15px;font-weight:800;letter-spacing:.12em;margin-bottom:8px">REP B</div><p style="margin:0 0 16px;font-size:27px;font-weight:800;line-height:1.25">Learns the offer before the leads.</p><p style="margin:0;font-size:18px">Same skill. Studied the offer, the buyer and the objections. Role-played it first. Goes live once readiness is shown.</p></div>
</div>
<p class="small" style="margin-top:14px">Illustration only. Not a client result or a promise of any outcome.</p>
</div></section>

<section class="sec"><div class="wrap split">
<div>
<p class="eyebrow">The method</p>
<h2 class="h2">Find what you own. Fix that first.</h2>
<p class="lede">Conversion runs through seven stages. You sort each one into what you own, what you influence and what you report. Where you start depends on where you are now.</p>
<div class="list-rows">
<div><div class="t">New to sales</div><div class="d">Learn why results take more than confidence and a memorized script.</div></div>
<div><div class="t">Already taking calls</div><div class="d">Tell a close-rate problem apart from a lead, show-rate, qualification, offer or marketing problem.</div></div>
<div><div class="t">Experienced</div><div class="d">Run the whole system, and know when to adapt, escalate, move on or level up.</div></div>
</div></div>
<div style="max-width:460px"><div class="box sand">
<div style="display:flex;justify-content:space-between;gap:12px;margin-bottom:12px"><span style="font-size:14px;font-weight:800;letter-spacing:.14em;color:var(--ink2)">THE CONVERSION MAP</span><span class="small">Sample: a closer</span></div>
{"".join(f'<div style="display:flex;justify-content:space-between;padding:12px 4px;border-bottom:1px solid #DDD9D1"><span style="font-size:20px;{"font-weight:700" if o=="Own" else "color:var(--ink2)"}">{s}</span><span style="font-size:17px;{"font-weight:800;color:var(--deep)" if o=="Own" else "color:var(--ink2)"}">{o}</span></div>' for s,o in [("Lead","Report"),("Booking","Influence"),("Show","Influence"),("Qualification","Own"),("Close","Own"),("Collection","Own"),("Retention","Influence")])}
</div></div>
</div></section>



<section class="sec" id="about"><div class="wrap">
<div style="max-width:720px">
<p class="eyebrow">Who's behind it</p>
<h2 class="h2">I've been the one deciding if a rep is ready</h2>
<p class="lede">I'm Justin. I've built and led remote sales teams, hired reps, trained 50+ of them and reviewed their calls. Close Culture is what I'd want every rep to know before I let them go live on an offer.</p>
<p style="margin:0;font-size:26px;font-weight:800">"I don't develop reps. I develop leaders."</p>
</div></div></section>

<section class="sec panel"><div class="wrap">
<h2 class="h2" style="margin-bottom:40px">Who this is for</h2>
<div class="grid g2">
<div><p class="eyebrow">For you if</p><ul class="checks">
<li>You set or close calls on high-ticket booked-call offers, or you're an SDR setting those calls</li>
<li>You're looking for a role and want to pick a legitimate one</li>
<li>You just started a new offer and want to be ready before you go live</li></ul></div>
<div><p class="eyebrow" style="color:var(--muted)">Not for you if</p><ul class="checks crosses">
<li>You want a guaranteed job, placement or income. Nobody can promise that, and I won't</li>
<li>You sell long B2B or SaaS cycles with several decision-makers. That comes later</li></ul></div>
</div></div></section>

<section class="sec"><div class="narrow">
<h2 class="h2" style="margin-bottom:24px">Questions</h2>
{faq([
 ("Is the community really free?", "Yes. It lives on Skool and costs nothing to join. You answer a few short questions first so the room stays reps only."),
 ("Will this get me a job?", "No one can promise that. You get a way to judge which roles are worth taking, and a way to be ready for the offer once you're in."),
 ("Is this closing training?", "It's operator skill. Closing gets taught inside a real offer, with this buyer and this process, alongside the rest of the Conversion Map."),
 ("Do I have to buy anything?", "No. The community is free and stays free. The <a href=\"/courses/\">courses</a> are optional."),
 ("I run a sales team. Is this for me?", "The community is for reps. If you lead a team, <a href=\"/contact/\">get in touch</a> and we'll talk about what fits."),
])}
</div></section>

<section class="sec rule center"><div class="wrap">
<h2 class="h2" style="font-size:clamp(32px,4.4vw,52px);text-transform:uppercase;font-weight:900;max-width:18ch;margin-left:auto;margin-right:auto">Find out what's affecting your conversion</h2>
<p class="lede">Start with the free Conversion Map course inside the community.</p>
<a class="btn btn-lg" data-link="skool" href="/#community">Join the free community {ARROW}</a>
<p style="margin:16px 0 0;font-size:17px;color:var(--muted)">Or <a class="textlink" data-link="booking" href="/contact/">book a call</a> to work with me directly.</p>
</div></section>'''
    page("/", "Close Culture | For setters and closers", body,
         "A free community and focused courses for setters and closers on high-ticket booked-call offers.")

# ======================================================================
# STORE
# ======================================================================
def store():
    cards = []
    for p in sorted(PRODUCTS, key=lambda x: not x["live"]):
        if p["live"]:
            cards.append(f'''<a class="store-card" href="/{p['slug']}/">{card(p)}<div class="body"><span class="pill live">Available now</span><h3>{esc(p['title'])}</h3><p class="muted" style="margin:0;font-size:17px">{esc(p['line'])}</p><div class="row"><span class="price">{p['price']}</span><span class="btn">See inside {ARROW}</span></div></div></a>''')
        else:
            cards.append(f'''<div class="store-card soon">{card(p)}<div class="body"><span class="pill">Coming soon</span><h3>{esc(p['title'])}</h3><p class="muted" style="margin:0;font-size:17px">{esc(p['line'])}</p><div class="row"><span class="price">{p['price']}</span><a class="btn btn-ghost" data-link="skool" href="/#community">Get notified</a></div></div></div>''')
    body = f'''
<section class="sec-sm" style="padding-top:72px"><div class="wrap">
<p class="eyebrow">Courses</p>
<h1 class="display" style="font-size:clamp(36px,5vw,58px);max-width:18ch">Pick the part of the job <em>you want to fix.</em></h1>
<p class="lede">Each course is short, one-time, and covers one part of the work. Start with the one that matches the problem in front of you, or <a href="#free">start free</a>.</p>
</div></section>

<section style="padding-bottom:28px"><div class="wrap">
<a class="store-card" data-link="skool" href="/#community-home" style="flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px 28px;padding:22px 28px;border-color:var(--line2)">
<div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap"><img src="/assets/skool-logo.png" alt="Skool" style="height:40px;width:auto"><div><div style="font-size:20px;font-weight:800">New here? Start in the free community.</div><div class="muted" style="font-size:17px">Seven free courses, ten one-page tools and practice rooms. No card needed.</div></div></div>
<span class="btn btn-lg">Join free {ARROW}</span></a>
</div></section>

<section style="padding-bottom:40px"><div class="wrap">
<a class="store-card" href="/platinum/" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:24px;align-items:center;padding:18px">
{card(PLAT)}
<div class="body" style="padding:8px 16px 16px">
<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="pill live">The upgrade</span><span class="pill">Inside the community</span></div>
<h3 style="font-size:30px">Platinum</h3>
<p style="margin:0;font-size:19px;color:var(--ink2)">Everything you need to become the rep your manager never has to worry about, for less than one lost commission.</p>
<ul class="checks" style="margin-top:8px">
<li style="font-size:17px">Proof Sprint: written feedback on your real call or numbers</li>
<li style="font-size:17px">Vetted closing roles, scored for comp, lead claims and red flags</li>
<li style="font-size:17px">One live session a month, plus accountability pods</li></ul>
<div class="row"><span class="small" style="font-weight:600">Offered inside the free community</span><span class="btn btn-dark">See what's inside {ARROW}</span></div>
</div></a>
</div></section>

<section class="sec-sm" style="padding-top:24px"><div class="wrap">
<h2 class="h2" style="font-size:30px;margin-bottom:24px">The $27 courses</h2>
<div class="grid g3">{"".join(cards)}</div>
<p class="small" style="margin-top:18px">"Coming soon" courses aren't for sale yet. Join the free community and you'll see each one the day it opens.</p>
</div></section>


<section class="sec panel" id="free"><div class="wrap">
<p class="eyebrow">Free downloads</p>
<h2 class="h2">Start free. Pick the one that fits where you are.</h2>
<p class="lede" style="margin-bottom:32px">One page each. Tell me where to send it, then fill it in and use it on your next call.</p>
<div class="grid g3">{"".join(f'<a class="store-card" href="/free/{f["slug"]}/">{card(f, eyebrow="Free download")}<div class="body"><span class="pill live">{esc(f["who"])}</span><h3>{esc(f["title"])}</h3><p class="muted" style="margin:0;font-size:17px">{esc(f["line"])}</p><div class="row"><span class="price">Free</span><span class="btn btn-dark">Download {ARROW}</span></div></div></a>' for f in FREEBIES)}</div>
<div class="box" style="margin-top:28px;display:flex;flex-wrap:wrap;gap:16px 28px;align-items:center;justify-content:space-between">
<div><h3 style="margin:0 0 4px;display:flex;align-items:center;gap:10px;flex-wrap:wrap">Want the whole method? <img src="/assets/skool-logo.png" alt="on Skool" style="height:20px;width:auto"></h3><p class="muted" style="margin:0;font-size:18px">The free community has the full Conversion Map course, more one-page tools, practice rooms and call self-review.</p></div>
<a class="btn btn-lg" data-link="skool" href="/#community">Join the free community {ARROW}</a>
</div>
</div></section>


<section class="sec"><div class="wrap">
<p class="eyebrow">Work with me</p>
<h2 class="h2" style="margin-bottom:32px">Want it done with you?</h2>
<div class="grid g2">
<div class="store-card">{card(COHORT)}<div class="body"><h3>The Cohort</h3><p class="muted" style="margin:0;font-size:17px">Four live 60-minute classes and four install office hours over four weeks. By application. Includes Platinum and the Offer Stack.</p><div class="row"><span class="price">$1,500</span><a class="btn btn-dark" data-link="cohortApply" href="/contact/">Apply {ARROW}</a></div></div></div>
<div class="store-card">{card(ONE)}<div class="body"><h3>1:1 Coaching</h3><p class="muted" style="margin:0;font-size:17px">Private coaching on your offer and your calls. We start with a call to see if it's a fit.</p><div class="row"><span class="price" style="font-size:18px">Price on the call</span><a class="btn btn-ghost" data-link="booking" href="/contact/">Book a call {ARROW}</a></div></div></div>
</div></div></section>'''
    page("/courses/", "Courses | Close Culture", body,
         "Short, focused courses for setters and closers, plus Platinum for feedback on your real work.", active="courses")

# ======================================================================
# OFFER ACTIVATION LANDER
# ======================================================================
def oa_lander():
    p = PRODUCTS[0]
    buy = f'<a class="btn btn-lg" data-link="oaCheckout" data-soon="Opening soon" href="#">Get Offer Activation for $27 {ARROW}</a>'
    body = f'''
<section class="hero"><div class="wrap split">
<div>
<p class="eyebrow">Offer Activation · $27</p>
<h1 class="display" style="font-size:clamp(36px,5vw,58px)">Know the offer <em>before</em> you get on the call.</h1>
<p class="lede">You just joined a new offer, or you're interviewing for one. Turn whatever you have into one clear page you can use before and during buyer conversations.</p>
<div class="buybox">{buy}<span class="meta">One-time. Under an hour. Instant access.</span></div>
</div>
<div>{card(p)}</div>
</div></section>

<section class="sec panel"><div class="wrap split" style="align-items:flex-start">
<div>
<p class="eyebrow">Why it matters</p>
<h2 class="h2">Your manager notices what you don't know about the offer.</h2>
<p class="lede" style="margin-bottom:0">When a rep joins a new offer, the first thing a leader checks isn't their close rate. It's whether they can explain the offer, say who it's not for, and tell you what they still don't know. Most reps guess. Guessing on a call is how wrong promises happen.</p>
</div>
<div>
<p class="eyebrow">You'll leave with</p>
<ul class="checks">
<li>Your Offer Map, a one-page view of the offer</li>
<li>A list of what you must never promise</li>
<li>A short list of questions for the offer owner</li>
<li>A plan for your first ten conversations</li>
<li>Your completed Offer Card, the page you check before every call</li>
</ul></div>
</div></section>

<section class="sec"><div class="wrap split" style="align-items:flex-start">
<div>
<p class="eyebrow">How it works</p>
<h2 class="h2">Six steps. One rule.</h2>
<p class="lede">If you can't point to where it came from, label it before you say it. Every worksheet comes with a filled-in example, so you always know what finished looks like.</p>
</div>
<ol class="steps">
<li>Gather what you have, even if it's just a sales page or a job post.</li>
<li>Build your Offer Map and label every line confirmed, guess or missing.</li>
<li>Write the product facts and FAQ answers you can stand behind.</li>
<li>Sort what you can say from what you must never promise.</li>
<li>Send the owner one clear message with your questions.</li>
<li>Practice out loud and complete your Offer Card.</li>
</ol>
</div></section>

<section class="sec dark"><div class="wrap">
<p class="eyebrow">What's inside</p>
<h2 class="h2" style="color:#fff;margin-bottom:36px">9 short lessons. 7 worksheets. Your Offer Card.</h2>
<div class="grid g3">
<div class="box" style="background:#151515;border-color:#262626;color:#F5F5F5"><h3>Text lessons</h3><p style="margin:0;color:#C9C9C9">Short, plain lessons you can read on your phone between calls. Each ends with one thing to do now.</p></div>
<div class="box" style="background:#151515;border-color:#262626;color:#F5F5F5"><h3>Worksheets and examples</h3><p style="margin:0;color:#C9C9C9">Seven fillable worksheets, each with a finished example for a made-up offer called Studio Fill.</p></div>
<div class="box" style="background:#151515;border-color:#262626;color:#F5F5F5"><h3>Phone card and Offer Card</h3><p style="margin:0;color:#C9C9C9">A phone card to keep open on calls, and the Offer Card you fill in and check before every conversation.</p></div>
</div></div></section>

<section class="sec"><div class="wrap grid g2" style="gap:48px">
<div><p class="eyebrow">For you if</p><ul class="checks">
<li>You just joined a new high-ticket offer, or start one soon</li>
<li>You're interviewing for a role and want to understand the offer first</li>
<li>Your onboarding was a sales page and a voice note</li></ul></div>
<div><p class="eyebrow" style="color:var(--muted)">What it isn't</p><ul class="checks crosses">
<li>A closing script. It won't replace your sales method</li>
<li>A promise of more closes, more income or a job</li></ul>
<p class="muted" style="font-size:18px;margin-top:16px">It makes sure you know the offer and never say something you can't back up.</p></div>
</div></section>

<section class="sec panel"><div class="narrow">
<h2 class="h2" style="margin-bottom:24px">Questions</h2>
{faq([
 ("Do I need a full onboarding folder?", "No. You can start with a sales page, a job post or your own notes. The gaps become your questions for the owner."),
 ("How long does it take?", "The core takes under an hour. The First Ten Conversations Tracker is used over your first ten calls."),
 ("Does it work for any offer?", "It's built for high-ticket offers sold on booked calls. The method works for most offers where you talk to buyers."),
 ("How do I get it after I pay?", "Right after checkout you land on your access page with every lesson and download. Bookmark it. If anything goes wrong, email <a data-email href=\"#\"></a> and you'll get your link."),
 ("Is there a community?", "Yes. The Close Culture community on Skool is free and optional. You don't need it to use this product."),
 ("Can I get a refund?", "All sales are final, because you get every lesson and download the moment you pay. The two exceptions are a duplicate purchase and an access problem on our side that we can't fix. Email <a data-email href=\"#\"></a> with any question before you buy. See the <a href=\"/refund/\">sales policy</a>."),
])}
</div></section>

<section class="sec center"><div class="wrap">
<div style="max-width:520px;margin:0 auto 32px">{card(p)}</div>
<h2 class="h2">Get clear on the offer before your next call.</h2>
<p class="lede">$27, one time. Under an hour. Instant access.</p>
{buy}
</div></section>

<div class="sticky-buy"><div class="wrap"><div><b>Offer Activation</b><div class="small">$27 one-time</div></div><a class="btn" data-link="oaCheckout" data-soon="Opening soon" href="#">Get it</a></div></div>'''
    page("/offer-activation/", "Offer Activation | Close Culture", body,
         "Get clear on a new offer in one page before your first call. $27.", active="courses")

# ======================================================================
# PLATINUM LANDER
# ======================================================================
def plat_lander():
    buy = f'<a class="btn btn-lg" data-link="skool" href="/#community-home">Join the free community {ARROW}</a>'
    items = [
      ("Proof Sprint", "Submit a recorded call or your numbers. I review it and write you feedback. You redo one piece based on that feedback, and you leave with a Readiness Summary you can show a manager or recruiter.", False),
      ("Vetted roles", "A list of closing roles, each scored for comp, lead claims and red flags, so you can see what's worth your time before you apply. This is access to the list, not placement. Once you've finished the Proof Sprint, you can ask for an introduction.", False),
      ("One live session a month", "Sessions alternate between a group call review and a recruiter hot seat. Recordings stay inside Platinum.", False),
      ("Three career courses", "Own Your Pipeline, Comp and Income Strategy, and Top Rep to Pod Lead.", True),
      ("Operator scoreboard", "A weekly tracker of your results by lead source.", True),
      ("Offer teardowns library", "Me scoring real closing roles out loud, so you can hear what I look at.", True),
      ("Accountability pods", "Small groups in the private Platinum space, where you report your numbers and keep each other honest.", False),
      ("Cohort credit", "If you join the Close Culture cohort within 90 days, your $97 is credited toward it.", False),
    ]
    rows = "".join(f'''<div class="box" style="display:flex;gap:18px;align-items:flex-start"><div style="font-weight:900;color:var(--orange);font-size:18px;min-width:28px">{i+1:02d}</div><div><h3>{esc(t)}{' <span class="pill" style="margin-left:6px;vertical-align:middle">Added as released</span>' if later else ''}</h3><p class="muted" style="margin:0;font-size:17px">{esc(d)}</p></div></div>''' for i,(t,d,later) in enumerate(items))
    body = f'''
<section class="hero" style="background:var(--black);color:#F5F5F5"><div class="wrap split">
<div>
<p class="eyebrow" style="color:var(--orange)">Platinum · $97 one-time</p>
<h1 class="display" style="font-size:clamp(34px,4.8vw,56px);color:#fff">Leadership-level feedback <em>on your real calls.</em></h1>
<p class="lede" style="color:#C9C9C9">Everything you need to become the rep your manager never has to worry about, for less than one lost commission.</p>
<div class="buybox">{buy}<span class="meta" style="color:#A9A9A9">Platinum is offered inside the free Close Culture community. Join free to see when it opens.</span></div>
</div>
<div>{card(PLAT)}</div>
</div></section>

<section class="sec"><div class="wrap split" style="align-items:flex-start">
<div>
<p class="eyebrow">Who it's for</p>
<h2 class="h2">From the person who decides if a rep is ready.</h2>
<p class="lede" style="margin-bottom:0">Platinum is for closers and setters who want someone from the leadership side to look at their real calls, a clear read on which roles are worth taking, and a group of reps holding them to their numbers. It lives in a private area of the Close Culture community.</p>
</div>
<div class="box sand">
<p class="eyebrow">What I look for when I review your work</p>
<ul class="checks">
<li style="font-size:18px">Whether the buyer said it, or you assumed it</li>
<li style="font-size:18px">Where the call turned, and what you did next</li>
<li style="font-size:18px">What you'd change on the second try</li></ul>
</div>
</div></section>

<section class="sec panel"><div class="wrap">
<p class="eyebrow">What's inside</p>
<h2 class="h2" style="margin-bottom:32px">Eight parts. One price.</h2>
<div class="grid g2">{rows}</div>
<p class="small" style="margin-top:16px">"Added as released" means the part opens inside Platinum when it's finished. You get it at no extra cost.</p>
</div></section>

<section class="sec"><div class="wrap grid g2" style="gap:48px">
<div><p class="eyebrow">How it works</p><ol class="steps">
<li>Join the free Close Culture community.</li>
<li>When Platinum opens, join it from inside the community and get added to the private Platinum space.</li>
<li>Start your Proof Sprint by submitting a call or your numbers.</li>
<li>Show up to the monthly live session and check in with your pod.</li></ol></div>
<div><p class="eyebrow" style="color:var(--muted)">What it isn't</p><ul class="checks crosses">
<li>A promise of a job, placement, income or a higher close rate</li>
<li>Unlimited call reviews or ongoing 1:1 coaching</li></ul>
<p class="muted" style="font-size:18px;margin-top:16px">It gives you feedback on your work, a better read on roles, and people who check whether you did what you said you'd do.</p></div>
</div></section>

<section class="sec panel"><div class="narrow">
<h2 class="h2" style="margin-bottom:24px">Questions</h2>
{faq([
 ("Do I need any of the $27 courses first?", "No. Platinum stands on its own."),
 ("How do I get Platinum?", "Platinum is offered inside the free Close Culture community. Join free, and you'll see Platinum there when it opens."),
 ("How often is the live session?", "Once a month. It alternates between a group call review and a recruiter hot seat. Recordings stay in Platinum."),
 ("Will you find me a job?", "No. You get access to scored roles. After the Proof Sprint you can ask for an introduction, and it's still up to you and the company."),
 ("What if I join the cohort later?", "Join within 90 days of buying Platinum and your $97 comes off the cohort price."),
])}
</div></section>

<section class="sec center"><div class="wrap">
<h2 class="h2">For less than one lost commission.</h2>
<p class="lede">Platinum is offered inside the free Close Culture community. Join free and you'll see it there the day it opens.</p>
{buy}
<p style="margin:16px 0 0" class="small">Just starting on a new offer? <a href="/offer-activation/">Offer Activation</a> is $27.</p>
</div></section>

<div class="sticky-buy"><div class="wrap"><div><b>Platinum</b><div class="small">Inside the free community</div></div><a class="btn" data-link="skool" href="/#community-home">Join free</a></div></div>'''
    page("/platinum/", "Platinum | Close Culture", body,
         "Written feedback on your real work, vetted roles and a monthly live session. $97 one-time.", active="courses")

# ======================================================================
# WELCOME PAGES
# ======================================================================
def welcome_oa():
    body = f'''
<section class="sec" style="padding-top:72px"><div class="narrow center">
<p class="eyebrow">Payment received</p>
<h1 class="display" style="font-size:clamp(36px,5vw,56px)">You're in.</h1>
<p class="lede">Offer Activation is ready. Open it now and bookmark the page so you can come back to it any time.</p>
<a class="btn btn-lg" href="{OA_ACCESS}">Open Offer Activation {ARROW}</a>
<p class="small" style="margin-top:18px">Lost this page later? Email <a data-email data-subject="Offer Activation access" href="#"></a> from the address you paid with and you'll get your link.</p>
</div></section>



<section class="sec-sm center" style="padding-bottom:96px"><div class="narrow">
<h2 class="h2" style="font-size:28px">Talk your Offer Map through with other reps</h2>
<p class="lede" style="font-size:19px">The Close Culture community is free. Post your Offer Map in the Practice room.</p>
<a class="btn btn-ghost" data-link="skool" href="/#community">Join the free community {ARROW}</a>
</div></section>'''
    page("/welcome/offer-activation/", "You're in | Offer Activation", body, "Your purchase is confirmed.", noindex=True)

def welcome_plat():
    body = f'''
<section class="sec" style="padding-top:72px"><div class="narrow">
<div class="center">
<p class="eyebrow">Payment received</p>
<h1 class="display" style="font-size:clamp(36px,5vw,56px)">Welcome to Platinum.</h1>
<p class="lede">Platinum lives in a private space inside the Close Culture community. Here's how to get in.</p>
</div>
<ol class="steps" style="margin-top:24px">
<li><div><b>Join the free Close Culture community.</b><br><span class="muted">Use the same name you'll want me to see. <a data-link="skool" href="/#community">Join here</a>.</span></div></li>
<li><div><b>Send me your community name.</b><br><span class="muted">Email <a data-email data-subject="Platinum: add me" href="#"></a> from the address you paid with and tell me the name you joined with. I'll add you to the private Platinum space, usually within a day.</span></div></li>
<li><div><b>Start your Proof Sprint.</b><br><span class="muted">Instructions are pinned at the top of the Platinum space. Submit a recorded call or your numbers when you're ready.</span></div></li>
</ol>
<div class="center" style="margin-top:36px"><a class="btn btn-lg" data-email data-subject="Platinum: add me" href="#">Email me your community name {ARROW}</a></div>
<p class="small center" style="margin-top:18px">Keep this page. If you have a question, the same email works.</p>
</div></section>'''
    page("/welcome/platinum/", "Welcome to Platinum | Close Culture", body, "Your Platinum purchase is confirmed.", noindex=True)

# ======================================================================
# OA ACCESS PORTAL
# ======================================================================
LESSON_FILES = ["lesson-00-start-here","lesson-01-gather-what-you-have","lesson-02-build-the-offer-map",
  "lesson-03-product-knowledge-and-faq","lesson-04-buyer-signals","lesson-05-what-not-to-promise",
  "lesson-06-questions-for-the-owner","lesson-07-first-ten-conversations","lesson-08-practice-and-offer-card",
  "lesson-09-quiz","lesson-10-complete-and-next-step"]

COMPLETE = """# Offer Activation Complete

Attachments:
- none

---

You've finished Offer Activation.

You're done when your Offer Card is filled in and each line under "Before my first conversation" is ticked or has an open question attached. Open questions are fine. They mean you know exactly what to ask.

What to do next, if you want it:

Platinum is for reps who want feedback on how they actually apply this. In the Proof Sprint you submit a recorded call or your numbers, I write you feedback, and you redo one piece. You leave with a Readiness Summary you can show a manager or recruiter. Platinum also includes a list of vetted closing roles, one live session a month and accountability pods.

It's $97, one time, and it's offered inside the free Close Culture community. It doesn't promise a job, placement or results.

Not ready for that? Join the free Close Culture community. Post your Offer Map in the Practice room and talk it through with other reps working on their own offers.

[Join the free community]
"""

def md_to_html(txt):
    out, para, lst, ol = [], [], [], []
    def flush():
        nonlocal para, lst, ol
        if para: out.append("<p>" + " ".join(para) + "</p>"); para = []
        if lst: out.append("<ul>" + "".join(f"<li>{x}</li>" for x in lst) + "</ul>"); lst = []
        if ol: out.append("<ol>" + "".join(f"<li>{x}</li>" for x in ol) + "</ol>"); ol = []
    def inline(s):
        s = esc(s)
        for lab in ["Confirmed","My note","My best read","Check with owner","Sources disagree","Missing"]:
            s = re.sub(rf"^({re.escape(lab)}):", r"<b>\1:</b>", s)
        s = re.sub(r"^(Do this now:)", r"<b>\1</b>", s)
        return s
    for line in txt.split("\n"):
        st = line.strip()
        if st == "[Join Platinum]":
            flush(); out.append('<p><a class="btn" data-link="platCheckout" data-soon="Platinum opens soon" href="#">Join Platinum for $97</a> &nbsp;<a href="/platinum/">See everything inside</a></p>'); continue
        if st == "[Join the free community]":
            flush(); out.append('<p><a class="btn btn-ghost" data-link="skool" href="/#community">Join the free community</a></p>'); continue
        if not st: flush(); continue
        if st.startswith("- "):
            if para: flush()
            lst.append(inline(st[2:])); continue
        m = re.match(r"^(\d+)\. (.*)", st)
        if m:
            if para: flush()
            ol.append(inline(m.group(2))); continue
        if st.startswith("Do this now:"):
            flush(); out.append(f'<div class="dothis">{inline(st)}</div>'); continue
        para.append(inline(st))
    flush()
    return "\n".join(out)

QUIZ = [
 ("A price comes from a file nobody has marked current. How do you label it?", ["Confirmed","Check with owner","My note"], 1),
 ("Which word must every \"May indicate\" line use?", ["may","will","always"], 0),
 ("A buyer asks if they'll make their money back. What do you do?", ["Say most people do","Explain how the offer works and who it's built for, without promising a result","Change the subject"], 1),
 ("What do you do with a Missing line?", ["Guess and fill it in","Leave it blank and move on","Turn it into a question for the owner"], 2),
 ("In conversations 1 and 2, what's your main job?", ["Close fast","Listen and learn how buyers describe the problem","Test new objection handling"], 1),
 ("Two sources give different prices. A buyer asks the price. What do you say?", ["The newer price","The lower price","That you'll confirm the current price and get back to them"], 2),
 ("Your material says \"Gets you 30 new members in 90 days.\" Where does that line belong?", ["Offer Map, What changes","Don't Promise Sheet, Never promise","Safe to say"], 1),
]

def oa_access():
    base = os.path.join(SITE, "access", OA_TOKEN)
    files = os.path.join(base, "files")
    os.makedirs(files, exist_ok=True)
    for sub in ["assets","examples"]:
        for f in os.listdir(os.path.join(SRC, sub)):
            shutil.copy(os.path.join(SRC, sub, f), os.path.join(files, f))
    lessons = []
    for name in LESSON_FILES:
        txt = open(os.path.join(SRC, "whop", name + ".md")).read()
        if name.startswith("lesson-10"): txt = COMPLETE
        title = txt.split("\n",1)[0].lstrip("# ").strip()
        att = re.search(r"Attachments:\n(.*?)\n---", txt, re.S).group(1)
        atts = [a[2:].strip() for a in att.strip().split("\n") if a.startswith("- ") and a[2:].strip() != "none"]
        bodytxt = txt.split("---",1)[1].strip()
        lessons.append(dict(id=name, title=title, atts=atts, body=bodytxt))
    nav, sections = [], []
    for i, L in enumerate(lessons):
        short = L["title"].replace("Lesson ","").replace(". "," · ",1) if L["title"].startswith("Lesson") else L["title"]
        nav.append(f'<a href="#{L["id"]}" data-id="{L["id"]}"><span class="dot"></span><span>{esc(short)}</span></a>')
        if L["id"].startswith("lesson-09"):
            content = "<p>Seven questions. Pick an answer to see if it's right.</p><div class=\"quiz\">" + "".join(
              f'<div class="q"><p class="qq">{i2+1}. {esc(q)}</p>' + "".join(f'<button type="button" data-ok="{1 if j==ok else 0}">{esc(o)}</button>' for j,o in enumerate(opts)) + '<p class="fb"></p></div>'
              for i2,(q,opts,ok) in enumerate(QUIZ)) + "</div>"
        else:
            content = md_to_html(L["body"])
        dl = ""
        if L["atts"]:
            items = []
            for a in L["atts"]:
                label = a.rsplit(".",1)[0]
                label = re.sub(r"^\d+-","",label).replace("-"," ")
                label = label.replace("studio fill example","(Studio Fill example)").replace("studio fill examples all","All Studio Fill examples")
                ext = a.rsplit(".",1)[1].upper()
                items.append(f'<a class="file" href="files/{a}" download><span class="ext">{ext}</span><span>{esc(label[:1].upper()+label[1:])}</span></a>')
            dl = '<div class="files"><p class="eyebrow" style="font-size:13px;margin:0 0 10px">Downloads</p>' + "".join(items) + "</div>"
        nxt = f'<a class="btn" href="#{lessons[i+1]["id"]}" data-done="{L["id"]}">Mark done and continue {ARROW}</a>' if i+1 < len(lessons) else f'<button class="btn" type="button" data-done="{L["id"]}">Mark complete</button>'
        sections.append(f'<section class="lesson" id="{L["id"]}"><p class="eyebrow">{"Start" if i==0 else ("Finish" if i==len(lessons)-1 else f"Step {i} of {len(lessons)-2}")}</p><h2>{esc(L["title"])}</h2>{content}{dl}<div class="next">{nxt}</div></section>')
    head = '''<style>
.portal{display:grid;grid-template-columns:300px 1fr;gap:40px;max-width:1180px;margin:0 auto;padding:40px 24px 96px}
.side{position:sticky;top:84px;align-self:start;display:flex;flex-direction:column;gap:16px}
.side nav{display:flex;flex-direction:column;background:#fff;border:1px solid var(--line);border-radius:16px;padding:8px}
.side nav a{display:flex;gap:10px;align-items:flex-start;padding:9px 10px;border-radius:10px;color:var(--ink2);text-decoration:none;font-size:15px;font-weight:600;line-height:1.35}
.side nav a:hover{background:var(--sand);color:var(--ink)}
.side nav a.cur{background:var(--sand);color:var(--ink)}
.side .dot{flex:none;width:16px;height:16px;border-radius:50%;border:2px solid var(--line2);margin-top:2px}
.side a.done .dot{background:var(--orange);border-color:var(--orange)}
.prog{font-size:14px;color:var(--muted);font-weight:600}
.prog .bar{height:6px;background:var(--sand);border-radius:6px;margin-top:6px;overflow:hidden}
.prog .bar i{display:block;height:100%;background:var(--orange);width:0;transition:width .2s}
.lesson{background:#fff;border:1px solid var(--line);border-radius:20px;padding:40px;margin-bottom:24px;scroll-margin-top:90px}
.lesson h2{font-size:clamp(26px,3vw,34px);line-height:1.15;margin:0 0 18px;letter-spacing:-.01em}
.lesson p,.lesson li{font-size:18px;color:var(--ink2)}
.lesson ul,.lesson ol{padding-left:22px}
.dothis{background:#FFF4EA;border-left:4px solid var(--orange);padding:14px 18px;border-radius:8px;font-size:18px;margin:22px 0}
.files{margin-top:26px;display:flex;flex-direction:column;gap:8px}
.file{display:flex;gap:12px;align-items:center;padding:12px 14px;border:1px solid var(--line);border-radius:12px;text-decoration:none;color:var(--ink);font-weight:600}
.file:hover{background:var(--sand);color:var(--ink)}
.ext{font-size:12px;font-weight:800;background:var(--black);color:#fff;border-radius:6px;padding:3px 7px}
.next{margin-top:28px;padding-top:22px;border-top:1px solid var(--line)}
.q{border-top:1px solid var(--line);padding:16px 0}
.qq{font-weight:700;color:var(--ink)!important}
.q button{display:block;width:100%;text-align:left;margin:8px 0;padding:12px 14px;border:1.5px solid var(--line2);background:#fff;border-radius:10px;font:inherit;font-size:17px;cursor:pointer}
.q button:hover{background:var(--sand)}
.q button.right{border-color:#2e7d4f;background:#EAF6EE}
.q button.wrong{border-color:#b3412b;background:#FBECE8}
.fb{font-weight:700;margin:6px 0 0}
@media(max-width:900px){.portal{grid-template-columns:1fr}.side{position:static}.lesson{padding:26px}}
</style>'''
    body = f'''
<div style="background:var(--black)"><div class="wrap" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:32px;align-items:center;padding-top:40px;padding-bottom:40px">
<div><p class="eyebrow" style="color:var(--orange)">Your course</p><h1 style="color:#fff;font-size:clamp(32px,4vw,48px);line-height:1.05;margin:0 0 12px;font-weight:900">Offer Activation</h1><p style="color:#C9C9C9;font-size:18px;margin:0">Bookmark this page. It's your private access link, so please don't share it.</p></div>
<div style="max-width:440px">{card(PRODUCTS[0])}</div>
</div></div>
<div class="portal">
<aside class="side">
<div class="prog"><span id="progtxt">0 of {len(lessons)} done</span><div class="bar"><i id="progbar"></i></div></div>
<nav aria-label="Lessons">{"".join(nav)}</nav>
<a class="small" data-email data-subject="Offer Activation question" href="#" style="padding-left:4px">Questions? Email me</a>
</aside>
<div>{"".join(sections)}</div>
</div>
<script>
(function(){{
 var KEY="cc-oa-done", done={{}};
 try{{done=JSON.parse(localStorage.getItem(KEY)||"{{}}")}}catch(e){{}}
 var links=[].slice.call(document.querySelectorAll(".side nav a")), total=links.length;
 function paint(){{var n=0;links.forEach(function(a){{var d=!!done[a.dataset.id];a.classList.toggle("done",d);if(d)n++}});
  document.getElementById("progtxt").textContent=n+" of "+total+" done";document.getElementById("progbar").style.width=(n/total*100)+"%";}}
 function save(){{try{{localStorage.setItem(KEY,JSON.stringify(done))}}catch(e){{}}}}
 document.querySelectorAll("[data-done]").forEach(function(b){{b.addEventListener("click",function(){{done[b.dataset.done]=1;save();paint();if(b.tagName==="BUTTON")b.textContent="Completed";}})}});
 var io=new IntersectionObserver(function(es){{es.forEach(function(e){{if(e.isIntersecting){{links.forEach(function(a){{a.classList.toggle("cur",a.dataset.id===e.target.id)}})}}}})}},{{rootMargin:"-40% 0px -55% 0px"}});
 document.querySelectorAll(".lesson").forEach(function(s){{io.observe(s)}});
 document.querySelectorAll(".q").forEach(function(q){{q.querySelectorAll("button").forEach(function(b){{b.addEventListener("click",function(){{
  q.querySelectorAll("button").forEach(function(x){{x.classList.remove("right","wrong")}});
  var ok=b.dataset.ok==="1";b.classList.add(ok?"right":"wrong");q.querySelector(".fb").textContent=ok?"Right.":"Not quite. Try another.";}})}})}});
 paint();
}})();
</script>'''
    page(OA_ACCESS, "Offer Activation | Your course", body, "Your Offer Activation lessons.", noindex=True, head_extra=head)


# ======================================================================
# EXTRA $27 PRODUCTS. Each stays "Coming soon" until Justin calls the lessons
# final, the product is marked live in PRODUCTS, and its checkout key in
# links.js is filled in. Copy lives in <key>_spec.json, lessons in <key>_content.json.
# ======================================================================
def _token(key):
    f = os.path.join(ROOT, f"{key}_token.txt")
    if os.path.exists(f): return open(f).read().strip()
    t = f"{key}-" + secrets.token_hex(5); open(f, "w").write(t); return t

def build_product(key):
    S = json.load(open(os.path.join(ROOT, f"{key}_spec.json")))
    P = next(p for p in PRODUCTS if p["slug"] == S["slug"])
    tok = _token(key); access = f"/access/{tok}/"; name = P["title"]
    buy = f'<a class="btn btn-lg" data-link="{S["link_key"]}" data-soon="Opening soon" href="#">Get {esc(name)} for $27 {ARROW}</a>'
    li = lambda xs: "".join(f"<li>{x}</li>" for x in xs)
    box = lambda t, d: f'<div class="box" style="background:#151515;border-color:#262626;color:#F5F5F5"><h3>{t}</h3><p style="margin:0;color:#C9C9C9">{d}</p></div>'
    body = f'''
<section class="hero"><div class="wrap split">
<div>
<p class="eyebrow">{esc(name)} · $27</p>
<h1 class="display" style="font-size:clamp(36px,5vw,58px)">{S["h1"]}</h1>
<p class="lede">{S["lede"]}</p>
<div class="buybox">{buy}<span class="meta">{S["meta"]}</span></div>
</div>
<div>{card(P)}</div>
</div></section>
<section class="sec panel"><div class="wrap split" style="align-items:flex-start">
<div><p class="eyebrow">Why it matters</p><h2 class="h2">{S["why_h2"]}</h2><p class="lede" style="margin-bottom:0">{S["why_p"]}</p></div>
<div><p class="eyebrow">You'll leave with</p><ul class="checks">{li(S["leave"])}</ul></div>
</div></section>
<section class="sec"><div class="wrap split" style="align-items:flex-start">
<div><p class="eyebrow">How it works</p><h2 class="h2">{S["how_h2"]}</h2><p class="lede">{S["how_p"]}</p></div>
<ol class="steps">{li(S["steps"])}</ol>
</div></section>
<section class="sec dark"><div class="wrap">
<p class="eyebrow">What's inside</p>
<h2 class="h2" style="color:#fff;margin-bottom:36px">{S["inside_h2"]}</h2>
<div class="grid g3">{"".join(box(t, d) for t, d in S["inside"])}</div></div></section>
<section class="sec"><div class="wrap grid g2" style="gap:48px">
<div><p class="eyebrow">For you if</p><ul class="checks">{li(S["for_you"])}</ul></div>
<div><p class="eyebrow" style="color:var(--muted)">What it isn't</p><ul class="checks crosses">{li(S["isnt"])}</ul>
<p class="muted" style="font-size:18px;margin-top:16px">{S["isnt_note"]}</p></div>
</div></section>
<section class="sec panel"><div class="narrow"><h2 class="h2" style="margin-bottom:24px">Questions</h2>
{faq([tuple(x) for x in S["faq"]] + [
 ("How do I get it after I pay?", "Right after checkout you land on your access page with every lesson and download. Bookmark it. If anything goes wrong, email <a data-email href=\"#\"></a> and you'll get your link."),
 ("Is there a community?", "Yes. The Close Culture community on Skool is free and optional. You don't need it to use this course."),
 ("Can I get a refund?", "All sales are final, because you get every lesson and download the moment you pay. The two exceptions are a duplicate purchase and an access problem on our side that we can't fix. Email <a data-email href=\"#\"></a> with any question before you buy. See the <a href=\"/refund/\">sales policy</a>.")])}
</div></section>
<section class="sec center"><div class="wrap">
<div style="max-width:520px;margin:0 auto 32px">{card(P)}</div>
<h2 class="h2">{S["final_h2"]}</h2><p class="lede">{S["final_lede"]}</p>{buy}
</div></section>
<div class="sticky-buy"><div class="wrap"><div><b>{esc(name)}</b><div class="small">$27 one-time</div></div><a class="btn" data-link="{S["link_key"]}" data-soon="Opening soon" href="#">Get it</a></div></div>'''
    page(f"/{S['slug']}/", f"{name} | Close Culture", body, P["line"] + " $27.", active="courses", noindex=not P["live"])

    wb = f'''
<section class="sec" style="padding-top:72px"><div class="narrow center">
<p class="eyebrow">Payment received</p>
<h1 class="display" style="font-size:clamp(36px,5vw,56px)">You're in.</h1>
<p class="lede">{esc(name)} is ready. Open it now and bookmark the page so you can come back to it any time.</p>
<a class="btn btn-lg" href="{access}">Open {esc(name)} {ARROW}</a>
<p class="small" style="margin-top:18px">Lost this page later? Email <a data-email data-subject="{esc(name)} access" href="#"></a> from the address you paid with and you'll get your link.</p>
</div></section>
<section class="sec-sm center" style="padding-bottom:96px"><div class="narrow">
<h2 class="h2" style="font-size:28px">{S["welcome_h2"]}</h2>
<p class="lede" style="font-size:19px">{S["welcome_p"]}</p>
<a class="btn btn-ghost" data-link="skool" href="/#community">Join the free community {ARROW}</a>
</div></section>'''
    page(f"/welcome/{S['slug']}/", f"You're in | {name}", wb, "Your purchase is confirmed.", noindex=True)

    base = os.path.join(SITE, "access", tok); files = os.path.join(base, "files"); os.makedirs(files, exist_ok=True)
    for f in os.listdir(os.path.join(ROOT, f"{key}_files")):
        shutil.copy(os.path.join(ROOT, f"{key}_files", f), os.path.join(files, f))
    lessons = json.load(open(os.path.join(ROOT, f"{key}_content.json")))
    names = {"phone-card-1080x1920.png": "Phone card (save to your phone)", "printable-card.pdf": "Printable process card", "all-examples.pdf": "All finished examples"}
    def label(a):
        if a in names: return names[a]
        ext = a.rsplit(".",1)[1]
        l = re.sub(r"^\d+-", "", a.rsplit(".",1)[0]).replace("-example", " (example)").replace("-", " ")
        l = l[:1].upper() + l[1:]
        return l + (" (text version)" if ext == "txt" else "")
    nav, secs = [], []
    for i, L in enumerate(lessons):
        short = L["title"].replace("Lesson ","").replace(". "," · ",1) if L["title"].startswith("Lesson") else L["title"]
        nav.append(f'<a href="#{L["id"]}" data-id="{L["id"]}"><span class="dot"></span><span>{esc(short)}</span></a>')
        dl = ""
        if L["atts"]:
            dl = '<div class="files"><p class="eyebrow" style="font-size:13px;margin:0 0 10px">Downloads</p>' + "".join(
                f'<a class="file" href="files/{a}" download><span class="ext">{a.rsplit(".",1)[1].upper()}</span><span>{esc(label(a))}</span></a>' for a in L["atts"]) + "</div>"
        nxt = f'<a class="btn" href="#{lessons[i+1]["id"]}" data-done="{L["id"]}">Mark done and continue {ARROW}</a>' if i+1 < len(lessons) else f'<button class="btn" type="button" data-done="{L["id"]}">Mark complete</button>'
        step = "Start" if i==0 else ("Finish" if i==len(lessons)-1 else f"Step {i} of {len(lessons)-2}")
        secs.append(f'<section class="lesson" id="{L["id"]}"><p class="eyebrow">{step}</p><h2>{esc(L["title"])}</h2>{md_to_html(L["body"])}{dl}<div class="next">{nxt}</div></section>')
    css = re.search(r"<style>\n\.portal.*?</style>", open(os.path.join(SITE, "access", OA_TOKEN, "index.html")).read(), re.S).group(0)
    ab = f'''
<div style="background:var(--black)"><div class="wrap" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:32px;align-items:center;padding-top:40px;padding-bottom:40px">
<div><p class="eyebrow" style="color:var(--orange)">Your course</p><h1 style="color:#fff;font-size:clamp(32px,4vw,48px);line-height:1.05;margin:0 0 12px;font-weight:900">{esc(name)}</h1><p style="color:#C9C9C9;font-size:18px;margin:0">Bookmark this page. It's your private access link, so please don't share it.</p></div>
<div style="max-width:440px">{card(P)}</div>
</div></div>
<div class="portal">
<aside class="side">
<div class="prog"><span id="progtxt">0 of {len(lessons)} done</span><div class="bar"><i id="progbar"></i></div></div>
<nav aria-label="Lessons">{"".join(nav)}</nav>
<a class="small" data-email data-subject="{esc(name)} question" href="#" style="padding-left:4px">Questions? Email me</a>
</aside>
<div>{"".join(secs)}</div>
</div>
<script>
(function(){{
 var KEY="cc-{key}-done", done={{}};
 try{{done=JSON.parse(localStorage.getItem(KEY)||"{{}}")}}catch(e){{}}
 var links=[].slice.call(document.querySelectorAll(".side nav a")), total=links.length;
 function paint(){{var n=0;links.forEach(function(a){{var d=!!done[a.dataset.id];a.classList.toggle("done",d);if(d)n++}});
  document.getElementById("progtxt").textContent=n+" of "+total+" done";document.getElementById("progbar").style.width=(n/total*100)+"%";}}
 function save(){{try{{localStorage.setItem(KEY,JSON.stringify(done))}}catch(e){{}}}}
 document.querySelectorAll("[data-done]").forEach(function(b){{b.addEventListener("click",function(){{done[b.dataset.done]=1;save();paint();if(b.tagName==="BUTTON")b.textContent="Completed";}})}});
 var io=new IntersectionObserver(function(es){{es.forEach(function(e){{if(e.isIntersecting){{links.forEach(function(a){{a.classList.toggle("cur",a.dataset.id===e.target.id)}})}}}})}},{{rootMargin:"-40% 0px -55% 0px"}});
 document.querySelectorAll(".lesson").forEach(function(s){{io.observe(s)}});
 paint();
}})();
</script>'''
    page(access, f"{name} | Your course", ab, f"Your {name} lessons.", noindex=True, head_extra=css)
    return access

EXTRA_PRODUCTS = ["fu", "lrr", "iim", "stc", "ptp"]

# ======================================================================
# LEGAL + CONTACT
# ======================================================================
def legal(path, title, sections, draft=False):
    s = "".join(f"<h2 style=\"font-size:22px;margin:32px 0 8px\">{esc(h)}</h2>" + "".join(f"<p style=\"font-size:18px;color:var(--ink2)\">{p}</p>" for p in ps) for h, ps in sections)
    note = '<p class="note">DRAFT. Not yet approved by Justin. Replace this page before the site goes live.</p>' if draft else ""
    body = f'<section class="sec" style="padding-top:64px"><div class="narrow">{note}<p class="eyebrow">Close Culture</p><h1 class="h2" style="font-size:clamp(32px,4vw,44px)">{esc(title)}</h1><p class="small">Last updated December 2026</p>{s}</div></section>'
    page(path, f"{title} | Close Culture", body, title)

# GoHighLevel form embeds for the free downloads.
# Paste each form's full embed code between the triple quotes. While a slot is empty,
# that page keeps the current no-signup download button.
HL_FORMS = {
    "offer-entry-checklist": """<iframe src="https://api.leadconnectorhq.com/widget/form/iXDHcxNfzisFLZGJTh2S" style="width:100%;height:430px;border:none;border-radius:3px" id="inline-iXDHcxNfzisFLZGJTh2S" data-layout="{'id':'INLINE'}" data-trigger-type="alwaysShow" data-trigger-value="" data-activation-type="alwaysActivated" data-activation-value="" data-deactivation-type="neverDeactivate" data-deactivation-value="" data-form-name="Free download: Offer Entry Checklist" data-height="430" data-layout-iframe-id="inline-iXDHcxNfzisFLZGJTh2S" data-form-id="iXDHcxNfzisFLZGJTh2S" title="Free download: Offer Entry Checklist"></iframe><script src="https://link.msgsndr.com/js/form_embed.js"></script>""",
    "follow-up-decision-card": """<iframe src="https://api.leadconnectorhq.com/widget/form/ef4EYpOq2KszU28AAePU" style="width:100%;height:430px;border:none;border-radius:3px" id="inline-ef4EYpOq2KszU28AAePU" data-layout="{'id':'INLINE'}" data-trigger-type="alwaysShow" data-trigger-value="" data-activation-type="alwaysActivated" data-activation-value="" data-deactivation-type="neverDeactivate" data-deactivation-value="" data-form-name="Free download: Follow-Up Decision Card" data-height="430" data-layout-iframe-id="inline-ef4EYpOq2KszU28AAePU" data-form-id="ef4EYpOq2KszU28AAePU" title="Free download: Follow-Up Decision Card"></iframe><script src="https://link.msgsndr.com/js/form_embed.js"></script>""",
    "proof-statement-builder": """<iframe src="https://api.leadconnectorhq.com/widget/form/iCy3mfvRzowlTNSCGBo9" style="width:100%;height:430px;border:none;border-radius:3px" id="inline-iCy3mfvRzowlTNSCGBo9" data-layout="{'id':'INLINE'}" data-trigger-type="alwaysShow" data-trigger-value="" data-activation-type="alwaysActivated" data-activation-value="" data-deactivation-type="neverDeactivate" data-deactivation-value="" data-form-name="Free download: Proof Statement Builder" data-height="430" data-layout-iframe-id="inline-iCy3mfvRzowlTNSCGBo9" data-form-id="iCy3mfvRzowlTNSCGBo9" title="Free download: Proof Statement Builder"></iframe><script src="https://link.msgsndr.com/js/form_embed.js"></script>""",
}

def download_block(f):
    embed = HL_FORMS.get(f["slug"], "").strip()
    btn = f'<a class="btn btn-lg" href="{f["file"]}" download>Download free (PDF) {ARROW}</a>'
    if not embed:
        return ("Free download · no signup",
                f'<div class="buybox">{btn}</div><p class="small" style="margin-top:12px">Free. No email, no account.</p>')
    return ("Free download",
            f'''<div id="hl-form">{embed}<p class="small" style="margin-top:12px">Free. Your download opens as soon as you send the form.</p></div>
<div id="hl-done" style="display:none"><p class="lede" style="margin:0 0 14px">Thanks. Here's your download.</p><div class="buybox">{btn}</div></div>
<script>if(new URLSearchParams(location.search).get("sent")==="1"){{document.getElementById("hl-form").style.display="none";document.getElementById("hl-done").style.display="block";}}</script>''')

def freebie_pages():
    live = {p["slug"]: p["live"] for p in PRODUCTS}
    for f in FREEBIES:
        d = os.path.join(SITE, "free", f["slug"]); os.makedirs(d, exist_ok=True)
        override = os.path.join(ROOT, f["pdf"])
        srcpdf = override if os.path.exists(override) else os.path.join(ROOT, "..", "out", "free-skool", "assets", f["pdf"])
        shutil.copy(srcpdf, os.path.join(d, f["file"]))
        is_live = live.get(f["next_slug"], False)
        nxt_btn = (f'<a class="btn" href="/{f["next_slug"]}/">See {esc(f["next_title"])} {ARROW}</a>' if is_live
                   else f'<span class="pill" style="margin-right:10px">Coming soon</span><a class="btn btn-ghost" data-link="skool" href="/#community">Get notified</a>')
        dl_ey, dl_html = download_block(f)
        body = f'''
<section class="hero"><div class="wrap split">
<div>
<p class="eyebrow">{dl_ey}</p>
<h1 class="display" style="font-size:clamp(34px,4.8vw,54px)">{f["h1"]}</h1>
<p class="lede">{esc(f["lede"])}</p>
{dl_html}
</div>
<div>{card(f, eyebrow="Free download")}</div>
</div></section>
<section class="sec panel"><div class="wrap grid g2" style="gap:24px">
<div class="box"><p class="eyebrow" style="font-size:13px">Want the full process? · $27</p><h3>{esc(f["next_title"])}</h3><p class="muted" style="font-size:18px">{esc(f["next_desc"])}</p>{nxt_btn}</div>
<div class="box"><p class="eyebrow" style="font-size:13px">Want to talk it through?</p><h3>The free community</h3><p class="muted" style="font-size:18px">Post your page in the community and get feedback from reps working their own offers. The full Conversion Map course is in there too.</p><a class="btn btn-ghost" data-link="skool" href="/#community">Join free {ARROW}</a></div>
</div></section>
<section class="sec-sm"><div class="wrap"><p class="eyebrow">Other free downloads</p><div class="grid g2">{"".join(f2_card(x) for x in FREEBIES if x["slug"]!=f["slug"])}</div></div></section>'''
        page(f"/free/{f['slug']}/", f"Free {f['title']} | Close Culture", body, f["line"], active="courses")

def f2_card(x):
    return f'<a class="store-card" href="/free/{x["slug"]}/" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:center">{card(x, eyebrow="Free download")}<div class="body"><h3>{esc(x["title"])}</h3><p class="muted" style="margin:0;font-size:16px">{esc(x["line"])}</p></div></a>'

def community_page():
    def row(f, pill):
        return f'<div class="store-card">{card(f, eyebrow=f["ey"])}<div class="body"><span class="pill">{pill}</span><h3>{esc(f["title"])}</h3><p class="muted" style="margin:0;font-size:17px">{esc(f["line"])}</p></div></div>'
    body = f'''
<section class="hero"><div class="wrap split">
<div>
<p class="eyebrow">The free community</p>
<h1 class="display" style="font-size:clamp(36px,5vw,58px)">Learn the job <em>with reps doing it.</em></h1>
<p class="lede">The Close Culture community is free. It's where the courses, tools and practice rooms live, for setters and closers on high-ticket booked-call offers.</p>
<div class="buybox"><a class="btn btn-lg" data-link="skool" href="#">Join the free community {ARROW}</a></div>
<p class="small" style="margin-top:12px">Free. You answer a few short questions first so the room stays reps only.</p>
</div>
<div class="box" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:48px 32px;text-align:center">
<img src="/assets/skool-logo.png" alt="Skool" style="height:72px;width:auto">
<p style="margin:0;font-size:19px;color:var(--ink2);max-width:30ch">The community runs on Skool. Join from your phone or computer in under a minute.</p>
</div>
</div></section>
<section class="sec panel"><div class="wrap">
<p class="eyebrow">Free courses</p>
<h2 class="h2" style="margin-bottom:28px">Seven short courses. Start with 00.</h2>
<div class="grid g3">{"".join(row(f, "Free course") for f in FREE)}</div>
</div></section>
<section class="sec"><div class="wrap">
<p class="eyebrow">Tools and rooms</p>
<h2 class="h2" style="margin-bottom:28px">The parts that need other reps in the room.</h2>
<div class="grid g3">{"".join(row(f, "Community only") for f in COMMUNITY_ONLY)}</div>
</div></section>
<section class="sec panel center"><div class="wrap">
<img src="/assets/skool-logo.png" alt="Skool" style="height:44px;width:auto;margin:0 auto 24px">
<h2 class="h2">Free to join. Free to stay.</h2>
<p class="lede">You don't need to buy anything to take part. The <a href="/courses/">courses</a> are there if you want to go deeper.</p>
<a class="btn btn-lg" data-link="skool" href="#">Join the free community {ARROW}</a>
</div></section>'''
    page("/community/", "Free community | Close Culture", body, "The free Close Culture community on Skool for setters and closers.", active="community")

def links_page():
    def btn(href, title, sub, thumb="", attr="", cls=""):
        th = f'<span class="lk-thumb">{thumb}</span>' if thumb else ""
        return f'<a class="lk {cls}" href="{href}" {attr}>{th}<span class="lk-txt"><b>{title}</b><span>{sub}</span></span><span class="lk-go">{ARROW}</span></a>'
    head = '''<style>
/* ===== Link page look. Change these to restyle the whole page. ===== */
.lp{--lp-bg:#0B0B0B;--lp-card:#161616;--lp-line:#2a2a2a;--lp-ink:#F5F5F5;--lp-muted:#B8B8B8;--lp-accent:#C76B2B}
body{background:#0B0B0B}
.site-header,.site-footer{display:none}
.lp{background:var(--lp-bg);color:var(--lp-ink);min-height:100vh;padding:0 0 64px}
.lp-cover{height:170px;background:#141414 url(/assets/links-cover.jpg) center/cover no-repeat;position:relative;overflow:hidden}
.lp-cover img.wm{position:absolute;right:-30px;top:-20px;width:260px;opacity:.12}
.lp-in{max-width:520px;margin:0 auto;padding:0 20px}
.lp-avatar{width:112px;height:112px;border-radius:50%;border:4px solid var(--lp-bg);margin:-56px auto 0;background:#1c1c1c;overflow:hidden;display:grid;place-items:center;position:relative}
.lp-avatar img{width:100%;height:100%;object-fit:cover}
.lp-avatar img.fb{width:70%;height:auto;object-fit:contain}
.lp h1{text-align:center;font-size:26px;font-weight:900;margin:14px 0 4px;letter-spacing:-.01em}
.lp .tag{text-align:center;color:var(--lp-muted);font-size:16px;margin:0 auto 18px;max-width:34ch}
.lp-social{display:flex;justify-content:center;gap:10px;margin-bottom:26px}
.lp-social a{width:40px;height:40px;border-radius:50%;border:1px solid var(--lp-line);display:grid;place-items:center;color:var(--lp-ink);text-decoration:none;font-size:13px;font-weight:800}
.lp-social a[hidden]{display:none}
.lp-sec{font-size:12px;font-weight:800;letter-spacing:.16em;color:var(--lp-accent);margin:26px 4px 10px;text-transform:uppercase}
.lk{display:flex;align-items:center;gap:14px;background:var(--lp-card);border:1px solid var(--lp-line);border-radius:16px;padding:12px 14px;color:var(--lp-ink);text-decoration:none;margin-bottom:10px;transition:transform .12s,border-color .12s}
.lk:hover{transform:translateY(-1px);border-color:var(--lp-accent);color:var(--lp-ink)}
.lk-thumb{flex:none;width:56px;height:56px;border-radius:12px;overflow:hidden;display:grid;place-items:center;background:#222}
.lk-thumb img{width:100%;height:100%;object-fit:cover}
.lk-txt{display:flex;flex-direction:column;flex:1;min-width:0}
.lk-txt b{font-size:17px;line-height:1.25}
.lk-txt span{font-size:14px;color:var(--lp-muted);line-height:1.35;margin-top:2px}
.lk-go{flex:none;color:var(--lp-accent)}
.lk.hero-lk{flex-direction:column;align-items:stretch;padding:14px}
.lk.hero-lk .gc{width:100%}
.lk.hero-lk .row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:6px 4px 2px}
.lk.hero-lk .row b{font-size:18px}
.lk.orange{background:var(--lp-accent);border-color:var(--lp-accent);color:#050505}
.lk.orange .lk-txt span{color:#2a1406}.lk.orange .lk-go{color:#050505}
.lp-foot{text-align:center;color:#777;font-size:13px;margin-top:34px}
.lp-foot a{color:#999}
</style>'''
    oa = PRODUCTS[0]
    body = f'''<div class="lp">
<div class="lp-cover"><img class="wm" src="/assets/cc-mark.png" alt=""></div>
<div class="lp-in">
<div class="lp-avatar"><img src="/assets/profile.jpg" alt="Justin" onerror="this.onerror=null;this.src='/assets/cc-mark.png';this.className='fb'"></div>
<h1>Justin · Close Culture</h1>
<p class="tag">I help setters and closers get ready for real offers, from the leadership side of the table.</p>
<div class="lp-social">
<a data-social="instagram" href="#" aria-label="Instagram" hidden>IG</a>
<a data-social="youtube" href="#" aria-label="YouTube" hidden>YT</a>
<a data-social="linkedin" href="#" aria-label="LinkedIn" hidden>in</a>
<a data-social="tiktok" href="#" aria-label="TikTok" hidden>TT</a>
</div>

<div class="lp-sec">Start here</div>
{btn("#", "Join the free community", "Seven free courses for reps on Skool", '<img src="/assets/skool-logo.png" alt="" style="object-fit:contain;padding:8px;background:#fff">', 'data-link="skool"', "orange")}

<div class="lp-sec">New offer? Start with this</div>
<a class="lk hero-lk" href="/offer-activation/">{card(oa)}<div class="row"><b>Offer Activation</b><span style="color:var(--lp-accent);font-weight:800">$27</span></div><span style="color:var(--lp-muted);font-size:14px;padding:0 4px">Get clear on a new offer in one page before your first call.</span></a>

<div class="lp-sec">Free downloads</div>
{"".join(btn(f"/free/{f['slug']}/", esc(f["title"]), esc(f["who"]), '<img src="/assets/cc-mark.png" alt="" style="object-fit:contain;padding:10px">') for f in FREEBIES)}

<div class="lp-sec">More</div>
{btn("/courses/", "All courses", "The full store, including Platinum", '<img src="/assets/cc-mark.png" alt="" style="object-fit:contain;padding:10px">')}
{btn("#", "Book a call with me", "1:1 coaching or the cohort", '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#C76B2B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>', 'data-link="booking"')}
{btn("/", "closeculture.io", "The main site", '<img src="/assets/cc-mark.png" alt="" style="object-fit:contain;padding:10px">')}

<p class="lp-foot">&copy; <span data-year>2026</span> Close Culture · <a href="/refund/">All sales final</a> · <a href="/privacy/">Privacy</a></p>
</div></div>
<script>
(function(){{var S=(window.CC_LINKS||{{}}).social||{{}};document.querySelectorAll("[data-social]").forEach(function(a){{var u=S[a.dataset.social];if(u){{a.href=u;a.hidden=false;a.target="_blank";a.rel="noopener"}}}})}})();
</script>'''
    page("/links/", "Justin · Close Culture", body, "Courses, free downloads and the free community for setters and closers.", head_extra=head)

def legal_pages():
    legal("/refund/", "Sales policy: all sales are final", [
      ("The short version", ["All Close Culture products are digital and delivered instantly. Because you get every lesson and download the moment you pay, all sales are final. The only refunds are the two cases below: a duplicate purchase, or an access problem on our side that we can't fix."]),
      ("Before you buy", ["Each product page explains what's inside, who it's for and what it isn't. Read it and the FAQ first. If you have a question, email <a data-email data-subject=\"Question before buying\" href=\"#\"></a> before you buy and you'll get an answer."]),
      ("If something isn't working", ['If you can\'t open your course or a download won\'t open, email <a data-email data-subject="Access problem" href="#"></a> and we\'ll fix it or resend your access. If it\'s a problem on our side that we can\'t fix, we\'ll refund you.']),
      ("Duplicate purchases", ['If you accidentally buy the same product twice, email <a data-email data-subject="Duplicate purchase" href="#"></a> and we\'ll refund the duplicate.']),
      ("What this covers", ["Every course and digital product sold on closeculture.io. Platinum, when it opens inside the Close Culture community, follows the same policy."]),
    ], draft=False)
    legal("/terms/", "Terms of use", [
      ("Who we are", ["Close Culture sells online courses and coaching for sales reps. When you buy on this site, Close Culture is the seller. Payments are processed by Stripe."]),
      ("Your access", ["When you buy a course, you get personal access to its lessons and downloads. Your access link is for you. Please don't share it, resell the material or post it publicly. We may end access that's being shared."]),
      ("No promises of results", ["Our courses teach skills and methods. We don't promise a job, placement, income, close rate or any other result. Your results depend on your offer, your company and the work you put in."]),
      ("Community and live sessions", ["The Close Culture community runs on Skool. Paid tiers inside it, and any live sessions, are described on their own pages when they open. Be respectful. We may remove anyone who harasses others or shares other members' information."]),
      ("All sales are final", ['Because our products are digital and delivered instantly, all sales are final. See the <a href="/refund/">sales policy</a>.']),
      ("Changes", ["We may update these terms. The date at the top shows the latest version."]),
      ("Contact", ['Questions: <a data-email href="#"></a>.']),
    ], draft=False)
    legal("/privacy/", "Privacy policy", [
      ("Who we are", ["Close Culture is run by Justin Newsom in Columbus, Ohio. This page explains what personal information we collect, why, how long we keep it, and what you can ask us to do with it. Questions go to <a data-email data-subject=\"Privacy request\" href=\"#\"></a>."]),
      ("What we collect", [
        "When you buy: Stripe collects your name, email and payment details to process the payment. We receive your name, email and what you bought. We never see or store your full card number.",
        "When you ask for a free download: your first name, your email, which download you asked for, and whether you said yes to marketing emails.",
        "When you book a call or get in touch: your name, email, the time you picked, and anything you tell us about your role, your offer or what you need help with.",
        "When you send a call or your work for review: the recording or file you send, such as a call recording you share for grading or a Proof Sprint submission in Platinum, plus any notes you add.",
        "When you join the community on Skool: Skool holds your profile, your answers to the join questions and anything you post.",
        "When you visit the site: our host, Netlify, keeps basic technical logs, such as your IP address, browser type and the pages you opened, to keep the site running and secure. The forms on this site are run by GoHighLevel and checkout is run by Stripe, and both may use cookies to work properly. We don't run advertising trackers on this site."]),
      ("How we use it", [
        "To give you access to what you bought or downloaded, answer your questions, run the calls you book and let you into the community if you join.",
        "Call recordings and Proof Sprint submissions are used only to review your work and give you feedback. We don't use them in marketing, share them in the community or show them to anyone else unless you give separate permission for that specific use. Please remove buyer names and other private details before you send anything.",
        "We keep your name, email and what you bought or downloaded in our customer records so we can deliver it and follow up about it.",
        "Marketing emails only go to people who ticked the separate yes box on a free download form. Every marketing email has an unsubscribe link. If you didn't tick it, you'll only get the download and emails about something you bought or asked for.",
        "We don't sell your information or share it with anyone for their own marketing."]),
      ("Tools that help us", [
        "We use these services to run Close Culture: Stripe for payments, GoHighLevel for customer records, forms and emails, Skool for the community, Google Calendar for booking calls, and Netlify to host this site. Each has its own privacy policy.",
        "We also use AI tools, including Claude by Anthropic, to help run the business. When Justin asks, Claude can access our Stripe and Skool accounts to review or set something up. It doesn't keep a separate copy of your data and doesn't use it for anything else."]),
      ("How long we keep it", [
        "Payment and accounting records: seven years, because tax and accounting rules require it.",
        "Free download and contact details: until you unsubscribe and ask us to delete them, or two years after your last contact with us, whichever comes first.",
        "Call recordings and Proof Sprint submissions: 90 days after your feedback is delivered, then deleted.",
        "Emails you send us: two years.",
        "Course access and Skool membership: for as long as you have access. You can leave the community at any time.",
        "Course progress: only in your own browser, and you can clear it any time."]),
      ("Your choices", [
        "Email <a data-email data-subject=\"Privacy request\" href=\"#\"></a> to ask what we hold about you, to correct it or to have it deleted. We'll reply within 30 days and do it, with one exception: payment and accounting records from Stripe have to be kept for seven years, so those stay until that period ends.",
        "You can stop marketing emails at any time with the unsubscribe link, or by replying to any email."]),
    ], draft=False)
    body = f'''<section class="sec" style="padding-top:64px"><div class="narrow">
<p class="eyebrow">Contact</p><h1 class="h2" style="font-size:clamp(32px,4vw,44px)">Get in touch</h1>
<p class="lede">Questions about a course, your access or working together. Email is the fastest way to reach me.</p>
<div class="grid g2">
<div class="box"><h3>Email</h3><p class="muted">Replies within one business day.</p><a class="btn" data-email href="#"></a></div>
<div class="box"><h3>Work with me</h3><p class="muted">For the cohort or 1:1 coaching, book a call.</p><a class="btn btn-dark" data-link="booking" href="#">Book a call {ARROW}</a></div>
</div>
<p class="small" style="margin-top:24px">Close Culture · Columbus, Ohio</p>
</div></section>'''
    page("/contact/", "Contact | Close Culture", body, "Contact Close Culture.")

def extras():
    from PIL import Image
    mark = Image.open(os.path.join(ROOT, "..", "cc-mark.png")).convert("RGBA")
    mark.save(os.path.join(SITE, "assets", "cc-mark.png"))
    shutil.copy(os.path.join(ROOT, "skool-logo.png"), os.path.join(SITE, "assets", "skool-logo.png"))
    fav = Image.new("RGBA", (64, 64), (11, 11, 11, 255))
    m = mark.copy(); m.thumbnail((52, 52)); fav.paste(m, ((64-m.width)//2, (64-m.height)//2), m)
    fav.save(os.path.join(SITE, "assets", "favicon.png"))
    og = Image.new("RGB", (1200, 630), (250, 250, 248))
    m2 = mark.copy(); m2.thumbnail((420, 420)); og.paste(m2, ((1200-m2.width)//2, (630-m2.height)//2), m2)
    og.save(os.path.join(SITE, "assets", "og.png"))
    open(os.path.join(SITE, "robots.txt"), "w").write("User-agent: *\nDisallow: /access/\nDisallow: /welcome/\n")
    page("/404/", "Page not found | Close Culture",
         '<section class="sec center"><div class="narrow"><p class="eyebrow">404</p><h1 class="h2">That page isn\'t here.</h1><p class="lede">It may have moved. Start from the homepage.</p><a class="btn btn-lg" href="/">Go to the homepage</a></div></section>', "Not found", noindex=True)
    shutil.copy(os.path.join(SITE, "404", "index.html"), os.path.join(SITE, "404.html"))

if __name__ == "__main__":
    if os.path.exists(SITE):
        for n in os.listdir(SITE):
            if n == "assets": continue
            p = os.path.join(SITE, n)
            shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    extras(); homepage(); store(); oa_lander(); plat_lander(); welcome_oa(); oa_access(); [print(k, build_product(k)) for k in EXTRA_PRODUCTS if os.path.exists(os.path.join(ROOT, f'{k}_spec.json'))]; freebie_pages(); links_page(); legal_pages()
    print("built. OA access path:", OA_ACCESS)
