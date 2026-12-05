---
id: hello
title: Your first program
summary: ጻፍ, text, and comments
order: 10
---

The first program anyone writes in a new language shows something on the
screen. In Ahadu that is a function called `ጻፍ` — "write".

```ahadu
ጻፍ("ሰላም ዓለም!")
```

```ውጤት
ሰላም ዓለም!
```

Press **Run**. Then change the code and run it again.

## Text

Anything between quotation marks `"` is **text**. Text can hold any
characters at all.

```ahadu
ጻፍ("አዲስ አበባ")
ጻፍ("Addis Ababa")
ጻፍ("፩፪፫")
```

```ውጤት
አዲስ አበባ
Addis Ababa
፩፪፫
```

Each `ጻፍ` writes on a new line.

## Writing more than one thing

`ጻፍ` takes more than one value. They are separated by `፣`, the Ethiopic
comma (or `,`).

```ahadu
ጻፍ("ስም፦"፣ "አበበ")
```

```ውጤት
ስም፦ አበበ
```

A space is put between them for you.

## Comments

A line starting with `#` is a **comment**. The computer skips it; it is there
for people. This one says "this line does not run":

```ahadu
# ይህ መስመር አይሄድም
ጻፍ("ይህ ግን ይሄዳል")
```

```ውጤት
ይህ ግን ይሄዳል
```

Comments are for saying why the code is the way it is.

## Exercises

### 1. What does it print?

```ahadu fragment
# ጻፍ("አንድ")
ጻፍ("ሁለት"፣ "ሦስት")
ጻፍ("አራት")
```

<details class="answer">
<summary>Show the answer</summary>

The first line is a comment, so it does nothing. The second line writes two
values on one line, with a space between them.

```ahadu
# ጻፍ("አንድ")
ጻፍ("ሁለት"፣ "ሦስት")
ጻፍ("አራት")
```

```ውጤት
ሁለት ሦስት
አራት
```

</details>

### 2. Change a program

Change the `ሰላም ዓለም!` program so it greets you by name. Use two values in
one `ጻፍ`.

<details class="answer">
<summary>Show the answer</summary>

```ahadu
ጻፍ("ሰላም"፣ "አበበ!")
```

```ውጤት
ሰላም አበበ!
```

</details>

### 3. Write your own

Write a program that starts with a comment saying what it does, then writes
a proverb over two lines.

<details class="answer">
<summary>Show the answer</summary>

```ahadu
# አንድ ምሳሌ ይጽፋል
ጻፍ("ቀስ በቀስ")
ጻፍ("እንቁላል በእግሩ ይሄዳል።")
```

```ውጤት
ቀስ በቀስ
እንቁላል በእግሩ ይሄዳል።
```

</details>
