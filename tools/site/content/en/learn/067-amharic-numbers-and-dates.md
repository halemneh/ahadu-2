---
id: amharic-numbers-and-dates
title: Amharic numbers and dates
summary: ወደ_ግዕዝ, ዛሬ, and the thirteen months
order: 67
---

Ahadu can write numbers in Ge'ez numerals, and it knows the Ethiopian
calendar.

## Writing Ge'ez numerals

You can type Ge'ez numerals straight into a program: `፳፩` is the number 21.
`ወደ_ግዕዝ` goes the other way:

```ahadu
ጻፍ(ወደ_ግዕዝ(1)፣ ወደ_ግዕዝ(7)፣ ወደ_ግዕዝ(10)፣ ወደ_ግዕዝ(100))
```

```ውጤት
፩ ፯ ፲ ፻
```

Ge'ez numerals are not place-value. There is a symbol for each of 1 to 9, one
for each of 10 to 90, and `፻` for a hundred: `፫፻፳፩` is three hundred
(`፫፻`), twenty (`፳`) and one (`፩`) — 321.

```ahadu
ጻፍ(ወደ_ግዕዝ(2017))
ጻፍ(ወደ_ቁጥር("፳፩") + 1)
```

```ውጤት
፳፻፲፯
22
```

`ወደ_ቁጥር` and `ወደ_ግዕዝ` are each other's opposite, so one undoes the other.

### There is no Ge'ez numeral for zero

```ahadu error=AH3021
ጻፍ(ወደ_ግዕዝ(0))
```

Ge'ez numerals are built from symbols that each carry a value. Nothing stands
for *none*, so zero has no spelling — the numerals begin at `፩`. That is a
fact about the writing system, not a gap in Ahadu, and the error says so.
Negative numbers and fractions have no spelling either.

## The Ethiopian calendar

The year has **thirteen** months: twelve of thirty days, then ጳጉሜ, which has
five — or six, every fourth year.

```ahadu
ወር = 1
ወር <= 13 እስከሆነ ድረስ፦
    ጻፍ(ወደ_ግዕዝ(ወር)፣ ወር_መጠሪያ(ወር))
    ወር = ወር + 1
```

```ውጤት
፩ መስከረም
፪ ጥቅምት
፫ ኅዳር
፬ ታኅሣሥ
፭ ጥር
፮ የካቲት
፯ መጋቢት
፰ ሚያዝያ
፱ ግንቦት
፲ ሰኔ
፲፩ ሐምሌ
፲፪ ነሐሴ
፲፫ ጳጉሜ
```

`ዛሬ` gives today's date as three numbers — year, month, day:

```ahadu varies
ቀኑ = ዛሬ()
ጻፍ(ወር_መጠሪያ(ቀኑ[1]) + " " + ወደ_ግዕዝ(ቀኑ[2]) + " ቀን " + ወደ_ግዕዝ(ቀኑ[0]))
```

This one has no fixed output: it shows today's date, so it changes every day.

A date is just a collection of three numbers, so everything you already know
works on it. `ቀኑ[1]` is the month because positions start at 0.

## Converting from the Gregorian calendar

`ከግሪጎሪ` takes a Gregorian year, month and day:

```ahadu
ጻፍ(ከግሪጎሪ(2024፣ 9፣ 11))
```

```ውጤት
[2017፣ 1፣ 1]
```

11 September 2024 was መስከረም 1, 2017 — Ethiopian New Year. The Ethiopian year
runs seven or eight behind the Gregorian one, depending on which side of
መስከረም 1 you are:

```ahadu
ጻፍ(ከግሪጎሪ(2026፣ 1፣ 1))
```

```ውጤት
[2018፣ 4፣ 23]
```

And New Year does not always fall on the same Gregorian day. It is 11
September, except when the February that follows has 29 days, and then it is
the 12th:

```ahadu
ጻፍ(ከግሪጎሪ(2023፣ 9፣ 12))
ጻፍ(ከግሪጎሪ(2024፣ 9፣ 11))
```

```ውጤት
[2016፣ 1፣ 1]
[2017፣ 1፣ 1]
```

A date that does not exist is an error rather than a guess:

```ahadu error=AH3022
ጻፍ(ከግሪጎሪ(2024፣ 2፣ 31))
```

## Exercises

### 1. What does it print?

```ahadu fragment
ጻፍ(ወደ_ግዕዝ(25)፣ ወደ_ቁጥር("፻፲"))
```

<details class="answer">
<summary>Show the answer</summary>

25 is twenty (`፳`) and five (`፭`). `፻፲` is a hundred and ten.

```ahadu
ጻፍ(ወደ_ግዕዝ(25)፣ ወደ_ቁጥር("፻፲"))
```

```ውጤት
፳፭ 110
```

</details>

### 2. Change a program

Change the program that lists the months so it writes how many days each
month has. Use 5 for ጳጉሜ.

<details class="answer">
<summary>Show the answer</summary>

```ahadu
ወር = 1
ወር <= 13 እስከሆነ ድረስ፦
    ወር < 13 ከሆነ፦
        ጻፍ(ወር_መጠሪያ(ወር)፣ 30)
    አለበለዚያ፦
        ጻፍ(ወር_መጠሪያ(ወር)፣ 5)
    ወር = ወር + 1
```

```ውጤት
መስከረም 30
ጥቅምት 30
ኅዳር 30
ታኅሣሥ 30
ጥር 30
የካቲት 30
መጋቢት 30
ሚያዝያ 30
ግንቦት 30
ሰኔ 30
ሐምሌ 30
ነሐሴ 30
ጳጉሜ 5
```

</details>

### 3. Write your own

Someone was born on 15 May 2010 in the Gregorian calendar. Write their
birthday as a sentence in the Ethiopian calendar, with the day and year in
Ge'ez numerals.

<details class="answer">
<summary>Show the answer</summary>

```ahadu
ቀኑ = ከግሪጎሪ(2010፣ 5፣ 15)

ጻፍ("የተወለድኩት " + ወር_መጠሪያ(ቀኑ[1]) + " " + ወደ_ግዕዝ(ቀኑ[2]) + " ቀን " + ወደ_ግዕዝ(ቀኑ[0]) + " ዓ.ም. ነው።")
```

```ውጤት
የተወለድኩት ግንቦት ፯ ቀን ፳፻፪ ዓ.ም. ነው።
```

Put your own birthday in the first line and run it.

</details>
