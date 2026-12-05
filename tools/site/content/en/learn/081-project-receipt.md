---
id: project-receipt
title: Project: a shop receipt in Birr
summary: Collections, a function for each line, 15% VAT, and rounding to the santim
order: 81
---

A shop gives you a receipt, a ደረሰኝ: what you bought, how many of each, the
VAT, and the total. In this project you will write one for Emama Tsige's shop,
የእማማ ጽጌ ሱቅ, correct to the santim.

It uses collections, loops, functions, and the rounding tools from the
library lesson.

## Step 1: The shopping, and one line of the receipt

Three collections hold the shopping: the name of each item, its price in Birr,
and how many were bought. The same position in each collection is the same
item. Position 0 is teff: 165.50 Birr a kilo, and 5 kilos of it.

A function works out one line of the receipt: the price times the quantity.

```ahadu
ዕቃዎች = ["ጤፍ"፣ "ስኳር"፣ "ዘይት"፣ "ዳቦ"]
ዋጋዎች = [165.5፣ 140.5፣ 245.75፣ 12.5]
ብዛቶች = [5፣ 2፣ 1፣ 6]

ተግባር ዋጋ_አስላ(ዋጋ፣ ብዛት)፦
    ተመላሽ ዋጋ * ብዛት

ቦታ = 0
ቦታ < ርዝመት(ዕቃዎች) እስከሆነ ድረስ፦
    መስመር = ዋጋ_አስላ(ዋጋዎች[ቦታ]፣ ብዛቶች[ቦታ])
    ጻፍ(ዕቃዎች[ቦታ]፣ ብዛቶች[ቦታ]፣ "x"፣ ዋጋዎች[ቦታ]፣ "="፣ መስመር)
    ቦታ = ቦታ + 1
```

```ውጤት
ጤፍ 5 x 165.5 = 827.5
ስኳር 2 x 140.5 = 281
ዘይት 1 x 245.75 = 245.75
ዳቦ 6 x 12.5 = 75
```

The loop counts positions, because it needs the same position in three
collections at once. `ለእያንዳንዱ` would give you the items, but not their prices.

## Step 2: The subtotal and the VAT

Add up the lines as the loop goes. Then add the VAT. In Ethiopia it is 15
percent, which means 15 hundredths: multiply by 15 and divide by 100.

```ahadu
ዋጋዎች = [165.5፣ 140.5፣ 245.75፣ 12.5]
ብዛቶች = [5፣ 2፣ 1፣ 6]

ተግባር ዋጋ_አስላ(ዋጋ፣ ብዛት)፦
    ተመላሽ ዋጋ * ብዛት

ንዑስ_ድምር = 0
ቦታ = 0
ቦታ < ርዝመት(ዋጋዎች) እስከሆነ ድረስ፦
    ንዑስ_ድምር = ንዑስ_ድምር + ዋጋ_አስላ(ዋጋዎች[ቦታ]፣ ብዛቶች[ቦታ])
    ቦታ = ቦታ + 1

ታክስ = ንዑስ_ድምር * 15 / 100

ጻፍ("ንዑስ ድምር፦"፣ ንዑስ_ድምር)
ጻፍ("ተ.እ.ታ.፦"፣ ታክስ)
ጻፍ("ጠቅላላ፦"፣ ንዑስ_ድምር + ታክስ)
```

```ውጤት
ንዑስ ድምር፦ 1429.25
ተ.እ.ታ.፦ 214.3875
ጠቅላላ፦ 1643.6375
```

ተ.እ.ታ. is how Amharic writes VAT: ተጨማሪ እሴት ታክስ.

The VAT comes to 214.3875 Birr. But a Birr has 100 santim, and nobody can pay
three quarters of a santim. The money has to be rounded.

## Step 3: Round to the santim

`ቅርብ_ሙሉ_ቁጥር` rounds to a whole number. To round to the santim, count in
santim first: multiply by 100, round, then divide by 100 to get Birr back.
214.3875 × 100 is 21438.75, which rounds to 21439, which is 214.39 Birr.

```ahadu
ተግባር አጠጋጋ(ገንዘብ)፦
    ተመላሽ ቅርብ_ሙሉ_ቁጥር(ገንዘብ * 100) / 100

ንዑስ_ድምር = 1429.25
ታክስ = አጠጋጋ(ንዑስ_ድምር * 15 / 100)

ጻፍ("ተ.እ.ታ.፦"፣ ታክስ)
ጻፍ("ጠቅላላ፦"፣ ንዑስ_ድምር + ታክስ)
ጻፍ("ጠቅላላ፦"፣ አጠጋጋ(ንዑስ_ድምር + ታክስ))
```

```ውጤት
ተ.እ.ታ.፦ 214.39
ጠቅላላ፦ 1643.6399999999999
ጠቅላላ፦ 1643.64
```

Look at the middle line. 1429.25 + 214.39 is 1643.64, but the computer says
1643.6399999999999.

This is not a mistake in your program. A computer keeps numbers in binary,
and most decimals cannot be kept exactly in binary. It is the same as writing
⅓ in decimals: 0.333… never ends, so you have to stop somewhere. The
difference is tiny, but Ahadu does not hide it. (Try `ጻፍ(0.1 + 0.2)`.)

Rounding to the santim again fixes it. With money, round after every step
that can make new decimals.

## Step 4: Two decimal places

A receipt writes 281 Birr as 281.00, and 827.5 as 827.50. Ahadu writes a
number as short as it can: `281`, `827.5`. So for the receipt, turn the money
into text yourself:

```ahadu
ተግባር በብር(ገንዘብ)፦
    ሳንቲም = ቅርብ_ሙሉ_ቁጥር(ገንዘብ * 100)
    ብር = ወለል_ዋጋ(ሳንቲም / 100)
    ቀሪ = ሳንቲም % 100
    ቀሪ < 10 ከሆነ፦
        ተመላሽ ወደ_ጽሁፍ(ብር) + ".0" + ወደ_ጽሁፍ(ቀሪ)
    ተመላሽ ወደ_ጽሁፍ(ብር) + "." + ወደ_ጽሁፍ(ቀሪ)

ጻፍ(281፣ 827.5፣ 0.05)
ጻፍ(በብር(281)፣ በብር(827.5)፣ በብር(0.05))
```

```ውጤት
281 827.5 0.05
281.00 827.50 0.05
```

`በብር` counts everything in santim, which is a whole number. The Birr are the
whole hundreds: `ወለል_ዋጋ` drops what is left over. The santim are what is left
over: `% 100`. When there are fewer than 10 santim, it adds a 0, so that 5
santim is written `.05` and not `.5`.

## Step 5: The whole program

Put the pieces together, and add a heading and a thank-you:

```ahadu
ዕቃዎች = ["ጤፍ"፣ "ስኳር"፣ "ዘይት"፣ "ዳቦ"]
ዋጋዎች = [165.5፣ 140.5፣ 245.75፣ 12.5]
ብዛቶች = [5፣ 2፣ 1፣ 6]

ተግባር ዋጋ_አስላ(ዋጋ፣ ብዛት)፦
    ተመላሽ ዋጋ * ብዛት

ተግባር አጠጋጋ(ገንዘብ)፦
    ተመላሽ ቅርብ_ሙሉ_ቁጥር(ገንዘብ * 100) / 100

ተግባር በብር(ገንዘብ)፦
    ሳንቲም = ቅርብ_ሙሉ_ቁጥር(ገንዘብ * 100)
    ብር = ወለል_ዋጋ(ሳንቲም / 100)
    ቀሪ = ሳንቲም % 100
    ቀሪ < 10 ከሆነ፦
        ተመላሽ ወደ_ጽሁፍ(ብር) + ".0" + ወደ_ጽሁፍ(ቀሪ)
    ተመላሽ ወደ_ጽሁፍ(ብር) + "." + ወደ_ጽሁፍ(ቀሪ)

ጻፍ("የእማማ ጽጌ ሱቅ")
ጻፍ("-------------------------")

ንዑስ_ድምር = 0
ቦታ = 0
ቦታ < ርዝመት(ዕቃዎች) እስከሆነ ድረስ፦
    መስመር = ዋጋ_አስላ(ዋጋዎች[ቦታ]፣ ብዛቶች[ቦታ])
    ጻፍ(ዕቃዎች[ቦታ]፣ ብዛቶች[ቦታ]፣ "x"፣ በብር(ዋጋዎች[ቦታ])፣ "="፣ በብር(መስመር))
    ንዑስ_ድምር = ንዑስ_ድምር + መስመር
    ቦታ = ቦታ + 1

ታክስ = አጠጋጋ(ንዑስ_ድምር * 15 / 100)
ጠቅላላ = አጠጋጋ(ንዑስ_ድምር + ታክስ)

ጻፍ("-------------------------")
ጻፍ("ንዑስ ድምር፦"፣ በብር(ንዑስ_ድምር))
ጻፍ("ተ.እ.ታ. 15%፦"፣ በብር(ታክስ))
ጻፍ("ጠቅላላ፦"፣ በብር(ጠቅላላ)፣ "ብር")
ጻፍ("እናመሰግናለን!")
```

```ውጤት
የእማማ ጽጌ ሱቅ
-------------------------
ጤፍ 5 x 165.50 = 827.50
ስኳር 2 x 140.50 = 281.00
ዘይት 1 x 245.75 = 245.75
ዳቦ 6 x 12.50 = 75.00
-------------------------
ንዑስ ድምር፦ 1429.25
ተ.እ.ታ. 15%፦ 214.39
ጠቅላላ፦ 1643.64 ብር
እናመሰግናለን!
```

The VAT is rounded before it is added, so the numbers printed on the receipt
add up exactly.

Change the collections to your own shopping. To add an item, add one value to
each of the three collections, in the same position.

## Exercises

**1.** The shop gives 5% off when the subtotal is over 1000 Birr. Take the
discount off before the VAT, and show it on the receipt.

<details class="answer">
<summary>Show the answer</summary>

This starts from the subtotal, so that the answer stays short.

```ahadu
ተግባር አጠጋጋ(ገንዘብ)፦
    ተመላሽ ቅርብ_ሙሉ_ቁጥር(ገንዘብ * 100) / 100

ተግባር በብር(ገንዘብ)፦
    ሳንቲም = ቅርብ_ሙሉ_ቁጥር(ገንዘብ * 100)
    ብር = ወለል_ዋጋ(ሳንቲም / 100)
    ቀሪ = ሳንቲም % 100
    ቀሪ < 10 ከሆነ፦
        ተመላሽ ወደ_ጽሁፍ(ብር) + ".0" + ወደ_ጽሁፍ(ቀሪ)
    ተመላሽ ወደ_ጽሁፍ(ብር) + "." + ወደ_ጽሁፍ(ቀሪ)

ንዑስ_ድምር = 1429.25
ጻፍ("ንዑስ ድምር፦"፣ በብር(ንዑስ_ድምር))

ቅናሽ = 0
ንዑስ_ድምር > 1000 ከሆነ፦
    ቅናሽ = አጠጋጋ(ንዑስ_ድምር * 5 / 100)
    ጻፍ("ቅናሽ 5%፦"፣ "-" + በብር(ቅናሽ))

ከቅናሽ_በኋላ = ንዑስ_ድምር - ቅናሽ
ታክስ = አጠጋጋ(ከቅናሽ_በኋላ * 15 / 100)
ጠቅላላ = አጠጋጋ(ከቅናሽ_በኋላ + ታክስ)

ጻፍ("ተ.እ.ታ. 15%፦"፣ በብር(ታክስ))
ጻፍ("ጠቅላላ፦"፣ በብር(ጠቅላላ)፣ "ብር")
```

```ውጤት
ንዑስ ድምር፦ 1429.25
ቅናሽ 5%፦ -71.46
ተ.እ.ታ. 15%፦ 203.67
ጠቅላላ፦ 1561.46 ብር
```

The VAT is worked out on the price after the discount. Change `ንዑስ_ድምር` to
800: there is no discount line, and the VAT is on the full 800.

</details>

**2.** The customer pays 2000 Birr. Ask how much they paid, and print their
change, መልስ. If they paid too little, say how much is still owed.

<details class="answer">
<summary>Show the answer</summary>

```ahadu
ተግባር በብር(ገንዘብ)፦
    ሳንቲም = ቅርብ_ሙሉ_ቁጥር(ገንዘብ * 100)
    ብር = ወለል_ዋጋ(ሳንቲም / 100)
    ቀሪ = ሳንቲም % 100
    ቀሪ < 10 ከሆነ፦
        ተመላሽ ወደ_ጽሁፍ(ብር) + ".0" + ወደ_ጽሁፍ(ቀሪ)
    ተመላሽ ወደ_ጽሁፍ(ብር) + "." + ወደ_ጽሁፍ(ቀሪ)

ጠቅላላ = 1643.64
ክፍያ = ወደ_ቁጥር(አንብብ("የተከፈለ፦ "))

ክፍያ < ጠቅላላ ከሆነ፦
    ጻፍ("ገና"፣ በብር(ጠቅላላ - ክፍያ)፣ "ብር ይቀራል።")
አለበለዚያ፦
    ጻፍ("መልስ፦"፣ በብር(ክፍያ - ጠቅላላ)፣ "ብር")
```

```ግቤት
2000
```

```ውጤት
የተከፈለ፦ መልስ፦ 356.36 ብር
```

`2000 - 1643.64` is 356.3599999999999 inside the computer, for the reason in
step 3. `በብር` rounds to the santim as it writes, so the customer gets 356.36.

</details>
