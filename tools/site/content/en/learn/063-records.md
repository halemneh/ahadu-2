---
id: records
title: Looking things up by name: መዝገብ
summary: Storing values under a name, and finding them again
order: 63
---

A collection finds things by position: `ተማሪዎች[0]`. Often you want to find
them by name instead — the age of each person, the price of each item, the
score of each team. That is a `መዝገብ` — a register, like the one a teacher
keeps.

```ahadu
ዕድሜ = መዝገብ()

ዕድሜ.አስገባ("አበበ"፣ 22)
ዕድሜ.አስገባ("ከበደ"፣ 30)

ጻፍ(ዕድሜ.አግኝ("አበበ"))
ጻፍ(ዕድሜ.አለው("ዘለቀ"))
ጻፍ(ዕድሜ.ብዛት())
```

```ውጤት
22
ሃሰት
2
```

`መዝገብ()` makes a new, empty register. Each entry in it is a pair: a **key**
(here a name) and a **value** (here an age).

The dot is how you ask a thing to do something: `ዕድሜ.አግኝ("አበበ")` means
"ዕድሜ, get me አበበ".

| Ask | It does |
| --- | --- |
| `አስገባ(ቁልፍ፣ ዋጋ)` | stores a key and its value |
| `አግኝ(ቁልፍ)` | gives back the value for that key |
| `አለው(ቁልፍ)` | says whether the key is there: `እውነት` or `ሃሰት` |
| `አውጣ(ቁልፍ)` | takes the key and its value out |
| `ብዛት()` | counts the pairs |
| `ቁልፎቹ()` | gives all the keys, as a collection |

If you know Python, this is a dictionary; in JavaScript, a `Map`.

## A key that is not there

`አግኝ` gives back `ምንም` for a key it does not have:

```ahadu
ዕድሜ = መዝገብ()
ዕድሜ.አስገባ("አበበ"፣ 22)

ጻፍ(ዕድሜ.አግኝ("ዘለቀ"))
```

```ውጤት
ምንም
```

When you are not sure a key is there, ask `አለው` first.

## Storing a key twice

Storing the same key twice replaces the old value. It does not add a second
pair:

```ahadu
ዕድሜ = መዝገብ()
ዕድሜ.አስገባ("አበበ"፣ 22)
ዕድሜ.አስገባ("አበበ"፣ 23)

ጻፍ(ዕድሜ.አግኝ("አበበ")፣ ዕድሜ.ብዛት())
```

```ውጤት
23 1
```

## Going through every pair

`ቁልፎቹ` gives you all the keys, in the order they were stored. Walk through
them with `ለእያንዳንዱ`:

```ahadu
ነጥብ = መዝገብ()
ነጥብ.አስገባ("ቀይ"፣ 3)
ነጥብ.አስገባ("ሰማያዊ"፣ 5)

ነጥብ.ቁልፎቹ() ለእያንዳንዱ ቡድን፦
    ጻፍ(ቡድን፣ ነጥብ.አግኝ(ቡድን))
```

```ውጤት
ቀይ 3
ሰማያዊ 5
```

## Counting words

Here is a job a `መዝገብ` is made for: counting how many times each word
appears.

```ahadu
መስመር = "ሰላም ዓለም ሰላም ሰላም ለሁሉም"
ቆጠራ = መዝገብ()

ከፋፍል(መስመር) ለእያንዳንዱ ቃል፦
    ቆጠራ.አለው(ቃል) ከሆነ፦
        ቆጠራ.አስገባ(ቃል፣ ቆጠራ.አግኝ(ቃል) + 1)
    አለበለዚያ፦
        ቆጠራ.አስገባ(ቃል፣ 1)

ቆጠራ.ቁልፎቹ() ለእያንዳንዱ ቃል፦
    ጻፍ(ቃል፣ ቆጠራ.አግኝ(ቃል))
```

```ውጤት
ሰላም 3
ዓለም 1
ለሁሉም 1
```

For each word: if it is already in the register, add one to its count; if
not, store it with a count of 1.

## Exercises

### 1. What does it print?

```ahadu fragment
ዋጋ = መዝገብ()
ዋጋ.አስገባ("ዳቦ"፣ 10)
ዋጋ.አስገባ("ሻይ"፣ 5)
ዋጋ.አስገባ("ዳቦ"፣ 12)

ጻፍ(ዋጋ.አግኝ("ዳቦ")፣ ዋጋ.ብዛት())
ጻፍ(ዋጋ.አግኝ("ቡና"))
```

<details class="answer">
<summary>Show the answer</summary>

The second `ዳቦ` replaced the first, so there are two pairs, not three. `ቡና`
was never stored, so `አግኝ` gives `ምንም`.

```ahadu
ዋጋ = መዝገብ()
ዋጋ.አስገባ("ዳቦ"፣ 10)
ዋጋ.አስገባ("ሻይ"፣ 5)
ዋጋ.አስገባ("ዳቦ"፣ 12)

ጻፍ(ዋጋ.አግኝ("ዳቦ")፣ ዋጋ.ብዛት())
ጻፍ(ዋጋ.አግኝ("ቡና"))
```

```ውጤት
12 2
ምንም
```

</details>

### 2. Change a program

Change the word-counting program so it prints only the words that appear
more than once.

<details class="answer">
<summary>Show the answer</summary>

Only the last loop changes: it checks the count before writing.

```ahadu
መስመር = "ሰላም ዓለም ሰላም ሰላም ለሁሉም"
ቆጠራ = መዝገብ()

ከፋፍል(መስመር) ለእያንዳንዱ ቃል፦
    ቆጠራ.አለው(ቃል) ከሆነ፦
        ቆጠራ.አስገባ(ቃል፣ ቆጠራ.አግኝ(ቃል) + 1)
    አለበለዚያ፦
        ቆጠራ.አስገባ(ቃል፣ 1)

ቆጠራ.ቁልፎቹ() ለእያንዳንዱ ቃል፦
    ቆጠራ.አግኝ(ቃል) > 1 ከሆነ፦
        ጻፍ(ቃል፣ ቆጠራ.አግኝ(ቃል))
```

```ውጤት
ሰላም 3
```

</details>

### 3. Write your own

Store a score for each subject: ሒሳብ 85, አማርኛ 92, እንግሊዝኛ 78, ሳይንስ 88.
Then print the subject with the best score.

<details class="answer">
<summary>Show the answer</summary>

It works like finding the largest number in a collection: start with the
first subject, and swap it for any better one.

```ahadu
ነጥቦች = መዝገብ()
ነጥቦች.አስገባ("ሒሳብ"፣ 85)
ነጥቦች.አስገባ("አማርኛ"፣ 92)
ነጥቦች.አስገባ("እንግሊዝኛ"፣ 78)
ነጥቦች.አስገባ("ሳይንስ"፣ 88)

ትምህርቶች = ነጥቦች.ቁልፎቹ()
ምርጡ = ትምህርቶች[0]

ትምህርቶች ለእያንዳንዱ ትምህርት፦
    ነጥቦች.አግኝ(ትምህርት) > ነጥቦች.አግኝ(ምርጡ) ከሆነ፦
        ምርጡ = ትምህርት

ጻፍ("ምርጡ፦"፣ ምርጡ፣ ነጥቦች.አግኝ(ምርጡ))
```

```ውጤት
ምርጡ፦ አማርኛ 92
```

</details>
