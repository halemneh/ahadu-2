---
id: home
title: Ahadu
summary: A programming language written in Amharic
order: 0
---

<div class="hero">
<div>

Ahadu is a programming language written in Amharic words. Its keywords, its
variable names, its error messages — and its numerals — are all in Ge'ez
script. Nothing to install.

<div class="hero-actions">
  <a class="button" href="/en/learn/00-start/">Start learning</a>
  <a class="button button-quiet" href="/playground/">Open the playground</a>
</div>

</div>
<div>

```ahadu varies
ቤተሰብ = ["አበበ"፣ "ከበደ"፣ "አስቴር"]

ቤተሰብ ለእያንዳንዱ ስም፦
    ጻፍ(ስም፣ "—"፣ ርዝመት(ስም)፣ "ፊደል")

ቀኑ = ዛሬ()
ወሩ = ወር_መጠሪያ(ቀኑ[1])
ጻፍ("ዛሬ"፣ ወሩ፣ ወደ_ግዕዝ(ቀኑ[2])፣ "ቀን"፣ ወደ_ግዕዝ(ቀኑ[0]))
```

</div>
</div>

Change the code and press **Run**. Every snippet on this site is executed by
the real interpreter when the site is built — if the output is not what the
page claims, the page does not build.

Note that `ርዝመት("አበበ")` is **3**: Ahadu counts Ge'ez characters, not bytes.

## Why Ahadu?

Learning to program is hard on its own. Learning in a language you do not
speak is learning two things at once. Ahadu removes the second one.

<ul class="cards">
  <li>
    <h3>In your language</h3>
    <p>Keywords, built-in functions and error messages, all in Amharic.</p>
  </li>
  <li>
    <h3>Nothing to install</h3>
    <p>Edit the code inside any lesson and run it straight away.</p>
  </li>
  <li>
    <h3>Errors that explain themselves</h3>
    <p>Every error carries a code, a line and a column.</p>
  </li>
</ul>

## Use Ahadu offline

Ahadu does not need an internet connection. Choose the way that suits you:

<ul class="cards">
  <li>
    <h3>The playground</h3>
    <p>Press <strong>Save for offline use</strong> at the bottom of any page.
    The <a href="/playground/">playground</a> and every lesson then work with
    no connection. Your browser can also install the site as an app.</p>
  </li>
  <li>
    <h3>VS Code</h3>
    <p>Install the <a href="https://marketplace.visualstudio.com/items?itemName=ahadu.ahaducode">AhaduCode</a>
    extension (search for “AhaduCode” under Extensions). It colours your
    code and runs <code>.ahadu</code> files with ▶. The interpreter is built
    in, so there is nothing else to install.</p>
  </li>
  <li>
    <h3>The command line</h3>
    <p>With Node.js 20 or newer, run
    <code>npm install -g @halemneh/ahadu</code>. Then
    <code>ahadu ፋይል.ahadu</code> runs a program and <code>ahadu</code> on
    its own opens the REPL.
    <a href="https://www.npmjs.com/package/@halemneh/ahadu">On npm</a></p>
  </li>
</ul>

## What does it look like?

The condition comes first and the keyword follows — the way Amharic says it.

```ahadu
ዕድሜ = 20

ዕድሜ > 18 ከሆነ፦
    ጻፍ("ትልቅ ሰው")
አለበለዚያ፦
    ጻፍ("ልጅ")
```

```ውጤት
ትልቅ ሰው
```

`ዕድሜ > 18 ከሆነ፦` reads as "age is greater than 18, if so:". The test is
stated, then what to do about it — which is the order the sentence takes in
Amharic, and the opposite of the order English-based languages use.

Functions are written the same way.

```ahadu
ተግባር ሰላምታ(ስም)፦
    ተመላሽ "ሰላም " + ስም + "!"

ጻፍ(ሰላምታ("ዓለም"))
```

```ውጤት
ሰላም ዓለም!
```
