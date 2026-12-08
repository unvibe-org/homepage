# Blog

## Intent

A blog on unvibe.org for posts about unvibing an AI-built project. The reader
is the operator described in `workshops/2-marketing/blog/target-reader-profile.md`:
a founder or operations lead, not a software engineer, whose company runs an
internal tool built with Lovable or a similar tool. A reader who has the same
problem takes the production readiness check or writes to us.

## Goals

- `/blog/` lists every post, newest first.
- `/blog/<slug>/` shows one post and ends with the two next steps.
- Adding a post means adding one Markdown file.

## Non-goals

- Tags, categories, search, comments, pagination, RSS.
- Pulling posts from the workshops repo at build time.

## Anti-goals

- A post that ends on "Book a workshop". That button is for engineering
  managers; the blog reader is not one.

## Approaches

- **A. Astro content collection (chosen).** Markdown in `src/content/blog/`,
  one layout for every post, one index page. Cost: the published copy can
  drift from the draft in the workshops repo.
- B. Read posts from the workshops repo at build time. One source, but CI
  needs a token for a private repo, and drafts would ship unreviewed.
- C. One hand-written `.astro` page per post, like `/guide/`. No pipeline,
  but every post is HTML and the index is kept by hand.

## Design

- **Source of truth.** The draft lives in `workshops/2-marketing/blog/`. The
  copy in `src/content/blog/<slug>.md` is what gets published; it changes by
  PR like the rest of the site. `AGENTS.md` says so.
- **Frontmatter.** `title`, an optional `subtitle` (shown under the
  title on the post page), an optional `agentPrompt` (a prompt
  the reader can copy into a coding agent, shown under the subtitle), `description` (meta and index teaser), `date`.
  The slug is the file name without the date.
- **Index `/blog/`.** Same shell as `/guide/`: the terminal prompt line
  (`$ ls blog/`), a short headline, then one row per post with date, title,
  and teaser.
- **Post page.** Prompt line (`$ cat <slug>.md`), date and reading time,
  title, subtitle, the copy box for `agentPrompt`, then the body set for reading: narrower column, larger line height,
  amber section headings, numbered steps with the step name in bold on its
  own line.
- **The reader's questions.** A list wrapped in `<div class="fears">`, each
  item opening with the question in bold, shows the question in large type
  and the explanation below it. For the questions a reader should
  recognize as their own while skimming.
- **Report template.** `public/report-template.html` is the page the agent
  prompt of the Lovable post fills in: the scorecard of all steps, in the
  site's look, with a contact link on every step that needs a developer.
  Its top comment tells the agent how to fill it in.
- **End of every post.** A card with the primary button "Take the production
  readiness check →" (`https://tally.so/r/QK9d4p`) and a secondary link
  "Or write to us" (`contactEmail` in `src/data/blog.ts`).
- **Header.** A "Blog" link next to "the guide". On blog pages the header
  button points to the readiness check instead of the booking call.
- **Analytics.** PostHog events for the check, the contact link, and a copied
  agent prompt (`agent_prompt_copied`), with the post slug.

## Left to the builder

- Exact spacing, type sizes, and the mobile layout, within the existing
  tokens in `global.css`.
- The index headline and the blog's meta description, written to the
  `unvibe-writing` skill.
