---
id: conditions
title: Making decisions
summary: ከሆነ, ግን, አለበለዚያ — and the word order that matters
order: 30
---

A program does not always run straight down. Sometimes you need to say "if
this is true, do that".

```ahadu
ዕድሜ = 20

ዕድሜ > 18 ከሆነ፦
    ጻፍ("ትልቅ ሰው")
```

```ውጤት
ትልቅ ሰው
```

## The condition comes first

This is the one thing about Ahadu most worth understanding. English-based
languages say `if age > 18` — keyword first, condition second. Amharic does
not say it that way. It says "ዕድሜው ከ18 በላይ **ከሆነ**" — the condition, then
the word that makes it a question.

Ahadu follows the Amharic:

```ahadu fragment
ዕድሜ > 18 ከሆነ፦
```

Read aloud, the code is the sentence. `፦` is the Ethiopic colon, and it means
"what follows belongs to this". If your keyboard has no `፦`, type `:-`.

## Two ways

What if the condition is not true? `አለበለዚያ` — "otherwise".

```ahadu
ዕድሜ = 12

ዕድሜ > 18 ከሆነ፦
    ጻፍ("ትልቅ ሰው")
አለበለዚያ፦
    ጻፍ("ልጅ")
```

```ውጤት
ልጅ
```

## More than two

`ግን` adds another condition. Note the shape: `ግን` leads, then the condition,
then `ከሆነ`.

```ahadu
ነጥብ = 75

ነጥብ > 89 ከሆነ፦
    ጻፍ("ኤ")
ግን ነጥብ > 79 ከሆነ፦
    ጻፍ("ቢ")
ግን ነጥብ > 69 ከሆነ፦
    ጻፍ("ሲ")
አለበለዚያ፦
    ጻፍ("ወድቋል")
```

```ውጤት
ሲ
```

They are tested top to bottom. The first true one runs and the rest are never
looked at.

## Comparisons

| Operator | Meaning |
| --- | --- |
| `>` | greater than |
| `<` | less than |
| `>=` | greater than or equal |
| `<=` | less than or equal |
| `==` | equal |
| `!=` | not equal |

`=` and `==` are different. `=` stores a value; `==` compares two.

## True and false

Ahadu has two truth values: `እውነት` (true) and `ሃሰት` (false). A comparison
always gives one of them:

```ahadu
ጻፍ(5 > 3)
ጻፍ(5 < 3)
ጻፍ(2 + 2 == 4)
```

```ውጤት
እውነት
ሃሰት
እውነት
```

A condition must be one of these two. Anything else — a number, a piece of
text — is an error, even if it looks like it should mean "yes":

```ahadu error=AH3005
ስም = "አበበ"

ስም ከሆነ፦
    ጻፍ("ስም አለ")
```

Say what you mean instead, for example `ስም != "" ከሆነ፦`.

## Joining conditions

`እና` (and), `ወይም` (or) and `ተቃርኖ` (not) combine conditions.

```ahadu
ዕድሜ = 25
ሥራ = እውነት

ዕድሜ > 18 እና ሥራ ከሆነ፦
    ጻፍ("ብድር ይፈቀዳል")
```

```ውጤት
ብድር ይፈቀዳል
```

`ተቃርኖ` turns a condition around: true (`እውነት`) becomes false (`ሃሰት`), and
false becomes true. `!` means the same.

```ahadu
ሥራ = ሃሰት

ተቃርኖ ሥራ ከሆነ፦
    ጻፍ("ሥራ ይፈልጉ")
```

```ውጤት
ሥራ ይፈልጉ
```

## Indentation counts

The lines after `፦` must be indented by 4 spaces. Everything indented belongs
to the condition.

```ahadu
አሃዝ = 4

አሃዝ % 2 == 0 ከሆነ፦
    ጻፍ("ጥንድ ነው")
    ጻፍ("ይህም የሁኔታው አካል ነው")

ጻፍ("ይህ ግን ሁልጊዜ ይጻፋል")
```

```ውጤት
ጥንድ ነው
ይህም የሁኔታው አካል ነው
ይህ ግን ሁልጊዜ ይጻፋል
```

Each step in is 4 spaces. Three or five spaces is an error.

## Exercises

### 1. What does it print?

```ahadu fragment
ነጥብ = 85

ነጥብ > 89 ከሆነ፦
    ጻፍ("ኤ")
ግን ነጥብ > 79 ከሆነ፦
    ጻፍ("ቢ")
ግን ነጥብ > 69 ከሆነ፦
    ጻፍ("ሲ")
```

<details class="answer">
<summary>Show the answer</summary>

Only `ቢ`. 85 is more than 69 too, but the first true condition wins and the
rest are never looked at.

```ahadu
ነጥብ = 85

ነጥብ > 89 ከሆነ፦
    ጻፍ("ኤ")
ግን ነጥብ > 79 ከሆነ፦
    ጻፍ("ቢ")
ግን ነጥብ > 69 ከሆነ፦
    ጻፍ("ሲ")
```

```ውጤት
ቢ
```

</details>

### 2. Change a program

Change the `ትልቅ ሰው` / `ልጅ` program under "Two ways" so it says `ታዳጊ`
(teenager) for ages 13 to 18. Try it with `ዕድሜ = 15`.

<details class="answer">
<summary>Show the answer</summary>

```ahadu
ዕድሜ = 15

ዕድሜ > 18 ከሆነ፦
    ጻፍ("ትልቅ ሰው")
ግን ዕድሜ >= 13 ከሆነ፦
    ጻፍ("ታዳጊ")
አለበለዚያ፦
    ጻፍ("ልጅ")
```

```ውጤት
ታዳጊ
```

</details>

### 3. Write your own

Write a program that says whether a number is even or odd.

<details class="answer">
<summary>Show the answer</summary>

```ahadu
አሃዝ = 7

አሃዝ % 2 == 0 ከሆነ፦
    ጻፍ(አሃዝ፣ "ጥንድ ነው")
አለበለዚያ፦
    ጻፍ(አሃዝ፣ "ጎዶሎ ነው")
```

```ውጤት
7 ጎዶሎ ነው
```

</details>
