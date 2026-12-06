---
id: next-steps
title: Running Ahadu on your own computer
summary: VS Code, the command line, and typing Ge'ez
order: 90
---

Every program in these lessons ran in your browser. You can also write and
run Ahadu on your own computer, and once it is installed it needs no internet
connection. There are two ways to do it. Choose one — you do not need both.

## In VS Code

[VS Code](https://code.visualstudio.com) is a free code editor. Ahadu has an
extension for it called **AhaduCode**.

1. In VS Code, open **Extensions** and search for **AhaduCode**. Its ID is
   `ahadu.ahaducode`. Install it.
2. Make a new file whose name ends in `.ahadu` — for example `ሰላም.ahadu`.
3. Type `ጻፍ("ሰላም ዓለም")` and save the file.
4. Press **▶** in the editor's title bar, at the top right, or press
   **Ctrl+Enter** (**Cmd+Enter** on a Mac).

The program runs in a terminal panel at the bottom of the window. A program
that asks a question with `አንብብ` can be answered there.

The Ahadu interpreter is built into the extension, so you need nothing else —
not even Node.js. The extension also colours your code and indents the line
after a `፦` for you.

## At the command line

This way needs [Node.js](https://nodejs.org) 20 or later. With Node.js
installed, open a terminal and install Ahadu once:

```sh
npm install -g @halemneh/ahadu
```

After that, nothing needs the internet. Write a program in any editor that
saves UTF-8 text, save it as, say, `ሰላም.ahadu`, and run it:

```sh
ahadu ሰላም.ahadu
```

The `ahadu` command can do more than run a file:

| Command | What it does |
| --- | --- |
| `ahadu ሰላም.ahadu` | runs the program |
| `ahadu` | starts the REPL: type Ahadu one line at a time and see each answer |
| `ahadu check ሰላም.ahadu` | reports errors without running anything |
| `ahadu trace ሰላም.ahadu` | runs it and shows every statement and its value |
| `ahadu --seed=7 ጨዋታ.ahadu` | `ዘፈቀደ_ቁጥር` draws the same numbers on every run |

In the REPL, each line you type is run straight away, and an expression shows
its value:

```
አሃዱ> 2 + 3
5
አሃዱ> ርዝመት("ሰላም")
3
```

Type `:quit` to leave it.

At a terminal, `ዘፈቀደ_ቁጥር` follows the clock, so each run rolls different
numbers. `--seed=` fixes them, so a run repeats exactly — useful when you are
hunting a mistake in a game.

A loop that never ends does not stop by itself at a terminal or in VS Code.
Press **Ctrl+C** to stop it.

## Typing Ge'ez

To type Ge'ez on a computer you need two things:

- An **Amharic keyboard layout.** Windows, macOS and Linux all include one;
  add it in your computer's keyboard or language settings.
- A **font with Ethiopic letters in it**: Nyala or Ebrima on Windows, Kefa on
  macOS, or the free Noto Sans Ethiopic.

On Windows, use Windows Terminal rather than the old console window, which
cannot draw Ge'ez. In VS Code, the `editor.fontFamily` setting can name the
font, for example `"Menlo, 'Noto Sans Ethiopic'"`.

## Without installing anything

If you would rather stay in the browser, this site works offline too. Press
**Save for offline use** at the bottom of any page. It saves every lesson and
the playground, so they work with no connection. It downloads the whole site
once, so you may want to do it on Wi-Fi or another cheap connection. Your
browser can also install the site as an app.

## Where to look things up

- The **[Reference](/en/reference/)** lists every keyword, every built-in
  function with an example, and every error code with a program that causes
  it.
- The **[Examples](/en/examples/)** page has whole programs — a calculator, a
  guessing game and more — that you can run and change.
- The **[playground](/playground/)** is an empty page for your own programs.

## Exercise

Play the guessing game at a terminal. Open the
[Examples](/en/examples/) page and find **ቁጥር ገምት**. Click inside its code,
select all of it and copy it. Paste it into a new file named
`ቁጥር-ገምት.ahadu`, then run it with `ahadu` (or press ▶ in VS Code). Play two
games. Then play two more with `--seed=1`. What do you notice?

<details class="answer">
<summary>Show the answer</summary>

```sh
ahadu ቁጥር-ገምት.ahadu
```

The program chooses a number from 1 to 100 and gives you five tries. After
each wrong guess it tells you whether its number is bigger or smaller than
yours. Each game chooses a new number, because at a terminal the dice follow
the clock.

```sh
ahadu --seed=1 ቁጥር-ገምት.ahadu
```

With `--seed=1`, both games choose the same number. That is how you test the
same game twice.

</details>
