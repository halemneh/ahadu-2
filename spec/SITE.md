# Ahadu — the website

> Normative for `tools/site/`. Where this document and the code disagree, the
> code is wrong. Companion to `TOOLING.md`, which covers the CLI and the
> playground; this covers the public site at **ahaducode.com**.

## 1. What the site is for

Ahadu exists so that someone can learn to program **in Amharic**. The site is
where that happens: it is the teaching surface, and the reference is secondary
to it.

That sets the priorities. A lesson that teaches is worth more than a page that
documents. Every idea is introduced by a program the reader can run and change
on the page. Nothing is explained in prose that could be shown by running two
lines of code.

## 2. The commitment that shapes everything

**Every Ahadu snippet on the site is executed by the real interpreter at build
time, and the build fails if a snippet's output is not what the page claims.**

This is not a nicety. v1 shipped a documented, 7,600-test, demonstrably wrong
language: conditionals were inverted and nothing caught it, because the tests
asserted on tree shapes and the documentation was prose nobody ran
(`CHANGES-FROM-V1.md`, C01). A teaching site full of code that was never run is
that same failure, aimed at beginners — who have no way to tell a typo in a
lesson from a misunderstanding of their own.

So the site's code samples are a conformance suite. They are lexed, parsed and
evaluated by `src/`, exactly as `tests/conformance/` is, and a mismatch is a
build error rather than a note in the margin.

The corollary: the site cannot be built from a copy of the language. It imports
the interpreter. Highlighting comes from the lexer's own tokens, keyword tables
come from `src/lexer/constants.ts`, and error codes come from
`src/diagnostics.ts`. Nothing about the language is retyped into the site, so
nothing about it can drift.

## 3. Two languages, two URL trees

Amharic is the default and English is complete, not a courtesy. Both are real
pages:

```
/              → redirects to /am/
/am/           /en/            home
/am/ተማር/…      /en/learn/…      lessons
/am/ማጣቀሻ/…     /en/reference/…  reference
/am/ምሳሌዎች      /en/examples     examples gallery
/playground                     the playground (TOOLING.md §2)
```

Separate URLs rather than the playground's in-place toggle, because prose is
not chrome: a lesson must be linkable, quotable and findable in the language it
was read in. The language switch is an anchor to the counterpart page, so it
never loses the reader's place.

Amharic is the default because the language is. `/` serving English would say
that Amharic is the translation.

### 3.1 Being findable

A reader who would want this site cannot reach it by accident. There is no
search term in English that leads here, and almost nothing links here. The one
person the site is for — somebody who wonders, in Amharic, whether they could
write a program in their own language — will type that wondering into a search
box, and the answer has to be in the index by then.

So the site states its own shape where a crawler looks for it:

- `sitemap.xml` lists every page, at absolute URLs, percent-encoded. This is
  not a nicety for the Amharic tree: `/am/ተማር/` is `/am/%E1%89%B0%E1%88%9B%E1%88%AD/`
  on the wire, and those are exactly the URLs with no inbound links to find
  them by.
- `robots.txt` disallows nothing and points at the sitemap.
- Every page carries a self-referencing `canonical`, and an `hreflang` set
  naming both languages and itself. The set must be reciprocal and complete or
  it is ignored, which makes a half-written one worse than none: it looks
  correct in the HTML and does nothing. `x-default` is the Amharic page, for
  the same reason `/` is.

Both files are generated from the pages the build just wrote, never from a
list kept beside them. A hand-maintained sitemap is wrong the first time a
section is renamed, and nothing tells you — the pages simply stop being found,
months later. A test asserts the sitemap matches the HTML actually on disk.

None of this is in tension with §6. Nothing here is fetched by a browser,
nothing identifies a reader, and nothing happens because a page was opened:
these are files a crawler may ask for, describing URLs that are already public.

## 4. Lessons

A lesson is one Markdown file per language, paired by path. Each has:

- a **title** and a one-line summary;
- prose broken by **runnable snippets**, not appended to them;
- **exercises** at the end — two or three, easiest first — each with a
  worked answer the reader can reveal.

Lessons are ordered, and each uses only what the ones before it taught: the
order is the order a beginner meets the ideas, not the order the grammar
lists them. The course ends with small projects that put the lessons
together, and a lesson on running Ahadu off the site.

### 4.1 Code fences

Fences carry what the build should check:

| Fence | Meaning |
| --- | --- |
| `ahadu` | A complete program. Must run without error. |
| `ahadu` + `ውጤት` fence after it | The next fence states the exact expected output. |
| `ahadu error=AH2008` | Must fail, with that code. This is how errors are taught. |
| `ahadu fragment` | Not a whole program; highlighted, never run. |
| `ahadu varies` | Runs at build (so it cannot crash), but its output depends on when it runs — `ዛሬ` — so the build shows none and does not call it verified. It cannot state an output. The page runs it in the reader's browser as it opens, so they see today's answer; with scripting off they see none. |

A snippet with no stated output still runs, so a lesson cannot contain a
program that crashes. A snippet that states output is checked character for
character. `fragment` is the one escape hatch and is deliberately awkward to
type, because it is the one that turns checking off.

Only fences at the top level of a page are run, so the build refuses the ones
it could not run rather than letting them through: an `ahadu` fence inside a
list item or a blockquote, one tagged `Ahadu` instead of `ahadu`, and an
output fence after an `error=` snippet (whose output is its diagnostic). The
reference's function cards are held to the same rule by a test that runs
each card's example and compares what it prints with what the card says.

### 4.2 Snippets are live

Every runnable snippet is an **embedded playground**: a Run button, output
underneath, and the editor is the snippet itself, so the reader can change it
in place. It runs through `tools/playground/evaluate.ts`, on the
page itself rather than in a worker, with a step budget that turns an endless
loop into `AH3018` in milliseconds. A worker would protect the tab from a
program that runs long without looping, at the cost of one more file on every
lesson page; a lesson's programs are short, so the budget is protection
enough. The playground, where a program may be anything, does use a worker.

The output shows everything the program printed. When it stops on an error,
the error follows that output, marked in the error colour. It does not
replace the output: what a program printed before failing is how a learner
finds where it went wrong. The build renders an `error=` snippet the same
way. The error's code is a link to its entry in the reference (§5), on the
reference page in the language being read.

A snippet that reads input (a `ግቤት` fence) shows the answers it is given,
under the code, so the reader can see what was typed and match it to the
prompts in the output. Run uses the same answers and the build's fixed seed,
because the answers were written for the numbers that seed draws; to answer
differently, the reader opens it in the playground.

Each also opens in the full playground, carrying its code in the URL fragment,
for anyone who wants the token and tree panels. The fragment rather than a
query string: a fragment is never sent to a server, and the playground's
promise that nothing goes anywhere (`TOOLING.md` §2) would be worth little if
every program a reader opened were in an access log.

The playground reads that fragment on load, and it wins over the saved draft —
someone who followed a link meant to see that program. The fragment stays in
the address bar until the reader changes the program, so until then the URL
is a permalink worth sharing; after that, a reload shows their own work
(`TOOLING.md` §2.2).

Every code sample on the site — a lesson's snippet, a fragment, a reference
example, the library's source — carries line numbers in a column beside it,
the same numbers every diagnostic refers to. They are `aria-hidden` and not
selectable, so a screen reader reads the program and copying it copies the
program.

The reader never has to leave a lesson to try something, and never has to set
anything up to begin. That is the whole argument for a site over a README.

## 5. Reference

The reference is generated from the implementation, not written beside it:

- **Keywords** from `KEYWORDS` in `src/lexer/constants.ts`.
- **Error codes** from `MESSAGES` in `src/diagnostics.ts`, every one with an
  example that provokes it — which the build runs, so the catalogue cannot
  describe an error the language no longer raises.
- **Grammar** from `spec/GRAMMAR.ebnf`.

Prose around those tables is written by hand in both languages. The tables
themselves are never retyped.

### Errors, explained

A message alone does not get a beginner unstuck: `ያልታወቀ ተለዋጭ` names the
problem, not what to do about it. So each error code has an **entry**, under
its stage's table of codes and messages, anchored by the code itself
(`#AH3001`) so that anything showing an error can link straight to it. An
entry gives:

- the code and its message, as the interpreter has it;
- **what it means**, in a sentence or two a beginner can follow, in the
  page's language;
- **an example**: a short, whole program that raises it, as a live snippet
  showing the real diagnostic it produces;
- **how to fix it**, in one sentence, and the corrected program where that is
  short — also a live snippet.

The explanations are written by hand, in `tools/site/build/errors-explained.ts`,
beside the function cards' prose; the list of codes is not. A code with no
entry, or an entry for a code the language does not have, fails the build.
The programs are fences that the build runs exactly as it runs a lesson's
(§4.1): an example must raise its code, and a corrected program must run
cleanly. A test holds each example to raising *only* its own code, so an
example cannot teach one error by way of another. A code that no program can
raise is listed as having no example, and only those may go without one:
today that is `AH9001`, which is Ahadu's fault rather than the program's, and
whose entry asks the reader to report it.

Wherever an error is shown, its code links to its entry, on the reference
page in the reader's language (`/am/ማጣቀሻ/#AH3001`, `/en/reference/#AH3001`):
in a snippet's output on any page (§4.2), and in the playground's errors
panel and console (TOOLING.md §2.1). Only a code the reference has an entry
for is linked.

## 5.1 Being readable

The site is for a beginner who may be on a school's phone, on a slow
connection, with whatever fonts that device happens to have. Three things
follow, and all three are checked rather than asserted: `npm run site:audit`
drives the built pages in a real browser and measures them.

**WCAG 2.2 AA, in both themes.** Every run of text clears 4.5:1 against the
colour actually painted behind it — which is not the same as the nearest
named shade, because this design stacks translucent layers over solid ones,
sometimes twice. The audit composites them. The lowest ratio anywhere on the
site is 4.68:1. Every interactive element has a visible focus ring, every
page has one `h1` and no skipped heading levels, every `nav` landmark is
named (a page carries four of them), and every target is at least 24px.

**Colour is never the only cue.** A dichromat has two usable axes rather than
three, so eight syntax categories cannot be told apart by hue: the ones a
reader could confuse are spread along a luminance ladder, and each carries a
weight, a style, or a shape of its own — keywords bold, comments italic,
reserved words dotted, bracket depths three steps of lightness. The colours
were solved for this rather than chosen (`tools/shared/tokens.css`), and
`npm run site:cvd` photographs them through Chrome's own simulation of
deuteranopia, protanopia, tritanopia and achromatopsia.

**The type is set for Ge'ez.** A syllabary carries the vowel as a mark on the
consonant, so what is on the page lives in detail at x-height rather than in
the outline of a word, and a step down in size costs not a letter's shape but
which letter it is. Code is therefore set at the same size as the prose
around it rather than a step smaller, and with more leading than Latin would
ask for. Since the site fetches no font (§6), size and leading are the entire
toolkit.

On a phone the header's sections become a drawer rather than three wrapped
rows (`TOOLING.md` §2.1.1); the document comes before the lesson list in the
markup, so a reader meets the lesson they opened rather than eight links to
other ones; and the reference tables scroll sideways inside a named,
focusable region rather than being shrunk.

## 6. Non-goals

- **No tracking, no analytics, no fonts fetched from anywhere.** The playground
  sends nothing anywhere (`TOOLING.md` §2), and the site keeps that promise.
  A beginner's first program is not telemetry. §6.1 draws the one line this
  rule has: nothing is requested *because a page was opened*.
- **No server.** Static files, so the site can be hosted anywhere and kept
  alive cheaply for as long as the language is useful. The one endpoint the
  site knows about (§6.1) is not part of serving it: with that endpoint gone,
  every page still works.
- **No framework.** The playground established a design language and an
  interpreter-driven highlighter; a docs framework would fight both and bring a
  theme that knows nothing about Ge'ez.

### 6.1 Nothing passive; a deliberate message is different

The rule above used to read as absolute, and read that way it forbade a reader
from telling us that a lesson is wrong. That is the wrong trade for a teaching
site: the people best placed to find a mistake are beginners, and the ones most
affected by it are the next beginners. So the rule is stated precisely rather
than loosened.

**Nothing is requested on page load.** No analytics, no beacon, no pixel, no
third-party script, no font, no `fetch` on a timer, nothing that happens
because a page was opened or read. A reader can open every page on this site
and the only requests made are for the site's own HTML, stylesheet and script.
That part is not negotiable and is not weakened by anything below, and the
browser enforces it: every page carries a Content Security Policy
(`tools/shared/csp.ts`) that allows scripts, styles, fonts and connections
from the site itself only — plus the contact endpoint below, for
connections — and its one inline script by hash. A script added to the page
by anything between the site and the reader, such as a CDN's analytics, is
refused. The host cannot set headers, so the policy is a `<meta>` tag; that
cannot express `frame-ancestors`, which needs a host that sends headers. In
particular, a CAPTCHA or bot-check widget may not be loaded by a page's HTML,
because its script would be a third-party request on every page view — if one
is ever needed, it is fetched at the moment a reader opens the form.

**A message the reader chooses to send is allowed.** The footer has two
actions, and both begin with the reader deciding to act:

- **Report a problem** — a link to a GitHub issue, pre-filled at build time
  with the page's path and language. It is a link, so it needs no JavaScript
  and makes no request until it is followed; following it leaves the site, as
  clicking any link does.
- **Contact** — a form in a dialog, which POSTs once, when Send is pressed, to
  a single endpoint belonging to this project (`tools/contact-worker/`). It
  sends what the reader typed and the path and language of the page they were
  on. The endpoint adds one thing of its own: the country the connection comes
  from, as Cloudflare reports it, which says where a report comes from
  without saying who sent it. The IP address it is derived from is not passed
  on. Nothing else: no identifier, no history, nothing retained between
  visits. The form and the privacy page both say all of this, in both
  languages — what is collected and what is disclosed must be the same list.

The distinction is consent, and it is the whole of it. Telemetry is a request
the reader did not make, about behaviour they did not report; those remain
banned. A message is a request the reader made, containing what they chose to
say. A site that allowed the first would be spying; a site that forbade the
second would be unreachable.

Two constraints follow, and they are requirements, not preferences:

- **The email field on the contact form is optional.** Many readers are
  schoolchildren. Telling us about a typo must never cost a child their email
  address, so the field is there only for a reader who wants an answer, and it
  is labelled as optional where they can see it rather than only in the markup.
  The form states in both languages what is sent, including the country,
  and that it is used only to reply.
- **The form fails gracefully.** The endpoint may be blocked or unreachable —
  restricted connectivity is ordinary for part of this audience. On failure the
  page says so in the reader's language, keeps what they typed, and offers the
  GitHub link instead. A site is allowed to be unable to receive a message; it
  is not allowed to lose one.

### 6.2 Working offline

The site works with no connection, because the people it is for often have
none, or a slow and expensive one. A service worker (`tools/site/offline/`)
does it, inside §6.1's rules:

- **What the reader opens is kept.** Every page and file of the site's own
  that a reader's browser fetches is saved as it arrives, so a lesson read
  once can be read again offline, and the playground opened once runs
  programs offline. Pages are fetched from the network first, so a reader
  with a connection always gets the current page; if the network fails, or a
  saved copy exists and the network has not answered within a few seconds,
  the saved copy is shown.
- **Nothing else is downloaded unless the reader asks.** "Save for offline
  use", in every page's footer, fetches the rest of the site — the files
  listed in `offline-files.json`, which the build writes — and reports its
  progress. It is the one time the site downloads more than the page being
  read, and it is a button, not a default: a reader on a metered connection
  is not charged for pages they never asked for. The only file fetched
  unasked is a small bilingual `offline.html`, kept so that a page never
  saved has something to show; and the playground's worker script, without
  which the playground would open offline and then run nothing.
- **Nothing leaves the site.** The worker handles only requests to the
  site's own origin; the contact endpoint is never touched.
- **Nothing piles up.** When a new build's worker takes over, it deletes
  the saved scripts and styles that build no longer uses (their names carry
  content hashes, so each deploy would otherwise leave the old ones behind
  for good). Saved pages are kept, and replaced the next time each is
  opened online.
- The button appears only where a service worker can run, so nobody is
  offered a promise their browser cannot keep. Nothing is registered under
  the dev server.

A manifest and icons (the logo, ፩) let the site be installed as an app,
from the browser's own menu; it then opens like one, and still works
offline. The npm package (`@halemneh/ahadu`) and the VS Code extension
(`ahadu.ahaducode`, with the interpreter built in) are the other ways to use
Ahadu without a connection; the home page lists all three.

### 6.3 Announcements

A banner above the header can announce something new, such as a release
(`ANNOUNCEMENT` in `tools/site/build/layout.ts`). It is text and plain
links, so it fetches nothing (§6.1). A reader can dismiss it: the
announcement's id is stored in the browser, and the banner stays hidden on
every page until a new announcement with a new id replaces it. The close
button exists only with scripting on, since without it nothing could be
remembered.
