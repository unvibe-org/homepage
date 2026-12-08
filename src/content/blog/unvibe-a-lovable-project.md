---
title: How to unvibe a Lovable project
subtitle: Or any other vibe-coded project.
description: Two companies came to depend on an internal tool built with Lovable. These are the steps we took to make it reliable, secure, and ready to grow, in the order we took them.
date: 2026-11-24
agentPrompt: |
  Read https://unvibe.org/blog/unvibe-a-lovable-project/ and help me apply it to this project.

  1. Look at the repository first: the stack, where the database lives, and what is already in place (Git, CI, tests, pre-commit hooks, AGENTS.md).
  2. Ask me whether I write code myself and whether a developer works on this project.
  3. Make a to-do list from the steps in the article, in the article's order. For each step, note whether it is done, what is missing, and who can do it: you, me, or a developer.
  4. Change nothing in the code until step 1 of the article is done: the data is backed up and one restore has been tested.
  5. Work through the list one step at a time. Make each change on its own branch, explain it to me in plain words, and wait for my OK before the next step.
  6. Ask me before you delete anything, change the database, or touch keys, passwords, or user data. Never run anything against the production database.
  7. When a step needs a developer, or you find a security problem such as an exposed API key or a table without access rules, stop. Tell me what the risk is and what a developer would do about it. If I have no developer, point me to the section "Where we can help" in the article.
  8. At the end, give me a short report: what is done, what is still open, and which risks remain.
---

We recently had two engagements with companies that solved an internal problem with a vibe-coded project and over time the vibe-coded project became crucial for their business. Along with this relevance, not only the price tag of the used tool became really high, but also questions and fears came up. Each of them has a name in software engineering:

- "Is the app down again?" That's _Reliability_, the ability of a system to keep working correctly, even when parts of it fail.
- "Is our system secure enough to handle all of our internal data?" That's _Security_, the ability of a system to keep its data confidential and intact, and to stay available to the people who need it.
- "Will our next change break the whole system (again)?" That's _Maintainability_, the ability of a system to be changed without breaking the features that already work.
- "Is our system safe to continue growing?" That's _Scalability_, the ability of a system to handle more users and more data while staying fast and affordable.

Altogether those abilities are considered to be the non-functional requirements of a system, and it's exactly those that get very little attention when a project is vibe-coded.

However, it's usually never too late to start taking care of those. Our team recently was tasked exactly with that job in two different projects.

The order of the steps is deliberate. First, we make sure that everything that has been built so far keeps on running, which is _Reliability_. Then we work on _Security_, because fixing a security issue means changing the system, and those changes need the safety net from the first steps. _Maintainability_ and _Scalability_ come last, since they pay off over months and only for a system that runs and keeps its data safe. Here's how we did it:

## A The basics

Each step says who can do it: you on your own, you with a prompt to a coding agent, or a developer.

1. **Back up your data and test the restore**

   _You can switch on the backups yourself. Ask a developer for the first restore._ Before anything else changes, make sure the data survives. Find out where your database lives and whether it is backed up every day. Then restore one backup into a copy of the database, to see that it contains what you need. Only a restore shows that a backup works.

2. **Bring the project to a version control system**

   _You can do this yourself._ A version control system such as Git keeps every version of the code, along with who changed what and when. Lovable's GitHub integration pushes every change made in Lovable to a Git repository and keeps the two in sync. From then on every change can be looked at and undone, and the code no longer lives only inside one tool. All of the following steps build on this repository.

3. **Use a different tool on top of your vibe-coding toolset (e.g. Lovable)**

   _You can do this yourself._ A coding agent like Claude Code or Codex runs on your computer and works directly on the repository. It can run the build, the tests, and any script you give it, and it follows the rules you write down for it. Most of the following steps need exactly that. The team can keep using Lovable, since both tools work on the same repository.

4. **Get rid of unused code and duplicated tooling**

   _You can do this with a prompt._ Unused code has always been the enemy of good software engineering, even before AI-assisted coding. Nowadays it's even more damaging because an AI without the right tooling has no clue that this code is not actually used. Ask the coding agent to find code that nothing uses anymore and to remove it in small steps, one change at a time.

5. **Enable a very basic CI**

   _Hand this to a developer._ CI (continuous integration) is a service, for example GitHub Actions, that runs a set of checks automatically on every change before it reaches production. In the beginning three checks are enough: the project builds, the parts of the code fit together (the type check), and a few quick tests show that the most important pages still work (smoke tests). One test that opens the app, logs in, and loads the main page already catches most changes that break the whole system (80/20 rule). Additionally, the CI gives the coding agent feedback: it sees the failing check and can fix the problem before anyone reviews the change.

6. **Integrate agentic review**

   _Ask a developer to set it up once. After that it runs on its own._ Once an agent writes most of the code, nobody reads every line anymore. A pull request is a proposed change that waits for approval before it goes live. An agentic review lets a second agent review every pull request before it is merged. Claude Code and Codex both offer this on GitHub. It catches many of the obvious mistakes, for example a missing permission check, a leaked API key, or a function that already exists elsewhere in the code.

7. **Enable pre-commit hooks**

   _Hand this to a developer._ A commit saves a change in Git. Pre-commit hooks run fast checks on the computer just before that, for example formatting, style rules (linting), and a scan for passwords and API keys. They catch a problem seconds after it was introduced. When the agent makes the commit, it sees the failing hook and fixes the problem on its own.

8. **Clean up AGENTS.md and all other existing documentation**

   _You can do this with a prompt._ `AGENTS.md` is the file that tells a coding agent how the project works. Documents are becoming more important than code, especially process documentation. A coding agent reads `AGENTS.md` and the other documents in the repository before it starts a task and treats what they say as true. For that reason, outdated and out-of-sync documents can be very hurtful for AI coding tools: the agent follows rules that no longer apply or builds a feature that already exists. A list of implemented features helps here, because it tells the agent, and every new person on the team, what the system already does.

9. **Risk audit and security assessment**

   _Hand this to a developer with security experience._ Look at the whole system for what could go wrong, for example API keys in the code that runs in the browser, database tables without access rules, or server addresses that anyone on the internet can call. Address critical issues right away, keep a list of the open issues, and work on them on a regular basis.

Now we can already make changes in a more reliable way.

## B Advanced

1. **Streamline software development lifecycle**

   _A developer sets it up. After that, you and the agent use it._ With the basics in place, every change can follow the same path: an issue describes it, a branch and a pull request carry it, the CI and the agentic review check it, and a preview environment (a copy of the app) lets someone try it before it goes live. The path is the same for a person and for an agent. For that reason, an agent can take a whole issue on its own, and a person only reviews the result.

2. **Review and streamline the data model**

   _Hand this to a developer._ The data model is the structure of the database: which tables exist and how they relate. A vibe-coded data model tends to grow one prompt at a time: duplicated tables, columns nobody uses anymore, or data stored as free text where a relation belongs. In our experience this is where scalability problems start. It is also where a mistake costs the most, because it can destroy data. Therefore, take a backup before every change, change the database only through migrations (small scripts stored with the code, each making one change), and test each migration against a copy of the production data first.

## What changed for our two clients

At the back-office client, bug reports went down by more than 80 percent. The person who built the tool put it like this:

> Since I went on vacation, one bug was escalated to me, and that was a user error. I think it was mainly the CI and the switch to Claude that led to this.

## Where we can help

Every step above can be done while the tool stays in use, and none of them needs a rewrite. Some of you want to do most of it yourselves. For you, we look at the tool together, write down the risks and the concrete to-dos, and leave you prompts you can run again on your own. Others want someone else to take care of it. For you, we do the work and hand back a tool that keeps running. Either way, the first step is a short call.
