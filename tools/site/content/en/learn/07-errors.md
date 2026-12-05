---
id: errors
title: Reading errors
summary: What the language tells you when something is wrong
order: 70
---

Making mistakes is part of learning. The good news is that Ahadu says clearly
what went wrong.

Every error carries three things: a **code**, a **message**, and a **place**.

```ahadu error=AH3001
ጻፍ(ያልተሰየመ)
```

`AH3001` is the code. The message states the problem. The line and column say
where to look.

## Three kinds of error

The first digit of the code tells you **when** the problem was found: while
reading the text (1), while working out what it says (2), or while running
it (3).

### AH1 — reading the text

Found while splitting the text into words. A character that means nothing:

```ahadu error=AH1001
ሀ = 5 $ 3
```

Or indentation that does not line up:

```ahadu error=AH1002
ሀ = 1
  ለ = 2
```

### AH2 — working out what it says

The words are fine but their arrangement is not:

```ahadu error=AH2002
ጻፍ("ያልተዘጋ"
```

Both of these are found **before the program starts**, so you are told
without a single line having run.

### AH3 — running it

Raised while the program runs. Everything before it really did happen.

```ahadu error=AH3003
ጻፍ("ከዚህ በፊት ይሄዳል")
ጻፍ(10 / 0)
```

Dividing by zero cannot be spotted while reading the program — whether the
divisor is zero is only known once it runs. That is why it is an AH3.

## Errors you will meet

| Code | Meaning |
| --- | --- |
| `AH1002` | the indentation at the start of a line is wrong |
| `AH2001` | something is not where Ahadu expected it — often a missing `፦`, or a space inside a name |
| `AH2002` | a bracket was never closed |
| `AH3001` | a variable was used before it was given a value |
| `AH3002` | an operation the types do not allow — adding text to a number |
| `AH3003` | division by zero |
| `AH3005` | a condition was not `እውነት` or `ሃሰት` |
| `AH3008` | a position outside the collection was asked for |
| `AH3013` | something that is not a function was called — often a function's name used for a variable |
| `AH3018` | the program took too many steps — usually a loop that never ends |
| `AH3019` | `ወደ_ቁጥር` was given text that is not a number |

The full list is in the [reference](/en/reference/).

### Two that come from reading input

`AH3002` and `AH3019` often come from reading input. You met the first in
the "Asking a question" lesson; here is the second:

```ahadu error=AH3019
ጻፍ(ወደ_ቁጥር("ሰላም"))
```

`ወደ_ቁጥር` was handed something that does not spell a number. Guard with
`ቁጥር_ነው` before converting — the "Asking a question" lesson shows how.

### When a name used to be a function

This one reads oddly until you have seen it once:

```ahadu error=AH3013
ርዝመት = 5
ጻፍ(ርዝመት("ሰላም"))
```

`ርዝመት` is an ordinary name that the language happens to have filled in for
you, so you *may* assign to it — and then it is a number, and a number cannot
be called. Ahadu notices and says which function you replaced. The fix is
always to rename your own variable.

## How to fix one

1. **Read the code** — it tells you *when* it went wrong: reading the text
   (AH1), working out what it says (AH2), or running it (AH3)
2. **Go to the line** — the line and column tell you *where*
3. **Change one thing** — then run it again

Try fixing the examples above. For the first one, give `ያልተሰየመ` a value
before using it.

## Exercises

### 1. Before or during?

Each program has one mistake. Before you look: which kind of code will it
give — AH1, AH2 or AH3? And will `አንድ` be printed first?

```ahadu fragment
ጻፍ("አንድ")
ጻፍ("ሁለት" + 2)
```

```ahadu fragment
ጻፍ("አንድ")
ጻፍ("ሁለት"
```

<details class="answer">
<summary>Show the answer</summary>

The first is an AH3. Adding text to a number can only be found while the
program runs, so line 1 has already run and `አንድ` is printed:

```ahadu error=AH3002
ጻፍ("አንድ")
ጻፍ("ሁለት" + 2)
```

The second is an AH2. The missing `)` is found before the program starts,
so nothing is printed:

```ahadu error=AH2002
ጻፍ("አንድ")
ጻፍ("ሁለት"
```

</details>

### 2. Fix it

Read the error, then fix the program.

```ahadu error=AH2001
ዕድሜ = 20
ዕድሜ > 18 ከሆነ
    ጻፍ("ትልቅ ሰው")
```

<details class="answer">
<summary>Show the answer</summary>

The message says a `፦` is expected at the end of line 2.

```ahadu
ዕድሜ = 20
ዕድሜ > 18 ከሆነ፦
    ጻፍ("ትልቅ ሰው")
```

```ውጤት
ትልቅ ሰው
```

</details>

### 3. Three mistakes

This program should add up 1, 2 and 3 and write 6. It has three mistakes.
Find them and fix them.

```ahadu error=AH1002
ድምር = 0
ቁ = 1

  ቁ <= 3 እስከሆነ ድረስ
    ድምር = ድምር + ቁ

ጻፍ(ድምር)
```

<details class="answer">
<summary>Show the answer</summary>

The mistakes are: an indent that should not be there, a missing `፦`, and a
counter that never grows. Fixing the first two only would give a loop that
never ends (`AH3018`).

```ahadu
ድምር = 0
ቁ = 1

ቁ <= 3 እስከሆነ ድረስ፦
    ድምር = ድምር + ቁ
    ቁ = ቁ + 1

ጻፍ(ድምር)
```

```ውጤት
6
```

</details>
