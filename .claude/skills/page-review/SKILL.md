---
name: page-review
description: Review one page of unvibe.org from screenshots and PostHog analytics, then make 1 to 3 small improvements and stage them as a pull request. Use when asked to "review a page", "improve the newsletter page", run the regular page review, or given a page URL to look at and improve. Not for new pages, redesigns, or new sections.
---

# Page review

Look at one page the way a visitor sees it, check what the numbers say about it,
and make one to three small changes that should help. Small means a reviewer can
judge each change from a screenshot in under a minute.

The output is a staged change, never a live one. Homepage changes are 🟡 Stage in
`../workshops/2-marketing/GATES.md`: you open the PR, a human merges.

## Inputs

- **Page.** A URL, either the live site (`https://unvibe.org/<path>`) or a local
  preview (`http://localhost:4321/<path>`). If none is given, take the next page in
  the rotation below.
- **Mode.** `pr` (default for a scheduled run): branch, commit, open a PR.
  `local`: edit the working tree only, no commit, no push. Use `local` whenever the
  person asking says not to commit or push, or the branch belongs to someone else.

Rotation, one page per run, in this order: `/`, `/newsletter/`, `/guide/`,
`/blog/`, the newest workshop page. Read `docs/page-review-log.md` to see which
page came last and start after it. If the log doesn't exist, start at `/`.

## Before you start

1. Read `AGENTS.md`. Copy changes follow the unvibe writing guide at
   `../workshops/.agents/skills/unvibe-writing/SKILL.md`. **If you cannot read
   it, change no copy:** limit yourself to layout and style changes and say so in
   the report. For this skill, that replaces the "stop and tell the user" rule in
   `AGENTS.md`, because a scheduled run has nobody to tell.
2. Skip the run if a previous page-review PR is still open
   (`gh pr list --search "page-review in:title" --state open`). Report that
   instead of stacking a second one.
3. Read the page's last entries in `docs/page-review-log.md`, so you don't redo
   or undo a change that is still being measured.

## Step 1: Look at the page

Take full-page screenshots at two widths: desktop 1440×900 and phone 375×812.
Use the built-in browser if you have one. Otherwise use a one-off Playwright
script. Playwright is not a dependency of this repo: in a cloud environment
`require('playwright')` works as installed; on a Mac, run the script with
`npx -y -p playwright node shot.js` and run `npx playwright install chromium`
once if the browser is missing. Use `deviceScaleFactor: 1`. Scroll the whole page; content
below the fold counts.

Look at each screenshot yourself and write down what a first-time visitor would
notice. Check at least:

- **The main action.** Which action does the page want (book a call, subscribe,
  read on)? Is it the most visible thing, or does something else win?
- **Hierarchy.** Does the eye go headline → point → action? Anything that looks
  disabled, cramped, or like a footnote when it isn't?
- **Empty or broken space.** Large blank areas at desktop width, overflow or
  awkward wrapping on the phone, images cropped badly.
- **Staleness.** Dates, event titles, or "next workshop" text that has passed.
- **Trust.** Is it clear who is behind it?

## Step 2: Read the numbers

Use the PostHog connector: organization **unvibe**, project **289357** (EU). The
connector may open another organization first (langmail); switch for this
session only, read only, and create nothing (no insights, dashboards, flags).
Filter on `properties.$host = 'unvibe.org'` so preview and localhost traffic
don't count. Take the page's path, last 28 days, compared with the 28 days
before. Get what is there; don't invent a metric the data can't support.

- Pageviews and unique visitors for the path.
- How visitors arrive: `$referring_domain` and UTM properties on `$pageview`.
- How far they get: `$prev_pageview_max_scroll_percentage` on `$pageleave`.
- Where they go next: the next `$pageview` path in the same `$session_id`, only
  with at least ~50 visits.
- The page's conversion events and how many visitors fire them:
  `workshop_booking_initiated` (property `placement`) and
  `newsletter_subscription_completed` (property `placement`).
- For newsletter signups, compare with MailerLite (form `183629273017354022`):
  signups versus confirmed subscribers.

If PostHog is unreachable, or the page has fewer than ~50 visits in the window,
say so and base the changes on the screenshots alone. Label them as such.

When the target is `localhost`, the analytics are for the same path on
`unvibe.org`.

## Step 3: Pick one to three changes

From what you saw and measured, choose at most three changes. Rank by expected
effect on the page's main action, and prefer the cheapest fix for the biggest
problem. Each change must be:

- **Small.** Copy, spacing, sizes, colors, button styles, order of existing
  sections, removing something stale. One component or one page file.
- **Tied to evidence.** Every change names the screenshot detail or number that
  motivates it.
- **Measurable later.** Say which number should move if it works. Under ~50
  visits, write "Watch: none at this traffic, check the screenshot" instead.
- **Consistent with the site.** A fix that would make this page differ from the
  others (layout width, header, shared components) is a site-wide decision: put
  it under "ideas for a human". Where the site has already settled a pattern
  (the main action on a page is the filled amber button), apply it.

Out of bounds, even when the screenshot suggests it: new pages or sections,
redesigns, pricing, legal text (privacy, imprint), new photos of people (photo
consent is human-only, see `GATES.md` and the photo READMEs in the workshops
repo), testimonials or named quotes, tracking changes, dependencies. Put those in
the report as "ideas for a human" instead.

## Step 4: Make the changes

1. In `pr` mode, branch from the latest `main`: `page-review/<YYYY-MM-DD>-<page>`.
2. Edit. Reuse the site's CSS variables (`--amber`, `--text-secondary`, ...) and
   existing components; don't add new colors or fonts.
3. `npm run build` must pass.
4. Serve the build (`npx astro preview --port <free port>`) and take the same two
   screenshots again. Look at them. A change you haven't seen rendered isn't done.

## Step 5: Stage and report

In `pr` mode, commit, push, and open a PR titled `page-review: <page>: <short
summary>`. Never merge, never enable auto-merge. In `local` mode, stop after Step 4.

Append to `docs/page-review-log.md` (create it if missing):

```markdown
## <YYYY-MM-DD> <page>
- Change: <what>; Watch: <metric, value before>
```

The PR body (or the report in `local` mode) has:

1. **What I saw**: 2 to 4 bullets from the screenshots, before images attached or
   linked.
2. **What the numbers say**: the figures you used, with the window.
3. **Changes**: for each, what changed, why, and which number should move.
4. **Ideas for a human**: anything out of bounds that looked worth doing.
5. **Not checked**: anything you couldn't verify (no analytics, no phone
   screenshot, writing guide unreachable).
