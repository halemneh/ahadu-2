---
id: classes
title: Your own kinds of thing
summary: ክላስ, ፍጠር, attributes and methods
order: 64
---

A number, a piece of text, a collection: so far every value has been one of
the kinds Ahadu gives you. Real things have several parts. A student has a
name, an age and a list of scores. You could keep each part in its own
variable, but with thirty students that soon gets messy.

A **class** — `ክላስ` — describes a new kind of thing once. Then you can make
as many of that kind as you need. Each one you make is called an **object**.

```ahadu
ክላስ ተማሪ፦
    ስም = ""
    ዕድሜ = 0

አበበ = ተማሪ()
አበበ.ስም = "አበበ"
አበበ.ዕድሜ = 15

ጻፍ(አበበ.ስም፣ አበበ.ዕድሜ)
```

```ውጤት
አበበ 15
```

`ክላስ ተማሪ፦` starts the description. Indented under it are the
**attributes**: the things every ተማሪ has, each with a starting value.

`ተማሪ()` — the class name, called like a function — makes a new ተማሪ. The dot
reaches one of its attributes: `አበበ.ስም` is the name of አበበ.

## The Amharic way: የ

Amharic says "Abebe's age" as `የአበበ ዕድሜ`. Ahadu reads it the same way:
`የአበበ ዕድሜ` means exactly the same as `አበበ.ዕድሜ`.

```ahadu
ክላስ ተማሪ፦
    ስም = ""
    ዕድሜ = 0

አበበ = ተማሪ()
አልማዝ = ተማሪ()

የአበበ ስም = "አበበ"
የአበበ ዕድሜ = 15
የአልማዝ ስም = "አልማዝ"
የአልማዝ ዕድሜ = 14

ጻፍ(የአበበ ስም፣ የአበበ ዕድሜ)
ጻፍ(የአልማዝ ስም፣ የአልማዝ ዕድሜ)
```

```ውጤት
አበበ 15
አልማዝ 14
```

Write `የ` joined to the object's name, with no space: `የአበበ`. Both forms
can read an attribute and both can change one, so use whichever reads better.
The dot has one extra power: it can be chained, as in `ሀ.ለ.ሐ`, and `የ`
cannot.

Notice that the two objects are separate. Giving አልማዝ an age did not change
አበበ's.

## Starting values: ፍጠር

Filling in every attribute by hand after making an object is slow. A class
can have a **constructor**, `ፍጠር` ("create"), which runs each time an object
is made. Whatever you pass to the class goes to `ፍጠር`.

```ahadu
ክላስ ተማሪ፦
    ስም = ""
    ዕድሜ = 0

    ፍጠር(ስም_፣ ዕድሜ_)፦
        ስም = ስም_
        ዕድሜ = ዕድሜ_

አበበ = ተማሪ("አበበ"፣ 15)
አልማዝ = ተማሪ("አልማዝ"፣ 14)

ጻፍ(የአበበ ስም፣ የአበበ ዕድሜ)
ጻፍ(የአልማዝ ስም፣ የአልማዝ ዕድሜ)
```

```ውጤት
አበበ 15
አልማዝ 14
```

When `ተማሪ("አበበ"፣ 15)` runs, the attributes first get their starting
values, and then `ፍጠር` runs. Inside it, an attribute is written by its plain
name: `ስም = ስም_` puts the input into the attribute. (If you know Python or
JavaScript: there is no `self` or `this` to write.)

### Why the `_`?

The inputs are called `ስም_` and `ዕድሜ_`, not `ስም` and `ዕድሜ`, and that
matters. If an input has the same name as an attribute, the plain name means
the input, so `ስም = ስም` changes nothing:

```ahadu
ክላስ ተማሪ፦
    ስም = "ማንም"

    ፍጠር(ስም)፦
        ስም = ስም

አበበ = ተማሪ("አበበ")
ጻፍ(የአበበ ስም)
```

```ውጤት
ማንም
```

There is no error — just the wrong answer. Give each input a name of its own;
adding `_` at the end is an easy habit.

## What an object can do: methods

A function written inside a class is called a **method**. It works on the
object it is called on. Here each student keeps a list of scores and can work
out the average:

```ahadu
ክላስ ተማሪ፦
    ስም = ""
    ውጤቶች = []

    ፍጠር(ስም_)፦
        ስም = ስም_

    ተግባር ውጤት_መዝግብ(ነጥብ)፦
        ጨምር(ውጤቶች፣ ነጥብ)

    ተግባር አማካይ()፦
        ተመላሽ ደምር(ውጤቶች) / ርዝመት(ውጤቶች)

አበበ = ተማሪ("አበበ")
አልማዝ = ተማሪ("አልማዝ")

አበበ.ውጤት_መዝግብ(80)
አበበ.ውጤት_መዝግብ(92)
አበበ.ውጤት_መዝግብ(74)
አልማዝ.ውጤት_መዝግብ(95)

ጻፍ(የአበበ ስም፣ የአበበ ውጤቶች፣ አበበ.አማካይ())
ጻፍ(የአልማዝ ስም፣ የአልማዝ ውጤቶች፣ አልማዝ.አማካይ())
```

```ውጤት
አበበ [80፣ 92፣ 74] 82
አልማዝ [95] 95
```

You call a method with a dot: `አበበ.አማካይ()` gives አበበ's average. Inside
the method, `ውጤቶች` means the scores of the object before the dot.

Each new ተማሪ gets its own new `[]`, so a score recorded for አልማዝ never turns
up in አበበ's list.

You have used a class before without knowing it. `መዝገብ`, from the lesson on
the tools that come with the language, is a class written in Ahadu:
`ዕድሜ = መዝገብ()` made an object, and `ዕድሜ.አስገባ(…)` called one of its
methods.

## Methods that change the object

A method can change its object's attributes with `=`:

```ahadu
ክላስ ተማሪ፦
    ስም = ""
    ክፍል = 1

    ፍጠር(ስም_)፦
        ስም = ስም_

    ተግባር ተዛወር()፦
        ክፍል = ክፍል + 1

አበበ = ተማሪ("አበበ")
አበበ.ተዛወር()
አበበ.ተዛወር()

ጻፍ(የአበበ ስም፣ "ክፍል"፣ የአበበ ክፍል)
```

```ውጤት
አበበ ክፍል 3
```

Inside a method, `=` on an attribute's name changes that attribute. Any
other name belongs to the method alone: if a method says `ድምር = 0`, that
`ድምር` exists only inside the method and is gone when it ends.

A method can also call another method of the same object by its plain name,
for example `አማካይ()`.

## Attributes are listed in the class

Every attribute must be listed in the class, with a starting value. An object
cannot grow a new one later:

```ahadu error=AH3012
ክላስ ተማሪ፦
    ስም = ""

አበበ = ተማሪ()
አበበ.ዕድሜ = 15
```

This protects you from typing mistakes. If you misspell an attribute's name,
you get this error instead of a new attribute that nothing ever reads.

## Fixing an attribute's type

You can write a type in front of an attribute: `ቁጥር ዕድሜ = 0`. From then on,
`ዕድሜ` must always hold a number, and putting text in it is an error:

```ahadu error=AH3009
ክላስ ተማሪ፦
    ጽሁፍ ስም = ""
    ቁጥር ዕድሜ = 0

አበበ = ተማሪ()
የአበበ ዕድሜ = "አሥራ አምስት"
```

The type names are `ቁጥር`, `ጽሁፍ`, `እውነታ` and `ስብስብ` — the four names the
lesson on variables said you cannot use as variable names. This is what they
are for. They work on ordinary variables too: `ቁጥር ቆጣሪ = 0`.

Types are optional. On attributes they are worth writing, because the error
then appears on the line that put in the wrong value, not much later on the
line that used it.

## A kind of a kind: inheritance

One class can build on another. `ክላስ ውሻ(እንስሳ)፦` says "a ውሻ is an
እንስሳ". It gets all of እንስሳ's attributes and methods, and it can replace
any of them with its own.

```ahadu
ክላስ እንስሳ፦
    ስም = ""

    ፍጠር(ስም_)፦
        ስም = ስም_

    ተግባር ድምጽ()፦
        ተመላሽ "..."

    ተግባር አስተዋውቅ()፦
        ተመላሽ ስም + " ይላል፦ " + ድምጽ()

ክላስ ውሻ(እንስሳ)፦
    ተግባር ድምጽ()፦
        ተመላሽ "ውው!"

ክላስ ድመት(እንስሳ)፦
    ተግባር ድምጽ()፦
        ተመላሽ "ሚያው!"

ጻፍ(ውሻ("ጆሮ").አስተዋውቅ())
ጻፍ(ድመት("ሚሚ").አስተዋውቅ())
```

```ውጤት
ጆሮ ይላል፦ ውው!
ሚሚ ይላል፦ ሚያው!
```

`ውሻ` writes no `ፍጠር` and no `አስተዋውቅ`; it uses እንስሳ's. `አስተዋውቅ` is
written once, in እንስሳ, but when it calls `ድምጽ()` on a ውሻ it gets the ውሻ's
own version. The class in brackets — the **parent** — must be written above
the classes that use it.

## Exercises

### 1. Did they pass?

Add a method `አለፈ()` to the ተማሪ class with scores. It should return
`እውነት` when the student's average is 50 or more, and `ሃሰት` otherwise.

<details class="answer">
<summary>Show the answer</summary>

`አለፈ` calls `አማካይ()` by its plain name, because both are methods of the
same object.

```ahadu
ክላስ ተማሪ፦
    ስም = ""
    ውጤቶች = []

    ፍጠር(ስም_)፦
        ስም = ስም_

    ተግባር ውጤት_መዝግብ(ነጥብ)፦
        ጨምር(ውጤቶች፣ ነጥብ)

    ተግባር አማካይ()፦
        ተመላሽ ደምር(ውጤቶች) / ርዝመት(ውጤቶች)

    ተግባር አለፈ()፦
        ተመላሽ አማካይ() >= 50

ከበደ = ተማሪ("ከበደ")
ከበደ.ውጤት_መዝግብ(40)
ከበደ.ውጤት_መዝግብ(70)

ጻፍ(የከበደ ስም፣ ከበደ.አማካይ()፣ ከበደ.አለፈ())
```

```ውጤት
ከበደ 55 እውነት
```

</details>

### 2. A bank account

Write a class `ሂሳብ` for a bank account in Birr. It has an owner and a
balance that starts at 0. `አስቀምጥ(መጠን)` puts money in. `አውጣ(መጠን)` takes
money out — but if there is not enough, it refuses: it prints a message and
leaves the balance as it was. The balance must never go below 0.

<details class="answer">
<summary>Show the answer</summary>

`አውጣ` checks before it subtracts.

```ahadu
ክላስ ሂሳብ፦
    ጽሁፍ ባለቤት = ""
    ቁጥር ቀሪ = 0

    ፍጠር(ባለቤት_)፦
        ባለቤት = ባለቤት_

    ተግባር አስቀምጥ(መጠን)፦
        ቀሪ = ቀሪ + መጠን

    ተግባር አውጣ(መጠን)፦
        መጠን > ቀሪ ከሆነ፦
            ጻፍ("አልተቻለም፦ ያለው"፣ ቀሪ፣ "ብር ብቻ ነው።")
        አለበለዚያ፦
            ቀሪ = ቀሪ - መጠን

ሂሳቡ = ሂሳብ("አልማዝ")
ሂሳቡ.አስቀምጥ(500)
ሂሳቡ.አውጣ(200)
ሂሳቡ.አውጣ(400)

ጻፍ(የሂሳቡ ባለቤት፣ የሂሳቡ ቀሪ፣ "ብር")
```

```ውጤት
አልተቻለም፦ ያለው 300 ብር ብቻ ነው።
አልማዝ 300 ብር
```

</details>

### 3. A savings account

A savings account is a bank account that also earns interest. Write
`ክላስ ቁጠባ(ሂሳብ)` with one new method, `ወለድ_ጨምር(መቶኛ)`, which adds that
percentage of the balance to it. Check that `አውጣ` still refuses to go below 0.

<details class="answer">
<summary>Show the answer</summary>

`ቁጠባ` only writes what is new. Everything else, `አውጣ` included, comes from
`ሂሳብ`.

```ahadu
ክላስ ሂሳብ፦
    ጽሁፍ ባለቤት = ""
    ቁጥር ቀሪ = 0

    ፍጠር(ባለቤት_)፦
        ባለቤት = ባለቤት_

    ተግባር አስቀምጥ(መጠን)፦
        ቀሪ = ቀሪ + መጠን

    ተግባር አውጣ(መጠን)፦
        መጠን > ቀሪ ከሆነ፦
            ጻፍ("አልተቻለም፦ ያለው"፣ ቀሪ፣ "ብር ብቻ ነው።")
        አለበለዚያ፦
            ቀሪ = ቀሪ - መጠን

ክላስ ቁጠባ(ሂሳብ)፦
    ተግባር ወለድ_ጨምር(መቶኛ)፦
        ቀሪ = ቀሪ + ቀሪ * መቶኛ / 100

ቁጠባው = ቁጠባ("ከበደ")
ቁጠባው.አስቀምጥ(1000)
ቁጠባው.ወለድ_ጨምር(7)
ጻፍ(የቁጠባው ቀሪ)

ቁጠባው.አውጣ(2000)
ጻፍ(የቁጠባው ቀሪ)
```

```ውጤት
1070
አልተቻለም፦ ያለው 1070 ብር ብቻ ነው።
1070
```

</details>
