---
id: library
title: Tools that come with the language
summary: The standard library, and the helpers for numbers and text
order: 62
---

Some jobs come up in every program. Ahadu brings them already written, under
names you can use straight away — no setting up, nothing to import.

## Working with collections

```ahadu
ዋጋዎች = [12፣ 7፣ 30፣ 5]

ጻፍ("ድምር፦"፣ ደምር(ዋጋዎች))
ጻፍ("ትልቁ፦"፣ ከፍተኛው(ዋጋዎች))
ጻፍ("ትንሹ፦"፣ ዝቅተኛው(ዋጋዎች))
ጻፍ("አማካይ፦"፣ ደምር(ዋጋዎች) / ርዝመት(ዋጋዎች))
```

```ውጤት
ድምር፦ 54
ትልቁ፦ 30
ትንሹ፦ 5
አማካይ፦ 13.5
```

Compare that with the Collections lesson, where adding up took a
`ለእያንዳንዱ` loop and a running total. The loop is still there — it is just
inside `ደምር` now.

`ፈልግ` says *where* something is, and `ቁጠር` says how many times it appears:

```ahadu
ፊደሎች = ["ሀ"፣ "ለ"፣ "ሐ"፣ "ለ"]

ጻፍ(ፈልግ(ፊደሎች፣ "ሐ"))
ጻፍ(ቁጠር(ፊደሎች፣ "ለ"))
ጻፍ(ፈልግ(ፊደሎች፣ "ዘ"))
```

```ውጤት
2
2
ምንም
```

`ፈልግ` answers `ምንም` when the thing is not there.

## Sorting changes the collection

```ahadu
ቁጥሮች = [3፣ 9፣ 1፣ 4]
ደርድር(ቁጥሮች)
ጻፍ(ቁጥሮች)

ገልብጥ(ቁጥሮች)
ጻፍ(ቁጥሮች)
```

```ውጤት
[1፣ 3፣ 4፣ 9]
[9፣ 4፣ 3፣ 1]
```

`ደርድር` and `ገልብጥ` are commands — like `ጨምር` and `ሰርዝ`, they change the
collection you give them and hand back `ምንም`. If you want to keep the
original, sort a copy:

```ahadu
ዋናው = [3፣ 9፣ 1]
ተደርድሯል = ቅጂ_አድርግ(ዋናው)
ደርድር(ተደርድሯል)

ጻፍ("ዋናው፦"፣ ዋናው)
ጻፍ("ቅጂው፦"፣ ተደርድሯል)
```

```ውጤት
ዋናው፦ [3፣ 9፣ 1]
ቅጂው፦ [1፣ 3፣ 9]
```

## Whole numbers

Division gives you a fraction, always:

```ahadu
ጻፍ(7 / 2)
```

```ውጤት
3.5
```

When you need a whole number, say which way to go:

```ahadu
ጻፍ(ወለል_ዋጋ(7 / 2))
ጻፍ(ጣሪያ_ዋጋ(7 / 2))
ጻፍ(ቅርብ_ሙሉ_ቁጥር(3.5)፣ ቅርብ_ሙሉ_ቁጥር(3.4))
ጻፍ(ፍጹም_ዋጋ(-7))
```

```ውጤት
3
4
4 3
7
```

`ወለል_ዋጋ` rounds down, `ጣሪያ_ዋጋ` rounds up, `ቅርብ_ሙሉ_ቁጥር` goes to whichever is nearer,
and `ፍጹም_ዋጋ` gives a number's distance from zero — so it throws away the minus
sign.

## Splitting and joining text

`ከፋፍል` breaks a piece of text apart, and `ጽሁፍ_አድርግ` puts a collection back
together:

```ahadu
መስመር = "አበበ ከበደ አስቴር"
ስሞች = ከፋፍል(መስመር)

ጻፍ(ርዝመት(ስሞች))
ጻፍ(ስሞች[0])
ጻፍ(ጽሁፍ_አድርግ(ስሞች፣ "፣ "))
```

```ውጤት
3
አበበ
አበበ፣ ከበደ፣ አስቴር
```

With one argument `ከፋፍል` splits wherever there are spaces, which is what
reading words off a line wants. Give it a second argument to split somewhere
specific:

```ahadu
ጻፍ(ከፋፍል("ሀ,ለ,ሐ"፣ ","))
```

```ውጤት
["ሀ"፣ "ለ"፣ "ሐ"]
```

And `ከርክም` removes the spaces from the ends of a piece of text — useful for
whatever somebody typed:

```ahadu
ጻፍ("[" + ከርክም("   ሰላም   ") + "]")
```

```ውጤት
[ሰላም]
```

## These are written in Ahadu

Here is `ደምር`, exactly as the language defines it:

```ahadu
ተግባር ደምር(ዝርዝር)፦
    ድምሩ = 0
    ዝርዝር ለእያንዳንዱ ዕቃ፦
        ድምሩ = ድምሩ + ዕቃ
    ተመላሽ ድምሩ

ጻፍ(ደምር([1፣ 2፣ 3]))
```

```ውጤት
6
```

That is not a translation of it — it is the code. `ደምር`, `ቁጠር`, `ፈልግ`,
`ከፍተኛው`, `ዝቅተኛው`, `ደርድር` and `ገልብጥ` are all written in Ahadu, with the
functions, loops and conditions you have already met. You can read every one
of them, and if you wanted, you could have written them yourself.

## Exercises

### 1. What does it print?

```ahadu fragment
ጻፍ(ወለል_ዋጋ(17 / 5)፣ 17 % 5)
ጻፍ(ፈልግ([3፣ 9፣ 1]፣ 9))
```

<details class="answer">
<summary>Show the answer</summary>

17 divided by 5 is 3.4, so `ወለል_ዋጋ` gives 3, and the remainder is 2. `9` is
at position 1, because positions start at 0.

```ahadu
ጻፍ(ወለል_ዋጋ(17 / 5)፣ 17 % 5)
ጻፍ(ፈልግ([3፣ 9፣ 1]፣ 9))
```

```ውጤት
3 2
1
```

</details>

### 2. Change a program

Change the first program on this page so that, instead, it prints the prices
from the largest to the smallest.

<details class="answer">
<summary>Show the answer</summary>

Sort them, then turn them around.

```ahadu
ዋጋዎች = [12፣ 7፣ 30፣ 5]

ደርድር(ዋጋዎች)
ገልብጥ(ዋጋዎች)
ጻፍ(ዋጋዎች)
```

```ውጤት
[30፣ 12፣ 7፣ 5]
```

</details>

### 3. Write your own

Ask for a line of numbers separated by spaces, and print how many there are,
their total, and the largest.

<details class="answer">
<summary>Show the answer</summary>

```ahadu
መስመር = አንብብ("ቁጥሮች፦ ")
ቁጥሮች = []

ከፋፍል(መስመር) ለእያንዳንዱ ክፍል፦
    ቁጥር_ነው(ክፍል) ከሆነ፦
        ጨምር(ቁጥሮች፣ ወደ_ቁጥር(ክፍል))

ርዝመት(ቁጥሮች) == 0 ከሆነ፦
    ጻፍ("ምንም ቁጥር አልተገኘም።")
አለበለዚያ፦
    ጻፍ("ብዛት፦"፣ ርዝመት(ቁጥሮች))
    ጻፍ("ድምር፦"፣ ደምር(ቁጥሮች))
    ጻፍ("ትልቁ፦"፣ ከፍተኛው(ቁጥሮች))
```

```ግቤት
12 7 30 5
```

```ውጤት
ቁጥሮች፦ ብዛት፦ 4
ድምር፦ 54
ትልቁ፦ 30
```

</details>
