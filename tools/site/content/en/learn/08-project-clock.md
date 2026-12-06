---
id: project-clock
title: Project: the Ethiopian clock
summary: Turning a 24-hour time into Ethiopian time, with Ge'ez numerals
order: 80
---

In Ethiopia the day starts at sunrise, not at midnight. When a phone says
07:30, an Ethiopian clock says 1:30 in the morning: the day began an hour and
a half ago.

In this project you will write a program that turns a 24-hour time into
Ethiopian time, says which part of the day it is, and writes the hour in
Ge'ez numerals. It uses what the earlier lessons taught: conditions, loops,
collections, functions, input, `%` and `ወደ_ግዕዝ`.

## Step 1: Take away six

The Ethiopian day starts six hours after midnight, at 6 in the morning. So
the first idea is simple: take away six.

```ahadu
ሰዓቶች = [9፣ 14፣ 20፣ 3]

ሰዓቶች ለእያንዳንዱ ሰዓት፦
    ጻፍ(ሰዓት፣ "→"፣ ሰዓት - 6)
```

```ውጤት
9 → 3
14 → 8
20 → 14
3 → -3
```

The first two are right. 09:00 is 3 in the morning, and 14:00 is 8 in the
afternoon. The last two are wrong. An Ethiopian clock has twelve hours, like
any clock face, so there is no 14 o'clock and no −3 o'clock.

Trying a few hours you can check in your head is how you find a mistake like
this. Pick some easy ones and some awkward ones.

## Step 2: Go round the clock

When a clock passes 12, it starts again from the beginning. `%` does the same:
`% 12` gives the remainder after dividing by 12, so the answer always stays
below 12.

You might write `(ሰዓት - 6) % 12`. But for 3 that is `-3 % 12`, and in Ahadu
that is still `-3`, because the remainder keeps the minus sign. So add six
instead. On a 12-hour clock, six hours forward and six hours back land in the
same place.

```ahadu
ሰዓቶች = [9፣ 14፣ 20፣ 3፣ 6፣ 18]

ሰዓቶች ለእያንዳንዱ ሰዓት፦
    ጻፍ(ሰዓት፣ "→"፣ (ሰዓት + 6) % 12)
```

```ውጤት
9 → 3
14 → 8
20 → 2
3 → 9
6 → 0
18 → 0
```

Better: 20:00 is now 2 in the evening, and 03:00 is 9 at night. But look at
the last two. At 6 in the morning, when the day starts, an Ethiopian clock
says **12**, not 0. There is no 0 on a clock face.

## Step 3: A function, with 12 instead of 0

Put the rule in a function, and turn 0 into 12:

```ahadu
ተግባር ወደ_ኢትዮጵያ_ሰዓት(ሰዓት)፦
    መልስ = (ሰዓት + 6) % 12
    መልስ == 0 ከሆነ፦
        መልስ = 12
    ተመላሽ መልስ

ሰዓቶች = [0፣ 3፣ 6፣ 7፣ 12፣ 18]

ሰዓቶች ለእያንዳንዱ ሰዓት፦
    ጻፍ(ሰዓት፣ "→"፣ ወደ_ኢትዮጵያ_ሰዓት(ሰዓት))
```

```ውጤት
0 → 6
3 → 9
6 → 12
7 → 1
12 → 6
18 → 12
```

Check the hard ones. Midnight is 6 o'clock at night. Noon is 6 o'clock in the
day. 7 in the morning is 1 o'clock: the first hour of the day.

Notice that 6 and 18 both give 12, and 0 and 12 both give 6. The Ethiopian
clock goes round twice a day, once from sunrise and once from sunset. So the
hour alone is not enough. We also need to say which part of the day it is.

## Step 4: Which part of the day

In Amharic the parts of the day are ጠዋት (morning), ከሰዓት (afternoon), ማታ
(evening) and ሌሊት (night). Each one is six hours long. The function decides
from the 24-hour time, because that number never repeats in a day.

This program prints every hour of the day, so you can check the whole rule at
once:

```ahadu
ተግባር ወደ_ኢትዮጵያ_ሰዓት(ሰዓት)፦
    መልስ = (ሰዓት + 6) % 12
    መልስ == 0 ከሆነ፦
        መልስ = 12
    ተመላሽ መልስ

ተግባር ክፍለ_ቀን(ሰዓት)፦
    ሰዓት < 6 ከሆነ፦
        ተመላሽ "ሌሊት"
    ግን ሰዓት < 12 ከሆነ፦
        ተመላሽ "ጠዋት"
    ግን ሰዓት < 18 ከሆነ፦
        ተመላሽ "ከሰዓት"
    ተመላሽ "ማታ"

ሰዓት = 0
ሰዓት < 24 እስከሆነ ድረስ፦
    ጻፍ(ሰዓት፣ "→"፣ ክፍለ_ቀን(ሰዓት)፣ ወደ_ኢትዮጵያ_ሰዓት(ሰዓት))
    ሰዓት = ሰዓት + 1
```

```ውጤት
0 → ሌሊት 6
1 → ሌሊት 7
2 → ሌሊት 8
3 → ሌሊት 9
4 → ሌሊት 10
5 → ሌሊት 11
6 → ጠዋት 12
7 → ጠዋት 1
8 → ጠዋት 2
9 → ጠዋት 3
10 → ጠዋት 4
11 → ጠዋት 5
12 → ከሰዓት 6
13 → ከሰዓት 7
14 → ከሰዓት 8
15 → ከሰዓት 9
16 → ከሰዓት 10
17 → ከሰዓት 11
18 → ማታ 12
19 → ማታ 1
20 → ማታ 2
21 → ማታ 3
22 → ማታ 4
23 → ማታ 5
```

Read it from the top. 12 o'clock comes twice: at sunrise and at sunset. From
sunrise the day counts 12, 1, 2 … up to 11. From sunset the night counts the
same way.

## Step 5: The whole program

Now ask for a time. People write a time like `07:30`, so `ከፋፍል` can split it
at the `:`. The minutes are the same on both clocks; only the hour changes.

The hour goes into Ge'ez numerals with `ወደ_ግዕዝ`. That works because of step
3: the hour is never 0 now, and zero has no Ge'ez numeral.

```ahadu
ተግባር ወደ_ኢትዮጵያ_ሰዓት(ሰዓት)፦
    መልስ = (ሰዓት + 6) % 12
    መልስ == 0 ከሆነ፦
        መልስ = 12
    ተመላሽ መልስ

ተግባር ክፍለ_ቀን(ሰዓት)፦
    ሰዓት < 6 ከሆነ፦
        ተመላሽ "ሌሊት"
    ግን ሰዓት < 12 ከሆነ፦
        ተመላሽ "ጠዋት"
    ግን ሰዓት < 18 ከሆነ፦
        ተመላሽ "ከሰዓት"
    ተመላሽ "ማታ"

ተግባር ሁለት_አሃዝ(ቁ)፦
    ቁ < 10 ከሆነ፦
        ተመላሽ "0" + ወደ_ጽሁፍ(ቁ)
    ተመላሽ ወደ_ጽሁፍ(ቁ)

መስመር = አንብብ("ሰዓት (ለምሳሌ 07:30)፦ ")
ክፍሎች = ከፋፍል(መስመር፣ ":")
ሰዓት = ወደ_ቁጥር(ክፍሎች[0])
ደቂቃ = ወደ_ቁጥር(ክፍሎች[1])

ክፍል = ክፍለ_ቀን(ሰዓት)
ኢትዮ_ሰዓት = ወደ_ኢትዮጵያ_ሰዓት(ሰዓት)

ጻፍ(ክፍል፣ ወደ_ጽሁፍ(ኢትዮ_ሰዓት) + ":" + ሁለት_አሃዝ(ደቂቃ))
ጻፍ(ክፍል፣ ወደ_ግዕዝ(ኢትዮ_ሰዓት)፣ "ሰዓት")
```

```ግቤት
07:30
```

```ውጤት
ሰዓት (ለምሳሌ 07:30)፦ ጠዋት 1:30
ጠዋት ፩ ሰዓት
```

`ሁለት_አሃዝ` writes 5 minutes as `05`, so 07:05 becomes 1:05 and not 1:5.

Press **Run** and type a time of your own. Try `00:15`, `12:00` and `18:45`.

## Exercises

**1.** Print the minutes in Ge'ez numerals too: `ጠዋት ፩ ሰዓት ከ፴ ደቂቃ`. Be
careful: what should happen at 07:00?

<details class="answer">
<summary>Show the answer</summary>

```ahadu
ተግባር ወደ_ኢትዮጵያ_ሰዓት(ሰዓት)፦
    መልስ = (ሰዓት + 6) % 12
    መልስ == 0 ከሆነ፦
        መልስ = 12
    ተመላሽ መልስ

ተግባር ክፍለ_ቀን(ሰዓት)፦
    ሰዓት < 6 ከሆነ፦
        ተመላሽ "ሌሊት"
    ግን ሰዓት < 12 ከሆነ፦
        ተመላሽ "ጠዋት"
    ግን ሰዓት < 18 ከሆነ፦
        ተመላሽ "ከሰዓት"
    ተመላሽ "ማታ"

መስመር = አንብብ("ሰዓት (ለምሳሌ 07:30)፦ ")
ክፍሎች = ከፋፍል(መስመር፣ ":")
ሰዓት = ወደ_ቁጥር(ክፍሎች[0])
ደቂቃ = ወደ_ቁጥር(ክፍሎች[1])

ጽሁፉ = ክፍለ_ቀን(ሰዓት) + " " + ወደ_ግዕዝ(ወደ_ኢትዮጵያ_ሰዓት(ሰዓት)) + " ሰዓት"

ደቂቃ > 0 ከሆነ፦
    ጽሁፉ = ጽሁፉ + " ከ" + ወደ_ግዕዝ(ደቂቃ) + " ደቂቃ"

ጻፍ(ጽሁፉ)
```

```ግቤት
07:30
```

```ውጤት
ሰዓት (ለምሳሌ 07:30)፦ ጠዋት ፩ ሰዓት ከ፴ ደቂቃ
```

At 07:00 the minutes are 0, and `ወደ_ግዕዝ(0)` is an error, because zero has no
Ge'ez numeral. So the program adds the minutes only when there are some, and
07:00 is just `ጠዋት ፩ ሰዓት`.

</details>

**2.** Go the other way. A friend says "let's meet at ማታ 2 ሰዓት". Write a function
that turns the part of the day and the Ethiopian hour back into the 24-hour
hour on your phone.

<details class="answer">
<summary>Show the answer</summary>

```ahadu
ተግባር ወደ_24_ሰዓት(ክፍል፣ ሰዓት)፦
    መልስ = ሰዓት % 12 + 6
    ክፍል == "ማታ" ወይም ክፍል == "ሌሊት" ከሆነ፦
        መልስ = (መልስ + 12) % 24
    ተመላሽ መልስ

ጻፍ(ወደ_24_ሰዓት("ጠዋት"፣ 1))
ጻፍ(ወደ_24_ሰዓት("ከሰዓት"፣ 6))
ጻፍ(ወደ_24_ሰዓት("ማታ"፣ 2))
ጻፍ(ወደ_24_ሰዓት("ሌሊት"፣ 6))
```

```ውጤት
7
12
20
0
```

`ሰዓት % 12` turns 12 into 0 and leaves the other hours alone. Adding 6 gives
the daytime hour: ጠዋት 12 is 6, and ጠዋት 1 is 7. At night it is twelve hours
later, and `% 24` takes ሌሊት 6 round to midnight, 0.

</details>
