---
id: debugging
title: When it runs but the answer is wrong
summary: Finding the mistakes that give no error
order: 75
---

The errors in the last lesson are the friendly kind. Ahadu stops, gives a
code, and points at the line. The hard kind is a program that runs to the end
and prints an answer — and the answer is wrong. Ahadu cannot warn you,
because it does not know what you meant.

Finding that kind of mistake is called **debugging**. It has a method, and
most of the method is one idea: **stop guessing and look**.

## Look inside with ጻፍ

This program should add up the numbers from 1 to 5. The answer should be 15.

```ahadu
ቁ = 1
ድምር = 0

ቁ < 5 እስከሆነ ድረስ፦
    ድምር = ድምር + ቁ
    ቁ = ቁ + 1

ጻፍ("ከ1 እስከ 5 ድምር፦"፣ ድምር)
```

```ውጤት
ከ1 እስከ 5 ድምር፦ 10
```

Reading it again may not show you the mistake. So make the program tell you
what it is doing: add one `ጻፍ` inside the loop.

```ahadu
ቁ = 1
ድምር = 0

ቁ < 5 እስከሆነ ድረስ፦
    ድምር = ድምር + ቁ
    ጻፍ("ቁ፦"፣ ቁ፣ "ድምር፦"፣ ድምር)
    ቁ = ቁ + 1

ጻፍ("ከ1 እስከ 5 ድምር፦"፣ ድምር)
```

```ውጤት
ቁ፦ 1 ድምር፦ 1
ቁ፦ 2 ድምር፦ 3
ቁ፦ 3 ድምር፦ 6
ቁ፦ 4 ድምር፦ 10
ከ1 እስከ 5 ድምር፦ 10
```

Now it is plain: 5 is never added. When `ቁ` is 5, `5 < 5` is false, so the
loop stops one step early. The condition should be `ቁ <= 5`.

Two habits make this work:

- **Label what you print.** `ጻፍ("ቁ፦"፣ ቁ)` is clearer than `ጻፍ(ቁ)` once
  there are two numbers on the screen.
- **Take it out afterwards.** Delete the extra `ጻፍ`, or put `#` in front of
  it, which turns it into a comment until you need it again.

## Off by one: < or <=

That mistake has a name: **off by one**. A loop runs one time too few, or one
time too many. It is the most common logic mistake there is, in every
language.

When a loop is wrong, check its **edges** — the first time round and the
last. What does the counter hold the last time? Does the condition let that
value through?

- `ቁ < 5` runs for 1, 2, 3, 4.
- `ቁ <= 5` runs for 1, 2, 3, 4, 5.

Positions in a collection count from 0, and there `<` is the right choice.
With `<=` the loop asks for one position past the end:

```ahadu error=AH3008
ስሞች = ["አበበ"፣ "ከበደ"፣ "አስቴር"]
ቦታ = 0

ቦታ <= ርዝመት(ስሞች) እስከሆነ ድረስ፦
    ጻፍ(ስሞች[ቦታ])
    ቦታ = ቦታ + 1
```

Here, at least, the mistake ends in an error. `ለእያንዳንዱ` avoids the question
completely, because it has no counter to get wrong.

## A function that gives back ምንም

```ahadu
ተግባር ካሬ(ቁ)፦
    ውጤቱ = ቁ * ቁ

ጻፍ(ካሬ(4))
```

```ውጤት
ምንም
```

The function worked out 16 and then threw it away. A function hands a value
back only with `ተመላሽ`. One that ends without it gives back `ምንም` —
"nothing". When you see `ምንም` where you expected a value, look for a missing
`ተመላሽ`:

```ahadu
ተግባር ካሬ(ቁ)፦
    ተመላሽ ቁ * ቁ

ጻፍ(ካሬ(4))
```

```ውጤት
16
```

If the `ምንም` is used in a sum instead of printed, you get an error — but on
a different line from the mistake:

```ahadu error=AH3002
ተግባር ካሬ(ቁ)፦
    ውጤቱ = ቁ * ቁ

ጻፍ(ካሬ(4) + 1)
```

The error points at line 4, where `ምንም` was used. The mistake is on line 2.

## A change inside a function that does not stay

```ahadu
ነጥብ = 0

ተግባር ነጥብ_ስጥ()፦
    ነጥብ = ነጥብ + 10
    ጻፍ("ውስጥ፦"፣ ነጥብ)

ነጥብ_ስጥ()
ጻፍ("ውጭ፦"፣ ነጥብ)
```

```ውጤት
ውስጥ፦ 10
ውጭ፦ 0
```

Inside a function, `=` always makes or changes a variable that belongs to the
function. `ነጥብ = ነጥብ + 10` reads the outside `ነጥብ`, which is 0, adds 10,
and puts the 10 into a *new* `ነጥብ` that lives only inside `ነጥብ_ስጥ`. The
outside one is never touched. A function can read a variable from outside,
but it cannot change it.

(If you know Python: there, that line is an error. In JavaScript it would
change the outside variable. In Ahadu it quietly makes a new one.)

The fix is to hand the new value back with `ተመላሽ`, and change the variable
outside:

```ahadu
ነጥብ = 0

ተግባር ነጥብ_ጨምር(ነጥቡ)፦
    ተመላሽ ነጥቡ + 10

ነጥብ = ነጥብ_ጨምር(ነጥብ)
ጻፍ(ነጥብ)
```

```ውጤት
10
```

Methods in a class are the one place where `=` reaches further: there, `=`
on an attribute's name changes the object's attribute.

## 0.1 + 0.2

```ahadu
ጻፍ(0.1 + 0.2)
ጻፍ(0.1 + 0.2 == 0.3)
```

```ውጤት
0.30000000000000004
ሃሰት
```

This is not a mistake in Ahadu, and nearly every programming language gives
the same answer. A computer stores numbers in binary, and most decimal
fractions — 0.1 among them — cannot be stored exactly in binary, just as 1/3
cannot be written exactly in decimal (0.333…). Usually the tiny difference
stays hidden. Sometimes it shows.

Three ways to live with it:

- **Round it when you show it.** `ቅርብ_ሙሉ_ቁጥር(ዋጋ * 100) / 100` keeps two
  decimal places.
- **Do not compare fractions with `==`.** Ask whether they are close instead:
  `ፍጹም_ዋጋ(ሀ - ለ) < 0.000001`.
- **Count money in whole numbers.** Count santim, not Birr: 10 santim and
  20 santim make exactly 30.

```ahadu
ዋጋ = 0.1 + 0.2

ጻፍ(ቅርብ_ሙሉ_ቁጥር(ዋጋ * 100) / 100)
ጻፍ(ፍጹም_ዋጋ(ዋጋ - 0.3) < 0.000001)
ጻፍ(10 + 20)
```

```ውጤት
0.3
እውነት
30
```

## Every step at once: ahadu trace

Once Ahadu is on your own computer — the last lesson shows how — a tool can
do the printing for you. `ahadu trace` runs a program and shows each
statement as it runs, with the value it produced. Save the first program in
this lesson as `ድምር.ahadu`, then run:

```sh
ahadu trace ድምር.ahadu
```

```
  1: ቁ = 1 → 1
  2: ድምር = 0 → 0
  5: ድምር = ድምር + ቁ → 1
  6: ቁ = ቁ + 1 → 2
  5: ድምር = ድምር + ቁ → 3
  6: ቁ = ቁ + 1 → 3
  5: ድምር = ድምር + ቁ → 6
  6: ቁ = ቁ + 1 → 4
  5: ድምር = ድምር + ቁ → 10
  6: ቁ = ቁ + 1 → 5
ከ1 እስከ 5 ድምር፦ 10
  8: ጻፍ("ከ1 እስከ 5 ድምር፦"፣ ድምር)
```

Each line starts with its line number in the program. Lines 5 and 6 repeat
once for each time round the loop. The last line 6 sets `ቁ` to 5, and line 5
never runs again: the same off-by-one, with nothing added to the program.

The program's own output, `ከ1 እስከ 5 ድምር፦ 10`, appears among the trace
lines, at the moment it was printed. The `ጻፍ` line shows no `→`, because `ጻፍ`
gives back `ምንም`.

## When the answer is wrong

1. **Know the right answer first.** Work out by hand, with small numbers,
   what the program should print.
2. **Look, do not guess.** Print values, or use `ahadu trace`, and find the
   first place where what happens is not what you expected.
3. **Check the edges.** The first and last time round a loop, an empty
   collection, a zero.
4. **Change one thing,** then run it again.

## Exercises

### 1. The 7 times table

This should print the 7 times table from 1 to 10, but its last row is
missing. Fix it.

```ahadu
ተራ = 1

ተራ < 10 እስከሆነ ድረስ፦
    ጻፍ(7፣ "x"፣ ተራ፣ "="፣ 7 * ተራ)
    ተራ = ተራ + 1
```

```ውጤት
7 x 1 = 7
7 x 2 = 14
7 x 3 = 21
7 x 4 = 28
7 x 5 = 35
7 x 6 = 42
7 x 7 = 49
7 x 8 = 56
7 x 9 = 63
```

<details class="answer">
<summary>Show the answer</summary>

`ተራ < 10` stops when `ተራ` reaches 10, before that row is printed. Use `<=`:

```ahadu
ተራ = 1

ተራ <= 10 እስከሆነ ድረስ፦
    ጻፍ(7፣ "x"፣ ተራ፣ "="፣ 7 * ተራ)
    ተራ = ተራ + 1
```

```ውጤት
7 x 1 = 7
7 x 2 = 14
7 x 3 = 21
7 x 4 = 28
7 x 5 = 35
7 x 6 = 42
7 x 7 = 49
7 x 8 = 56
7 x 9 = 63
7 x 10 = 70
```

</details>

### 2. An average that does not add up

`አማካይ` should give the average of a collection. For `[4፣ 8፣ 6፣ 2]` the
answer is 5. The function has two mistakes. Fixing the first one shows you
the second.

```ahadu
ተግባር አማካይ(ቁጥሮች)፦
    ድምር = 0
    ቦታ = 1
    ቦታ < ርዝመት(ቁጥሮች) እስከሆነ ድረስ፦
        ድምር = ድምር + ቁጥሮች[ቦታ]
        ቦታ = ቦታ + 1
    ውጤቱ = ድምር / ርዝመት(ቁጥሮች)

ጻፍ(አማካይ([4፣ 8፣ 6፣ 2]))
```

```ውጤት
ምንም
```

<details class="answer">
<summary>Show the answer</summary>

**First:** `ምንም` means a missing `ተመላሽ`. With `ተመላሽ` the function prints
4 — still wrong. A labelled `ጻፍ` inside the loop shows why:

```ahadu
ተግባር አማካይ(ቁጥሮች)፦
    ድምር = 0
    ቦታ = 1
    ቦታ < ርዝመት(ቁጥሮች) እስከሆነ ድረስ፦
        ጻፍ("ቦታ፦"፣ ቦታ፣ "ቁጥር፦"፣ ቁጥሮች[ቦታ])
        ድምር = ድምር + ቁጥሮች[ቦታ]
        ቦታ = ቦታ + 1
    ተመላሽ ድምር / ርዝመት(ቁጥሮች)

ጻፍ(አማካይ([4፣ 8፣ 6፣ 2]))
```

```ውጤት
ቦታ፦ 1 ቁጥር፦ 8
ቦታ፦ 2 ቁጥር፦ 6
ቦታ፦ 3 ቁጥር፦ 2
4
```

**Second:** position 0 never appears, so the 4 is never added. Positions
start at 0:

```ahadu
ተግባር አማካይ(ቁጥሮች)፦
    ድምር = 0
    ቦታ = 0
    ቦታ < ርዝመት(ቁጥሮች) እስከሆነ ድረስ፦
        ድምር = ድምር + ቁጥሮች[ቦታ]
        ቦታ = ቦታ + 1
    ተመላሽ ድምር / ርዝመት(ቁጥሮች)

ጻፍ(አማካይ([4፣ 8፣ 6፣ 2]))
```

```ውጤት
5
```

`ተመላሽ ደምር(ቁጥሮች) / ርዝመት(ቁጥሮች)` does the same in one line, with no
position to get wrong.

</details>
