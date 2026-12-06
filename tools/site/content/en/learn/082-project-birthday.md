---
id: project-birthday
title: Project: my birthday in the Ethiopian calendar
summary: ከግሪጎሪ, ወር_መጠሪያ and ወደ_ግዕዝ together, on your own birth date
order: 82
---

A birthday has a date in each calendar. The one in a passport is usually
Gregorian. In this project you will write a program that takes a Gregorian
birth date and writes it the Ethiopian way: the month by its name, and the
day and the year in Ge'ez numerals.

It uses collections, functions, input, and the calendar tools from the
lesson on Amharic numbers and dates.

## Step 1: Convert the date

`ከግሪጎሪ` takes a Gregorian year, month and day, and gives back the Ethiopian
date as a collection of three numbers in the same order.

```ahadu
ልደት = ከግሪጎሪ(2012፣ 5፣ 19)
ጻፍ(ልደት)
```

```ውጤት
[2004፣ 9፣ 11]
```

Someone born on 19 May 2012 was born on day 11 of month 9, in the year 2004.
The Ethiopian year is eight behind here. From መስከረም 1 to the end of December
it is seven behind.

## Step 2: The month by name

Take the three numbers out by position. `ወር_መጠሪያ` turns the month number into
its name.

```ahadu
ልደት = ከግሪጎሪ(2012፣ 5፣ 19)

ዓመት = ልደት[0]
ወር = ልደት[1]
ቀን = ልደት[2]

ጻፍ(ወር_መጠሪያ(ወር) + " " + ወደ_ጽሁፍ(ቀን) + " ቀን " + ወደ_ጽሁፍ(ዓመት) + " ዓ.ም.")
```

```ውጤት
ግንቦት 11 ቀን 2004 ዓ.ም.
```

This is how a date is written in Amharic: the month, the day, the word ቀን,
the year, and ዓ.ም. That is short for ዓመተ ምሕረት, which marks a year in the
Ethiopian calendar.

## Step 3: Ge'ez numerals, in a function

Now write the day and the year with `ወደ_ግዕዝ`. Put it in a function, so it
works for any date:

```ahadu
ተግባር በግዕዝ(ቀኑ)፦
    ተመላሽ ወር_መጠሪያ(ቀኑ[1]) + " " + ወደ_ግዕዝ(ቀኑ[2]) + " ቀን " + ወደ_ግዕዝ(ቀኑ[0]) + " ዓ.ም."

ጻፍ(በግዕዝ(ከግሪጎሪ(2012፣ 5፣ 19)))
ጻፍ(በግዕዝ(ከግሪጎሪ(2024፣ 9፣ 11)))
```

```ውጤት
ግንቦት ፲፩ ቀን ፳፻፬ ዓ.ም.
መስከረም ፩ ቀን ፳፻፲፯ ዓ.ም.
```

The second one is a birthday on Ethiopian New Year.

There is no zero in Ge'ez numerals, but that is no problem here. A day,
a month and a year are never 0.

## Step 4: The Gregorian date in Amharic

Amharic has names for the Gregorian months too, taken from English: ጃንዋሪ,
ፌብሩዋሪ and so on. Ahadu has no built-in for them, so keep them in a
collection. A collection may run over several lines, until its `]`.

```ahadu
ግሪጎሪ_ወሮች = [
    "ጃንዋሪ"፣ "ፌብሩዋሪ"፣ "ማርች"፣ "ኤፕሪል"፣
    "ሜይ"፣ "ጁን"፣ "ጁላይ"፣ "ኦገስት"፣
    "ሴፕቴምበር"፣ "ኦክቶበር"፣ "ኖቬምበር"፣ "ዲሴምበር"
]

ተግባር ግሪጎሪ_በቃል(ዓመት፣ ወር፣ ቀን)፦
    ተመላሽ ግሪጎሪ_ወሮች[ወር - 1] + " " + ወደ_ጽሁፍ(ቀን) + " ቀን " + ወደ_ጽሁፍ(ዓመት) + " እ.ኤ.አ."

ጻፍ(ግሪጎሪ_በቃል(2012፣ 5፣ 19))
ጻፍ(ግሪጎሪ_በቃል(2024፣ 9፣ 11))
```

```ውጤት
ሜይ 19 ቀን 2012 እ.ኤ.አ.
ሴፕቴምበር 11 ቀን 2024 እ.ኤ.አ.
```

The months are numbered from 1, but positions start at 0, so month 5 is at
position 4. That is why it says `ወር - 1`. እ.ኤ.አ. is short for እንደ ኤውሮፓውያን
አቆጣጠር, "by the European calendar", which marks a Gregorian year.

## Step 5: The whole program

Ask for the date, then print it in both calendars:

```ahadu
ግሪጎሪ_ወሮች = [
    "ጃንዋሪ"፣ "ፌብሩዋሪ"፣ "ማርች"፣ "ኤፕሪል"፣
    "ሜይ"፣ "ጁን"፣ "ጁላይ"፣ "ኦገስት"፣
    "ሴፕቴምበር"፣ "ኦክቶበር"፣ "ኖቬምበር"፣ "ዲሴምበር"
]

ተግባር ግሪጎሪ_በቃል(ዓመት፣ ወር፣ ቀን)፦
    ተመላሽ ግሪጎሪ_ወሮች[ወር - 1] + " " + ወደ_ጽሁፍ(ቀን) + " ቀን " + ወደ_ጽሁፍ(ዓመት) + " እ.ኤ.አ."

ተግባር በግዕዝ(ቀኑ)፦
    ተመላሽ ወር_መጠሪያ(ቀኑ[1]) + " " + ወደ_ግዕዝ(ቀኑ[2]) + " ቀን " + ወደ_ግዕዝ(ቀኑ[0]) + " ዓ.ም."

ዓመት = ወደ_ቁጥር(አንብብ("የተወለዱበት ዓመት፦ "))
ወር = ወደ_ቁጥር(አንብብ("ወር (1-12)፦ "))
ቀን = ወደ_ቁጥር(አንብብ("ቀን፦ "))

ልደት = ከግሪጎሪ(ዓመት፣ ወር፣ ቀን)

ጻፍ("በግሪጎሪ፦"፣ ግሪጎሪ_በቃል(ዓመት፣ ወር፣ ቀን))
ጻፍ("በኢትዮጵያ፦"፣ በግዕዝ(ልደት))
```

```ግቤት
2012
5
19
```

```ውጤት
የተወለዱበት ዓመት፦ ወር (1-12)፦ ቀን፦ በግሪጎሪ፦ ሜይ 19 ቀን 2012 እ.ኤ.አ.
በኢትዮጵያ፦ ግንቦት ፲፩ ቀን ፳፻፬ ዓ.ም.
```

Press **Run** and type your own birthday. A date that does not exist, like
31 February, stops with an error, `AH3022`, instead of giving a wrong answer.

## Exercises

**1.** Work out the age in Ethiopian years. Use a fixed "today" written in the
program, so the answer can be checked.

<details class="answer">
<summary>Show the answer</summary>

```ahadu
ልደት = ከግሪጎሪ(2012፣ 5፣ 19)
ዛሬ_ቀን = ከግሪጎሪ(2026፣ 12፣ 5)

ዕድሜ = ዛሬ_ቀን[0] - ልደት[0]

ዛሬ_ቀን[1] < ልደት[1] ከሆነ፦
    ዕድሜ = ዕድሜ - 1
ግን ዛሬ_ቀን[1] == ልደት[1] እና ዛሬ_ቀን[2] < ልደት[2] ከሆነ፦
    ዕድሜ = ዕድሜ - 1

ጻፍ("ዛሬ፦"፣ ዛሬ_ቀን)
ጻፍ("ዕድሜ፦"፣ ዕድሜ)
```

```ውጤት
ዛሬ፦ [2019፣ 3፣ 26]
ዕድሜ፦ 14
```

First subtract the years: 2019 − 2004 is 15. But if this year's birthday has
not come yet, the person is one year younger. That is the case when today's
month is earlier, or when it is the same month and today's day is earlier.
Here today is in month 3, ኅዳር, and the birthday is in month 9, ግንቦት, so the
age is 14.

Write `ዛሬ()` instead of `ከግሪጎሪ(2026፣ 12፣ 5)` to use the real today. The
page could not check that answer, because it changes every day.

</details>

**2.** Some birthdays fall on a holiday. Ethiopian New Year, እንቁጣጣሽ, is
always መስከረም 1, and መስቀል is always መስከረም 17. Print a message when a
birthday falls on one of them.

<details class="answer">
<summary>Show the answer</summary>

```ahadu
ተግባር በግዕዝ(ቀኑ)፦
    ተመላሽ ወር_መጠሪያ(ቀኑ[1]) + " " + ወደ_ግዕዝ(ቀኑ[2]) + " ቀን " + ወደ_ግዕዝ(ቀኑ[0]) + " ዓ.ም."

ልደት = ከግሪጎሪ(2012፣ 9፣ 11)
ጻፍ(በግዕዝ(ልደት))

ልደት[1] == 1 እና ልደት[2] == 1 ከሆነ፦
    ጻፍ("በእንቁጣጣሽ ተወልደዋል — መልካም አዲስ ዓመት!")
ግን ልደት[1] == 1 እና ልደት[2] == 17 ከሆነ፦
    ጻፍ("በመስቀል በዓል ተወልደዋል!")
```

```ውጤት
መስከረም ፩ ቀን ፳፻፭ ዓ.ም.
በእንቁጣጣሽ ተወልደዋል — መልካም አዲስ ዓመት!
```

Try `ከግሪጎሪ(2010፣ 9፣ 27)` for መስቀል. On any other day neither condition is
true, and only the date is printed.

</details>
