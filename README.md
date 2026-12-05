# Ahadu 2.0 — አሃዱ

An Amharic programming language, built as a teaching tool for Amharic speakers
learning to program. Keywords, error messages, and identifiers are all in
Amharic — and, unlike a language with translated keywords bolted onto English
grammar, Ahadu follows **Amharic word order**:

```ahadu
ዕድሜ > 18 ከሆነ፦
    ጻፍ("ትልቅ ሰው")
አለበለዚያ፦
    ጻፍ("ልጅ")
```

The condition comes first, then `ከሆነ` ("if it is") — the way the clause is
ordered in Amharic. Same for loops: `ቆጣሪ < 5 እስከሆነ ድረስ፦`, and the same again
for walking a collection: `ቤተሰብ ለእያንዳንዱ ስም፦`.

Ahadu began as a senior project: a Python interpreter, a Flask playground, and
a paper describing the language. 2.0 is a specification-first rebuild in
TypeScript, written against a written spec rather than against the old code.
The predecessors are not public; `spec/CHANGES-FROM-V1.md` records what they
did and every place 2.0 deliberately differs.

## Use it

**In a browser, nothing to install:** [ahaducode.com](https://ahaducode.com) —
lessons in Amharic and English, a reference, and a playground.

**On your own computer, offline:** with [Node.js](https://nodejs.org) 20 or
later installed,

```sh
npm install -g @halemneh/ahadu
```

After that one install nothing needs the internet. Write a program in any
editor that saves UTF-8, save it as `something.ahadu`, and run it:

```sh
ahadu ሰላም.ahadu            # run a program
ahadu                       # the REPL: type Ahadu a line at a time
ahadu check ሰላም.ahadu      # report errors without running
ahadu trace ሰላም.ahadu      # watch every statement and its value
```

Errors come out in Amharic with their code, line and column, the same as on
the site. The package also carries the language specification
(`spec/LANGUAGE.md`) and the example programs (`examples/`) — `npm root -g`
says where it was installed.

To type Ge'ez you need an Amharic keyboard layout, which Windows, macOS and
Linux all include, and a font with Ethiopic in it (Nyala or Ebrima on Windows,
Kefa on macOS, or the free Noto Sans Ethiopic). On Windows, use Windows
Terminal rather than the old console window, which cannot draw Ge'ez.

**In VS Code:** the [AhaduCode extension](https://marketplace.visualstudio.com/items?itemName=ahadu.ahaducode)
(source in [`editors/vscode/`](editors/vscode/)) colours Ahadu, indents after
`፦`, and runs the open file with ▶ or Ctrl/Cmd+Enter.
The interpreter is built in, so it needs nothing else installed — not even
Node.js.

**From JavaScript:** the package is an ES module with types.

```js
import { tokenize, parse, run } from '@halemneh/ahadu';

const { program } = parse(tokenize('ጻፍ(ደምር([1፣ 2፣ 3]))').tokens);
run(program, { write: (text) => process.stdout.write(text), readLine: () => '' });
// 6
```

`run` loads the standard library, as every host must (LANGUAGE.md §8.5);
`@halemneh/ahadu/interpreter` is the bare interpreter, with only the
built-ins. The lexer and parser never throw: problems come back as
diagnostics.

## Status

The specification, the lexer, parser and interpreter, the CLI and REPL, the
playground and the site are complete, and published: the site at
[ahaducode.com](https://ahaducode.com), the CLI as
[`@halemneh/ahadu`](https://www.npmjs.com/package/@halemneh/ahadu) on npm, and
the editor support as [AhaduCode](https://marketplace.visualstudio.com/items?itemName=ahadu.ahaducode)
for VS Code. [`ROADMAP.md`](ROADMAP.md) records the
order they were built in and the bar each had to clear. `npm run check` runs
the whole test suite, including a conformance corpus with a case for every
error code in the spec.

2.0 starts from a written specification because the two predecessor
implementations did not agree on the language. The most serious disagreement:
the TypeScript rewrite parsed conditionals in *English* word order
(`ከሆነ x == 1:-`), which means no program from the original repository parsed
under it. That and 44 other conflicts, defects, and gaps are catalogued with
their resolutions in [`spec/CHANGES-FROM-V1.md`](spec/CHANGES-FROM-V1.md).

## The language in one page

```ahadu
# አስተያየት

ስም = "ተስፋማርያም"          # ተለዋጭ
ቁጥር ዕድሜ = 22            # አይነት ያለው ተለዋጭ (አማራጭ)
ቤተሰብ = ["ሰላም"፣ "አልማዝ"]   # ስብስብ

ዕድሜ >= 18 ከሆነ፦          # ሁኔታ
    ጻፍ(ስም + " ትልቅ ሰው ነው")
ግን ዕድሜ > 12 ከሆነ፦
    ጻፍ("ታዳጊ")
አለበለዚያ፦
    ጻፍ("ልጅ")

ቆጣሪ = 0
ቆጣሪ < ርዝመት(ቤተሰብ) እስከሆነ ድረስ፦   # ዑደት
    ጻፍ(ቤተሰብ[ቆጣሪ])
    ቆጣሪ = ቆጣሪ + 1

ተግባር ትልቁ(ሀ፣ ለ)፦         # ተግባር
    ሀ > ለ ከሆነ፦
        ተመላሽ ሀ
    ተመላሽ ለ

ክላስ ተማሪ፦                # ክላስ
    ጽሁፍ ስም = ""
    ቁጥር ክፍል = 0

    ፍጠር(ስም_)፦
        ስም = ስም_

    ተግባር ደረጃ()፦
        ክፍል < 9 ከሆነ፦
            ተመላሽ "አንደኛ ደረጃ"
        ተመላሽ "ሁለተኛ ደረጃ"

አበበ = ተማሪ("ተስፋማርያም")
የአበበ ክፍል = 10            # "the ክፍል of አበበ"
ጻፍ(አበበ.ደረጃ())
```

Types: `ቁጥር` (number) · `ጽሁፍ` (text) · `እውነታ` (boolean) · `ስብስብ` (list) ·
`ተግባር` (function) · `ክላስ` / object · `ምንም` (nothing).

Built-ins — values and text: `ጻፍ` (print) · `ርዝመት` (length) · `ጨምር` (append) ·
`ሰርዝ` (remove) · `ቅጂ_አድርግ` (copy) · `አይነት` (type of) · `አንብብ` (read a line) ·
`ወደ_ቁጥር` / `ወደ_ጽሁፍ` (convert) · `ቁጥር_ነው` (is it a number) · `ከፋፍል` (split) ·
`ጽሁፍ_አድርግ` (join) · `ከርክም` (trim).

Numbers: `ወለል_ዋጋ` / `ጣሪያ_ዋጋ` / `ቅርብ_ሙሉ_ቁጥር` (floor, ceil, round — there is no integer
division) · `ፍጹም_ዋጋ` (absolute) · `ዘፈቀደ_ቁጥር` (a random integer, seeded) · `ዘር` (set
the seed).

Amharic's own numerals and calendar: `ወደ_ግዕዝ` (321 → `፫፻፳፩`) · `ዛሬ` (today, as
`[ዓመት፣ ወር፣ ቀን]`) · `ከግሪጎሪ` (convert a Gregorian date) · `ወር_መጠሪያ` (name of a
month — the year has thirteen).

A **standard library** is pre-bound beside them, and it is written in Ahadu
itself so a learner can read it: `ደምር` (sum) · `ቁጠር` (count) · `ፈልግ` (find) ·
`ከፍተኛው` / `ዝቅተኛው` (largest, smallest) · `ደርድር` (sort) · `ገልብጥ` (reverse) ·
`መዝገብ` (a key–value map). See LANGUAGE.md §8.5.

Lists are mutable and held by reference — `ዝ[0] = 9` works, `ጨምር` appends in
place, and `ለ = ሀ` gives one list two names. Strings are immutable: build a new
one rather than changing a character. `ቅጂ_አድርግ` is how you stop sharing a list.

Both ASCII and Ethiopic forms work everywhere: `፦` or `:-`, `፣` or `,`, `‹` or
`<`, `&` or `እና`, `!` or `ተቃርኖ`, and `፳፩` or `21`. Write whichever your
keyboard gives you.

## Working on Ahadu

```sh
npm install
npm run check          # lint, format, build, test
```

From a clone, the CLI runs from `dist/`:

```sh
npm run build
node dist/cli/main.js                                # REPL
node dist/cli/main.js examples/03-ቤተሰብ.ahadu         # run a program
node dist/cli/main.js trace examples/04-ተግባሮች.ahadu  # watch it run
node dist/cli/main.js tokens examples/02-ዑደት.ahadu   # the token table
node dist/cli/main.js ast examples/02-ዑደት.ahadu      # the parse tree
node dist/cli/main.js check examples/02-ዑደት.ahadu    # diagnostics only
```

`trace` is the one worth seeing — it shows a recursion unfolding, with the
value every statement produced:

```
    4: ተመላሽ ሀ → 12
        9: ተመላሽ ቁ → 1
      10: ተመላሽ ፊቦናቺ(ቁ - 1) + ፊቦናቺ(ቁ - 2) → 2
```

```
Program [2:1-7:24]
└─ body:
   ├─ AssignmentStatement [2:1-2:19]
   │  ├─ target: Identifier ቁጥሮች [2:1-2:4]
   │  └─ value: ListLiteral [2:8-2:19]
   └─ WhileStatement [5:1-7:24]
      ├─ condition: BinaryExpression LT [5:1-5:21]
      └─ body: Block [6:5-7:24]
```

Errors are Amharic, carry their code, and point at the span:

```
[AH2001] ሁኔታው ከ"ከሆነ" በፊት መምጣት አለበት። ለምሳሌ፦ ዕድሜ > 18 ከሆነ፦: መስመር 4 ላይ: 1ኛው ካራክተር

    4: ከሆነ ዕድሜ > 18፦
       ^^^
```

The REPL keeps its bindings between entries, reads an indented block until a
blank line, and has `:tokens`, `:ast`, `:clear` and `:help`:

```
አሃዱ> ዕድሜ = 20
አሃዱ> ዕድሜ > 18 ከሆነ፦
   ...     ጻፍ("ትልቅ ሰው")
   ...
ትልቅ ሰው
አሃዱ> ዕድሜ * 2
40
```

And in the browser:

```sh
npm run play          # playground on localhost:5173
npm run play:build    # static files, no server needed
```

The playground colours the editor from the lexer's own token spans, so what it
shows is by construction what Ahadu read. Diagnostics underline their span as
you type, hovering a token or AST row lights up the source it covers, and the
program runs in a worker with a step budget — an endless loop reports
`AH3018` instead of freezing the tab. The whole page is static and sends
nothing anywhere.

It has a line-number gutter, a position readout whose column agrees with the
one in every diagnostic, light and dark themes, and a toggle that puts the
page's own text into English. Error messages stay Amharic: they come from the
interpreter, where the language spec makes them normative. The examples menu
carries the working programs and a second group of deliberately broken ones.

Every stage of the interpreter is inspectable from the command line, and the
playground shows tokens and the AST live as you type. That is deliberate: the
interpreter is itself a teaching artifact. See [`spec/TOOLING.md`](spec/TOOLING.md).

## Layout

```
spec/
  LANGUAGE.md         normative language specification
  GRAMMAR.ebnf        formal grammar
  CHANGES-FROM-V1.md  every v1 conflict, defect, and gap, with resolutions
  TOOLING.md          CLI, playground, editor, and conformance-suite design
  SITE.md             the website: lessons, offline, privacy rules
src/
  lexer/              source text → tokens
  parser/             tokens → AST
  interpreter/        AST → values and effects
  cli/                the `ahadu` command
tests/
  conformance/        whole programs with expected output — defines the language
  unit/               stage-level tests — localize a failure
examples/             runnable Ahadu programs, also used by the playground
editors/vscode/       the VS Code extension, with the interpreter built in
tools/
  playground/         browser editor and console
  site/               the website's generator, lessons (content/) and health check
  shared/             what the site and the playground share
  contact-worker/     the contact form's endpoint, a Cloudflare Worker
  brand/              the logo and the icons made from it
  vscode/             the extension's generated grammar and bundled runtime
```

## Hosting

The website is static files; `npm run site:build` produces them, the playground
included. [DEPLOY.md](DEPLOY.md) covers how the site, the npm package and the
extension are hosted and released, what expires and when, and what to do when
the daily health check fails.

## How this repository works

1. **The spec is normative.** Where the code and `spec/LANGUAGE.md` disagree,
   the code is wrong. Changing behavior means changing the spec first, in the
   same pull request.
2. **Conformance cases are whole programs with expected output**, never token
   or AST snapshots. v1-ts had 7,600 lines of passing unit tests while parsing
   `ከሆነ` in the wrong word order, because nothing ever ran a real program.
3. **The interpreter core stays dependency-free** and runs unchanged in Node
   and in the browser. I/O is injected by the host.

## Acknowledgements

The logo — the Ge'ez numeral one, ፩ — is drawn from the Bold weight of
[Noto Serif Ethiopic](https://fonts.google.com/noto/specimen/Noto+Serif+Ethiopic)
(SIL Open Font License; [`tools/brand/`](tools/brand/README.md)). The site
itself ships no font: Ge'ez is drawn with whatever Ethiopic font the reader's
device has.

## Licence

Two licences, because the code and the teaching are different things.

| What | Licence |
| --- | --- |
| Interpreter, playground, site build, specification, tests, example programs | [MIT](LICENSE) |
| The written lessons and page prose — everything under `tools/site/content/` | [CC BY-SA 4.0](LICENSE-CONTENT) |

**The code is MIT** so that anyone can build on it without asking: another
implementation of Ahadu, an editor plugin, a fork that goes somewhere this one
will not. A language nobody may reuse is a language nobody adopts, and the
point of this project is that people use it.

**The lessons are share-alike** for the opposite reason. They can be
translated, adapted, printed, taught from and sold — but a derivative has to
stay under the same licence. The lessons exist because learning to program in
Amharic was hard to do; they should not become something a reader has to buy
back.

Neither licence requires permission. Both require attribution.

### The name

"Ahadu" is the name of this project. The licences above cover the code and the
writing, not the name: please do not use it for a modified version in a way
that suggests this project published or endorsed it. Say what your fork is
instead — that is good for your readers and it is all that is being asked.

© 2026 Hailemichael Alemneh
