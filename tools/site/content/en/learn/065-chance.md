---
id: chance
title: Chance
summary: ዘፈቀደ_ቁጥር, ዘር, and rolling dice
order: 65
---

`ዘፈቀደ_ቁጥር` picks a number between two you give it.

```ahadu
ጻፍ(ዘፈቀደ_ቁጥር(1፣ 6))
```

```ውጤት
4
```

Both ends are included, so `ዘፈቀደ_ቁጥር(1፣ 6)` really is a die — all six faces, not
five. Roll it a few times:

```ahadu
ዙር = 1
ዙር <= 5 እስከሆነ ድረስ፦
    ጻፍ(ዘፈቀደ_ቁጥር(1፣ 6))
    ዙር = ዙር + 1
```

```ውጤት
4
1
4
6
6
```

The output shown was made with a fixed starting number; when you press Run
you get new rolls.

## Choosing the starting number: ዘር

That starting number is called a **seed** — `ዘር`. Set it yourself, and the
same numbers come out every time:

```ahadu
ዘር(7)
ጻፍ(ዘፈቀደ_ቁጥር(1፣ 100)፣ ዘፈቀደ_ቁጥር(1፣ 100))

ዘር(7)
ጻፍ(ዘፈቀደ_ቁጥር(1፣ 100)፣ ዘፈቀደ_ቁጥር(1፣ 100))
```

```ውጤት
2 7
2 7
```

The same seed, the same numbers. This is more useful than it looks: a game
that misbehaves is much easier to fix when you can make it misbehave the same
way twice.

`ዘር` is a command, like `ጨምር` — it changes something and gives back `ምንም`.
So `ሀ = ዘር(7)` leaves `ሀ` holding `ምንም`, not a number.

## Counting what comes up

```ahadu
ጎኖች = [0፣ 0፣ 0፣ 0፣ 0፣ 0]
ዙር = 1

ዙር <= 60 እስከሆነ ድረስ፦
    ጎን = ዘፈቀደ_ቁጥር(1፣ 6)
    ጎኖች[ጎን - 1] = ጎኖች[ጎን - 1] + 1
    ዙር = ዙር + 1

ጻፍ(ጎኖች)
ጻፍ(ደምር(ጎኖች))
```

```ውጤት
[9፣ 13፣ 10፣ 8፣ 11፣ 9]
60
```

Sixty rolls over six faces averages ten each, and none of them is far off. The
`ጎን - 1` is because a die starts at 1 but a collection starts at position 0.

## Exercises

### 1. What does it print?

You can know the answer without knowing the numbers.

```ahadu fragment
ዘር(7)
ሀ = ዘፈቀደ_ቁጥር(1፣ 100)
ዘር(7)
ለ = ዘፈቀደ_ቁጥር(1፣ 100)
ጻፍ(ሀ == ለ)
```

<details class="answer">
<summary>Show the answer</summary>

Both numbers come straight after `ዘር(7)`, so they are the same number.

```ahadu
ዘር(7)
ሀ = ዘፈቀደ_ቁጥር(1፣ 100)
ዘር(7)
ለ = ዘፈቀደ_ቁጥር(1፣ 100)
ጻፍ(ሀ == ለ)
```

```ውጤት
እውነት
```

</details>

### 2. Change a program

Change the five-rolls program into five coin tosses: write `ራስ` (heads) or
`ጅራት` (tails) each time.

<details class="answer">
<summary>Show the answer</summary>

A coin has two faces, so pick 1 or 2.

```ahadu
ዙር = 1
ዙር <= 5 እስከሆነ ድረስ፦
    ዘፈቀደ_ቁጥር(1፣ 2) == 1 ከሆነ፦
        ጻፍ("ራስ")
    አለበለዚያ፦
        ጻፍ("ጅራት")
    ዙር = ዙር + 1
```

```ውጤት
ጅራት
ራስ
ጅራት
ጅራት
ጅራት
```

</details>

### 3. Write your own

Write a guessing game: pick a number from 1 to 20, give the player five
tries, and tell them after each guess whether the number is higher or lower.

Start from this, and fill in each `___`:

```ahadu fragment
ሚስጥር = ዘፈቀደ_ቁጥር(1፣ 20)
ቀሪ = 5
አገኘ = ሃሰት

ጻፍ("ከ1 እስከ 20 ቁጥር መርጫለሁ። አምስት ሙከራ አለዎት።")

ቀሪ > 0 እና ተቃርኖ አገኘ እስከሆነ ድረስ፦
    ግምት = ወደ_ቁጥር(አንብብ("ግምትዎ፦ "))
    ቀሪ = ___

    ግምት == ሚስጥር ከሆነ፦
        አገኘ = ___
    ግን ግምት < ሚስጥር ከሆነ፦
        ጻፍ(___)
    አለበለዚያ፦
        ጻፍ(___)

አገኘ ከሆነ፦
    ጻፍ("አገኙት!")
አለበለዚያ፦
    ጻፍ("ቁጥሩ"፣ ሚስጥር፣ "ነበር።")
```

<details class="answer">
<summary>Show the answer</summary>

```ahadu
ሚስጥር = ዘፈቀደ_ቁጥር(1፣ 20)
ቀሪ = 5
አገኘ = ሃሰት

ጻፍ("ከ1 እስከ 20 ቁጥር መርጫለሁ። አምስት ሙከራ አለዎት።")

ቀሪ > 0 እና ተቃርኖ አገኘ እስከሆነ ድረስ፦
    ግምት = ወደ_ቁጥር(አንብብ("ግምትዎ፦ "))
    ቀሪ = ቀሪ - 1

    ግምት == ሚስጥር ከሆነ፦
        አገኘ = እውነት
    ግን ግምት < ሚስጥር ከሆነ፦
        ጻፍ("ከዚህ ይበልጣል። የቀረ ሙከራ፦"፣ ቀሪ)
    አለበለዚያ፦
        ጻፍ("ከዚህ ያንሳል። የቀረ ሙከራ፦"፣ ቀሪ)

አገኘ ከሆነ፦
    ጻፍ("አገኙት!")
አለበለዚያ፦
    ጻፍ("ቁጥሩ"፣ ሚስጥር፣ "ነበር።")
```

```ግቤት
10
15
13
```

```ውጤት
ከ1 እስከ 20 ቁጥር መርጫለሁ። አምስት ሙከራ አለዎት።
ግምትዎ፦ ከዚህ ይበልጣል። የቀረ ሙከራ፦ 4
ግምትዎ፦ ከዚህ ያንሳል። የቀረ ሙከራ፦ 3
ግምትዎ፦ አገኙት!
```

If the player types something that is not a number, `ወደ_ቁጥር` stops the
program. To guard against that, check the answer with `ቁጥር_ነው` first, as in
the lesson on asking a question.

</details>
