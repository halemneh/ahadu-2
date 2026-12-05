---
id: functions
title: Functions
summary: Giving code a name and using it again
order: 60
---

When you find yourself writing the same code twice, give it a name and write
it once. That is a **function** — `ተግባር`.

```ahadu
ተግባር ሰላምታ(ስም)፦
    ጻፍ("ሰላም"፣ ስም)

ሰላምታ("አበበ")
ሰላምታ("አልማዝ")
```

```ውጤት
ሰላም አበበ
ሰላም አልማዝ
```

`ተግባር` comes first, then the name, then the **inputs** it accepts in
parentheses.

## Returning a value

A function can hand a value back with `ተመላሽ`.

```ahadu
ተግባር ድምር(ሀ፣ ለ)፦
    ተመላሽ ሀ + ለ

ውጤት = ድምር(3፣ 4)
ጻፍ(ውጤት)
ጻፍ(ድምር(10፣ 20))
```

```ውጤት
7
30
```

`ተመላሽ` stops the function immediately.

```ahadu
ተግባር ትልቁ(ሀ፣ ለ)፦
    ሀ > ለ ከሆነ፦
        ተመላሽ ሀ
    ተመላሽ ለ

ጻፍ(ትልቁ(12፣ 7))
ጻፍ(ትልቁ(3፣ 9))
```

```ውጤት
12
9
```

## No ተመላሽ: ምንም

A function that ends without `ተመላሽ` gives back `ምንም` — "nothing".
`ሰላምታ` above writes a line, but it hands nothing back:

```ahadu
ተግባር ሰላምታ(ስም)፦
    ጻፍ("ሰላም"፣ ስም)

መልስ = ሰላምታ("አበበ")
ጻፍ(መልስ)
```

```ውጤት
ሰላም አበበ
ምንም
```

## Why they are worth it

A function gives you three things:

1. **No repetition** — write it once, call it many times
2. **A name** — `ትልቁ(ሀ፣ ለ)` says more than three lines of comparison
3. **One place to fix** — a mistake is corrected in a single spot

## Variables outside a function

A function can read a variable from outside it, but it cannot give that
variable a new value. This surprises everyone once:

```ahadu
ቆጣሪ = 0

ተግባር ጨምር_አንድ()፦
    ቆጣሪ = ቆጣሪ + 1

ጨምር_አንድ()
ጨምር_አንድ()
ጻፍ(ቆጣሪ)
```

```ውጤት
0
```

Inside the function, `ቆጣሪ = ቆጣሪ + 1` reads the outside `ቆጣሪ`, adds one,
and puts the result in a **new** `ቆጣሪ` that belongs to the function. The
outside `ቆጣሪ` is never changed. Assigning with `=` inside a function always
makes or changes the function's own variable.

The fix is to hand the new value back with `ተመላሽ`, and store it outside:

```ahadu
ቆጣሪ = 0

ተግባር ጨምር_አንድ(ቁ)፦
    ተመላሽ ቁ + 1

ቆጣሪ = ጨምር_አንድ(ቆጣሪ)
ቆጣሪ = ጨምር_አንድ(ቆጣሪ)
ጻፍ(ቆጣሪ)
```

```ውጤት
2
```

If you know Python or JavaScript: there is no `global`, and this is not an
error. The outside variable simply stays as it was.

## A function that calls itself

A function may call itself. This is called recursion.

```ahadu
ተግባር ፋክቶሪያል(ቁ)፦
    ቁ <= 1 ከሆነ፦
        ተመላሽ 1
    ተመላሽ ቁ * ፋክቶሪያል(ቁ - 1)

ጻፍ(ፋክቶሪያል(5))
```

```ውጤት
120
```

`ፋክቶሪያል(5)` becomes `5 * ፋክቶሪያል(4)`, then `5 * 4 * ፋክቶሪያል(3)`, down to
1. That **stopping condition** is what makes it finish; without one it never
would.

## Exercises

### 1. What does it print?

```ahadu fragment
ነጥብ = 10

ተግባር ቀይር()፦
    ነጥብ = 99
    ጻፍ("ውስጥ፦"፣ ነጥብ)

ቀይር()
ጻፍ("ውጭ፦"፣ ነጥብ)
```

<details class="answer">
<summary>Show the answer</summary>

Inside the function, `ነጥብ = 99` makes the function's own `ነጥብ`. The
outside one is still 10.

```ahadu
ነጥብ = 10

ተግባር ቀይር()፦
    ነጥብ = 99
    ጻፍ("ውስጥ፦"፣ ነጥብ)

ቀይር()
ጻፍ("ውጭ፦"፣ ነጥብ)
```

```ውጤት
ውስጥ፦ 99
ውጭ፦ 10
```

</details>

### 2. Change a program

Change `ትልቁ` so it takes three numbers and returns the largest.

<details class="answer">
<summary>Show the answer</summary>

```ahadu
ተግባር ትልቁ(ሀ፣ ለ፣ ሐ)፦
    ሀ >= ለ እና ሀ >= ሐ ከሆነ፦
        ተመላሽ ሀ
    ለ >= ሐ ከሆነ፦
        ተመላሽ ለ
    ተመላሽ ሐ

ጻፍ(ትልቁ(12፣ 7፣ 30))
ጻፍ(ትልቁ(3፣ 9፣ 4))
ጻፍ(ትልቁ(8፣ 2፣ 5))
```

```ውጤት
30
9
8
```

</details>

### 3. Write your own

Write a function `ጥንድ_ነው(ቁ)` that returns whether a number is even. Then use
it to count the even numbers in `[3፣ 8፣ 10፣ 7፣ 4]`.

<details class="answer">
<summary>Show the answer</summary>

```ahadu
ተግባር ጥንድ_ነው(ቁ)፦
    ተመላሽ ቁ % 2 == 0

ቁጥሮች = [3፣ 8፣ 10፣ 7፣ 4]
ብዛት = 0

ቁጥሮች ለእያንዳንዱ ቁ፦
    ጥንድ_ነው(ቁ) ከሆነ፦
        ብዛት = ብዛት + 1

ጻፍ("ጥንዶች፦"፣ ብዛት)
```

```ውጤት
ጥንዶች፦ 3
```

</details>
