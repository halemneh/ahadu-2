/**
 * What every error code means, for the reference page (SITE.md §5).
 *
 * The *codes* and their messages are not listed here: they are read out of
 * `MESSAGES` in `src/diagnostics.ts`, and the build fails on a code with no
 * entry. This supplies what a message alone cannot give a beginner — what
 * the error means in plain words, a program that raises it, and how to fix
 * it — in both languages.
 *
 * Every example is a whole program, and a test runs each one and checks
 * that it raises exactly its own code and nothing else; the build runs them
 * again as it renders the page. Every corrected program must run cleanly.
 * So an entry cannot describe an error the language no longer raises, or a
 * fix that does not work — the arrangement the function cards already have.
 *
 * Prose may quote code between backticks; the page renders that as code.
 */

export interface ErrorEntry {
  readonly code: string;
  /** What it means, in one or two plain sentences. */
  readonly am: string;
  readonly en: string;
  /**
   * A short, complete program that raises this code and no other — or
   * `null` for a code no program can raise, which must also be listed in
   * `NO_EXAMPLE`.
   */
  readonly eg: string | null;
  /** How to fix it, in one sentence. */
  readonly fixAm: string;
  readonly fixEn: string;
  /** The example, corrected — where that is short. It must run cleanly. */
  readonly fixed?: string;
}

/**
 * The codes that have no example, because no program can raise them.
 *
 * `AH9001` is Ahadu failing, not the program: a program that raised it
 * would be a bug to fix in `src/`, not an example to publish. A test
 * allows only these codes to go without one.
 */
export const NO_EXAMPLE: readonly string[] = ['AH9001'];

export const ERROR_ENTRIES: readonly ErrorEntry[] = [
  // -------------------------------------------------------------------------
  // Lexical
  // -------------------------------------------------------------------------
  {
    code: 'AH1001',
    am: 'ፕሮግራምዎ ውስጥ አሃዱ የማያውቀው ካራክተር አለ፤ ለምሳሌ `$` ወይም `@`።',
    en: 'Your program contains a character Ahadu does not know, such as `$` or `@`.',
    eg: 'ዋጋ = 5 $ 3\nጻፍ(ዋጋ)',
    fixAm: 'ካራክተሩን ያስወግዱ፤ ወይም ያሰቡትን ምልክት ይጻፉ፤ ለምሳሌ `+`።',
    fixEn: 'Remove the character, or write the operator you meant, such as `+`.',
    fixed: 'ዋጋ = 5 + 3\nጻፍ(ዋጋ)',
  },
  {
    code: 'AH1002',
    am: 'መስመሩ የሚጀምረው በተሳሳተ የክፍተት ብዛት ነው። መስመር ወደ ውስጥ የሚገባው በአራት ክፍተት ወይም በአንድ ታብ ነው።',
    en: 'A line starts with a number of spaces that is not a whole indent. One indent is 4 spaces or one tab.',
    eg: 'ሀ = 1\n  ለ = 2\nጻፍ(ሀ + ለ)',
    fixAm: 'መስመሩን ከሌሎቹ መስመሮች ጋር እኩል ይጀምሩት፤ በብሎክ ውስጥ ከሆነ ደግሞ በትክክል አራት ክፍተት ያስገቡ።',
    fixEn:
      'Start the line level with the lines around it, or, inside a block, indent it by exactly 4 spaces.',
    fixed: 'ሀ = 1\nለ = 2\nጻፍ(ሀ + ለ)',
  },
  {
    code: 'AH1003',
    am: 'ጽሁፉ በ`"` ተጀምሯል፤ ግን የመዝጊያው `"` የለም።',
    en: 'A piece of text was opened with `"` but never closed.',
    eg: 'ጻፍ("ሰላም)',
    fixAm: 'በጽሁፉ መጨረሻ ላይ የመዝጊያ `"` ይጨምሩ።',
    fixEn: 'Put a closing `"` at the end of the text.',
    fixed: 'ጻፍ("ሰላም")',
  },
  {
    code: 'AH1004',
    am: 'ዑደት የሚጻፈው `እስከሆነ ድረስ` ተብሎ ነው፤ በሁለቱ ቃላት መካከል አንድ ክፍተት አለ። `እስከሆነ` ብቻውን አይበቃም።',
    en: 'A loop is written `እስከሆነ ድረስ`: two words, one space between them. `እስከሆነ` alone is not enough.',
    eg: 'ቁ = 1\nቁ <= 3 እስከሆነ፦\n    ጻፍ(ቁ)\n    ቁ = ቁ + 1',
    fixAm: 'ከ`እስከሆነ` በኋላ አንድ ክፍተት ትተው `ድረስ` ይጨምሩ።',
    fixEn: 'Add `ድረስ` after `እስከሆነ`, with one space between them.',
    fixed: 'ቁ = 1\nቁ <= 3 እስከሆነ ድረስ፦\n    ጻፍ(ቁ)\n    ቁ = ቁ + 1',
  },
  {
    code: 'AH1005',
    am: 'የግዕዝ ቁጥሩ አጻጻፍ ትክክል አይደለም። አሥራ አንድ የሚጻፈው `፲፩` ነው እንጂ `፩፲` አይደለም።',
    en: 'A Ge’ez numeral is written in an order Ahadu cannot read. Eleven is `፲፩`, not `፩፲`.',
    eg: 'ጻፍ(፩፲)',
    fixAm: 'መጀመሪያ አሥሮቹን፣ ከዚያ አንዶቹን ይጻፉ፤ ወይም እንደ `11` ያሉ ተራ ቁጥሮችን ይጠቀሙ።',
    fixEn: 'Write the tens first, then the ones — or use ordinary digits, such as `11`.',
    fixed: 'ጻፍ(፲፩)',
  },

  // -------------------------------------------------------------------------
  // Syntax
  // -------------------------------------------------------------------------
  {
    code: 'AH2001',
    am: 'አሃዱ በዚህ ቦታ ያልጠበቀው ነገር አግኝቷል። ከኮዱ ቀጥሎ ያለው መልእክት ምን ይጠበቅ እንደነበር ይነግርዎታል።',
    en: 'Ahadu found something it did not expect at this point in the line. The message after the code says what it expected instead.',
    eg: 'ዕድሜ = 20\nዕድሜ > 18 ከሆነ\n    ጻፍ("አዋቂ")',
    fixAm: 'መልእክቱን ያንብቡና የሚጠየቀውን ይጻፉ፤ እዚህ ላይ ብሎኩን የሚከፍተው `፦` ነው።',
    fixEn: 'Read the message and write what it asks for — here, the `፦` that opens a block.',
    fixed: 'ዕድሜ = 20\nዕድሜ > 18 ከሆነ፦\n    ጻፍ("አዋቂ")',
  },
  {
    code: 'AH2002',
    am: '`(` ወይም `[` ተከፍቶ አልተዘጋም። መልእክቱ የተከፈተበትን መስመር ይነግርዎታል።',
    en: 'A `(` or `[` was opened and never closed. The message says which line it was opened on.',
    eg: 'ጻፍ("ሰላም"',
    fixAm: 'አገላለጹ በሚያልቅበት ቦታ የጎደለውን `)` ወይም `]` ይጨምሩ።',
    fixEn: 'Add the missing `)` or `]` where the expression ends.',
    fixed: 'ጻፍ("ሰላም")',
  },
  {
    code: 'AH2003',
    am: '`ግን` ለ`ከሆነ` ሌላ ሁኔታ ይጨምራል። ስለዚህ እንደ መጀመሪያው መስመር የራሱ ሁኔታና `ከሆነ` ያስፈልገዋል።',
    en: '`ግን` adds another condition to a `ከሆነ`, so, like the first line, it needs a condition of its own followed by `ከሆነ`.',
    eg: 'ሀ = 5\nሀ > 10 ከሆነ፦\n    ጻፍ("ትልቅ")\nግን ሀ > 3፦\n    ጻፍ("መካከለኛ")',
    fixAm: '`ግን`፣ ሁኔታውን፣ ከዚያ `ከሆነ፦` ይጻፉ። ሁኔታ ካላስፈለገ `አለበለዚያ፦` ይጠቀሙ።',
    fixEn: 'Write `ግን`, the condition, then `ከሆነ፦`. If you need no condition, use `አለበለዚያ፦`.',
    fixed: 'ሀ = 5\nሀ > 10 ከሆነ፦\n    ጻፍ("ትልቅ")\nግን ሀ > 3 ከሆነ፦\n    ጻፍ("መካከለኛ")',
  },
  {
    code: 'AH2004',
    am: '`ግን` እና `አለበለዚያ` የ`ከሆነ` ቀጣይ ናቸው። ስለዚህ ከ`ከሆነ` ብሎክ ቀጥሎ፣ በዚያው ክፍተት መምጣት አለባቸው።',
    en: '`ግን` and `አለበለዚያ` continue a `ከሆነ`, so they must come straight after a `ከሆነ` block, at the same indentation as it.',
    eg: 'ሀ = 5\nሀ > 3 ከሆነ፦\n    ጻፍ("ትልቅ")\n    አለበለዚያ፦\n        ጻፍ("ትንሽ")',
    fixAm: 'የ`አለበለዚያ` መስመሩን ከ`ከሆነ` መስመሩ ጋር በእኩል ክፍተት፣ ከብሎኩ ቀጥሎ ያስቀምጡ።',
    fixEn: 'Put `አለበለዚያ` level with its `ከሆነ`, straight after that block.',
    fixed: 'ሀ = 5\nሀ > 3 ከሆነ፦\n    ጻፍ("ትልቅ")\nአለበለዚያ፦\n    ጻፍ("ትንሽ")',
  },
  {
    code: 'AH2005',
    am: '`ተመላሽ` ከተግባር ዋጋ ይመልሳል፤ ስለዚህ በ`ተግባር` ውስጥ ብቻ ይጻፋል።',
    en: '`ተመላሽ` gives a value back from a function, so it can only be used inside a `ተግባር`.',
    eg: 'ድምር = 2 + 3\nተመላሽ ድምር',
    fixAm: 'ዋጋን ለማሳየት `ጻፍ` ይጠቀሙ። ዋጋ ለመመለስ ኮዱን በ`ተግባር` ውስጥ ያስቀምጡ።',
    fixEn: 'To show a value, use `ጻፍ`. To give one back, put the code inside a `ተግባር`.',
    fixed: 'ድምር = 2 + 3\nጻፍ(ድምር)',
  },
  {
    code: 'AH2006',
    am: 'በ`፦` የሚያልቅ መስመር ብሎክ ይከፍታል። ብሎኩ ከሥሩ አራት ክፍተት ገብቶ የተጻፈ ቢያንስ አንድ መስመር ያስፈልገዋል።',
    en: 'A line ending in `፦` opens a block, and a block needs at least one line under it, indented by 4 spaces.',
    eg: 'ዕድሜ = 20\nዕድሜ > 18 ከሆነ፦\nጻፍ("አዋቂ")',
    fixAm: 'የብሎኩ የሆኑትን መስመሮች በአራት ክፍተት ወደ ውስጥ ያስገቡ።',
    fixEn: 'Indent the lines that belong to the block by 4 spaces.',
    fixed: 'ዕድሜ = 20\nዕድሜ > 18 ከሆነ፦\n    ጻፍ("አዋቂ")',
  },
  {
    code: 'AH2007',
    am: 'በአይነት የተገለጸ ተለዋጭ፣ ለምሳሌ `ቁጥር ዕድሜ`፣ በዚያው መስመር ዋጋ ሊሰጠው ይገባል።',
    en: 'A variable declared with a type, such as `ቁጥር ዕድሜ`, must be given a value on the same line.',
    eg: 'ቁጥር ዕድሜ\nጻፍ(ዕድሜ)',
    fixAm: 'መነሻ ዋጋ ይስጡት፦ `ቁጥር ዕድሜ = 0`።',
    fixEn: 'Give it a starting value: `ቁጥር ዕድሜ = 0`.',
    fixed: 'ቁጥር ዕድሜ = 0\nጻፍ(ዕድሜ)',
  },
  {
    code: 'AH2008',
    am: 'እንደ `1 < ሀ < 10` ሁለት ማወዳደሪያዎችን ማያያዝ አይቻልም። እያንዳንዱ ማወዳደሪያ ለብቻው ይጻፋል።',
    en: 'Two comparisons cannot be chained, as in `1 < ሀ < 10`. Each comparison stands on its own.',
    eg: 'ሀ = 5\nጻፍ(1 < ሀ < 10)',
    fixAm: 'ሁለቱን ማወዳደሪያዎች ለየብቻ ጽፈው በ`እና` ያገናኙ፦ `1 < ሀ እና ሀ < 10`።',
    fixEn: 'Write the two comparisons separately and join them with `እና`: `1 < ሀ እና ሀ < 10`.',
    fixed: 'ሀ = 5\nጻፍ(1 < ሀ እና ሀ < 10)',
  },
  {
    code: 'AH2009',
    am: 'እንደ `ዝ[0:2]` ያለ ቁራጭ ማንበብ ይቻላል፤ ግን በቁራጩ ቦታ አዲስ ዋጋ ማስገባት አይቻልም።',
    en: 'A slice such as `ዝ[0:2]` can be read, but a new value cannot be put in its place.',
    eg: 'ዝ = [1፣ 2፣ 3]\nዝ[0:2] = [9]\nጻፍ(ዝ)',
    fixAm: 'ቦታዎቹን አንድ በአንድ ይቀይሩ፤ ለምሳሌ `ዝ[0] = 9`። ወይም በ`+` አዲስ ስብስብ ይሥሩ።',
    fixEn: 'Change one position at a time, such as `ዝ[0] = 9`, or build a new list with `+`.',
    fixed: 'ዝ = [1፣ 2፣ 3]\nዝ = [9] + ዝ[2:]\nጻፍ(ዝ)',
  },
  {
    code: 'AH2010',
    am: 'ይህ ቃል ለወደፊቱ የአሃዱ ስሪት የተያዘ ነው። አሁን ምንም አይሰራም፤ እንደ ስምም መጠቀም አይቻልም። የተያዙት ቃላት ከላይ ባለው የቁልፍ ቃላት ሰንጠረዥ ውስጥ አሉ።',
    en: 'This word is kept for a future version of Ahadu. It does nothing yet, and cannot be used as a name either. The keyword table above lists the reserved words.',
    eg: 'ቁ = 1\nቁ <= 10 እስከሆነ ድረስ፦\n    ጻፍ(ቁ)\n    ቁ == 3 ከሆነ፦\n        አቁም\n    ቁ = ቁ + 1',
    fixAm: 'ለስም ሌላ ቃል ይምረጡ። ዑደትን ቀደም ብለው ለማቆም፣ የሚቆምበትን ቦታ በሁኔታው ውስጥ ይጻፉ።',
    fixEn:
      'Choose another word for a name. To end a loop early, put where it stops into its condition.',
    fixed: 'ቁ = 1\nቁ <= 3 እስከሆነ ድረስ፦\n    ጻፍ(ቁ)\n    ቁ = ቁ + 1',
  },
  {
    code: 'AH2011',
    am: 'ከ`=` በስተግራ ያለው ስም፣ እንደ `ዝ[0]` ያለ የስብስብ ቦታ፣ ወይም እንደ `ሰ.ስም` ያለ ባህሪ መሆን አለበት። ቁጥር ወይም ስሌት ዋጋ ሊሰጠው አይችልም።',
    en: 'The left of `=` must be a name, a list position such as `ዝ[0]`, or an attribute such as `ሰ.ስም`. A number or a calculation cannot be given a value.',
    eg: '10 = ዕድሜ\nጻፍ(ዕድሜ)',
    fixAm: 'ስሙን በግራ፣ ዋጋውን በቀኝ ይጻፉ፦ `ዕድሜ = 10`።',
    fixEn: 'Put the name on the left and the value on the right: `ዕድሜ = 10`.',
    fixed: 'ዕድሜ = 10\nጻፍ(ዕድሜ)',
  },
  {
    code: 'AH2012',
    am: 'የአንድ ተግባር ሁለት ግቤቶች አንድ አይነት ስም አላቸው፤ ስለዚህ የትኛው ዋጋ እንደሆነ መለየት አይቻልም።',
    en: 'Two parameters of one function have the same name, so there is no telling which value is meant.',
    eg: 'ተግባር ደምር(ሀ፣ ሀ)፦\n    ተመላሽ ሀ + ሀ\nጻፍ(ደምር(2፣ 3))',
    fixAm: 'ለእያንዳንዱ ግቤት የራሱን ስም ይስጡ።',
    fixEn: 'Give each parameter a name of its own.',
    fixed: 'ተግባር ደምር(ሀ፣ ለ)፦\n    ተመላሽ ሀ + ለ\nጻፍ(ደምር(2፣ 3))',
  },
  {
    code: 'AH2013',
    am: 'የክላስ ይዘት የሚይዘው መነሻ ዋጋ ያላቸውን ባህሪዎች (`ስም = ""`)፣ አንድ `ፍጠር` እና `ተግባር` ዘዴዎችን ብቻ ነው።',
    en: 'A class body may hold only attributes with a starting value (`ስም = ""`), one `ፍጠር`, and `ተግባር` methods.',
    eg: 'ክላስ ሰው፦\n    ስም\nሰ = ሰው()\nጻፍ(ሰ.ስም)',
    fixAm: 'ለእያንዳንዱ ባህሪ መነሻ ዋጋ ይስጡ፤ ሌሎች ትእዛዞችን ወደ ዘዴ ያስገቡ።',
    fixEn: 'Give every attribute a starting value, and move any other statement into a method.',
    fixed: 'ክላስ ሰው፦\n    ስም = "አበበ"\nሰ = ሰው()\nጻፍ(ሰ.ስም)',
  },
  {
    code: 'AH2014',
    am: '`ፍጠር` አዲሱን ነገር ያዘጋጃል እንጂ ዋጋ አይመልስም። በውስጡ ያለ ዋጋ የተጻፈ `ተመላሽ` ብቻ ይፈቀዳል።',
    en: '`ፍጠር` sets up the new object and gives nothing back. Inside it, `ተመላሽ` is allowed only with no value after it.',
    eg: 'ክላስ ሰው፦\n    ስም = ""\n    ፍጠር(ስም_)፦\n        ስም = ስም_\n        ተመላሽ ስም\nሰ = ሰው("አበበ")\nጻፍ(ሰ.ስም)',
    fixAm: 'የ`ተመላሽ` መስመሩን ያስወግዱ፤ አዲሱ ነገር በራሱ ይመለሳል።',
    fixEn: 'Remove the `ተመላሽ` line: the new object is given back by itself.',
    fixed: 'ክላስ ሰው፦\n    ስም = ""\n    ፍጠር(ስም_)፦\n        ስም = ስም_\nሰ = ሰው("አበበ")\nጻፍ(ሰ.ስም)',
  },
  {
    code: 'AH2015',
    am: 'መስመሩ ከሚገባው በላይ ወደ ውስጥ ገብቷል። ብሎክ የሚገባው ከከፈተው መስመር በአንድ ደረጃ ብቻ ነው፤ ይህም አራት ክፍተት ነው።',
    en: 'A line is indented further than it should be. A block goes in exactly one level — 4 spaces — from the line that opens it.',
    eg: 'ሀ = 5\nሀ > 3 ከሆነ፦\n        ጻፍ("ትልቅ")',
    fixAm: 'ብሎኩን ከላዩ ካለው መስመር በአራት ክፍተት ብቻ ያስገቡት።',
    fixEn: 'Indent the block by 4 spaces from the line above it.',
    fixed: 'ሀ = 5\nሀ > 3 ከሆነ፦\n    ጻፍ("ትልቅ")',
  },
  {
    code: 'AH2016',
    am: 'ፕሮግራሙ ቅንፎችን፣ የ`-` ምልክቶችን ወይም ብሎኮችን አሃዱ ከሚፈቅደው በላይ እርስ በርስ አደራርቧል። ተራ ፕሮግራም ወደዚህ አይደርስም።',
    en: 'The program nests brackets, `-` signs or blocks inside each other more deeply than Ahadu allows. No ordinary program comes near the limit.',
    // A hundred and one minus signs: one more than the limit, which is the
    // shortest program that reaches it.
    eg: `ጻፍ(${'-'.repeat(101)}1)`,
    fixAm: 'አገላለጹን በትናንሽ ደረጃዎች ከፍለው እያንዳንዱን ክፍል በተለዋጭ ያስቀምጡ።',
    fixEn: 'Break the expression into smaller steps, keeping each part in a variable.',
  },

  // -------------------------------------------------------------------------
  // Runtime
  // -------------------------------------------------------------------------
  {
    code: 'AH3001',
    am: 'ፕሮግራሙ እስካሁን ዋጋ ያልተሰጠውን ስም ይጠቀማል። ስሞች ፊደል በፊደል ይነጻጸራሉ፤ ስለዚህ `ስም` እና `ስሙ` የተለያዩ ስሞች ናቸው።',
    en: 'The program uses a name that has not been given a value yet. Names are compared letter by letter, so `ስም` and `ስሙ` are different names.',
    eg: 'ስም = "አበበ"\nጻፍ(ስሙ)',
    fixAm: 'ስሙ በትክክል መጻፉን ያረጋግጡ፤ ተለዋጩንም ከመጠቀምዎ በፊት ዋጋ ይስጡት።',
    fixEn: 'Check the spelling, and give the variable a value before the line that uses it.',
    fixed: 'ስም = "አበበ"\nጻፍ(ስም)',
  },
  {
    code: 'AH3002',
    am: 'ይህ ሥራ በእነዚህ የዋጋ አይነቶች ላይ አይሰራም፤ ለምሳሌ ጽሁፍና ቁጥርን መደመር። መልእክቱ ሥራውንና አይነቶቹን ይጠቅሳል።',
    en: 'The operation does not work on these types of value — adding text to a number, for example. The message names the operation and the types.',
    eg: 'ዕድሜ = 12\nጻፍ("ዕድሜ፦ " + ዕድሜ)',
    fixAm: 'ቁጥሩን መጀመሪያ በ`ወደ_ጽሁፍ` ወደ ጽሁፍ ይቀይሩ፤ ወይም ሁለቱን በ`፣` ለይተው ለ`ጻፍ` ይስጡ።',
    fixEn: 'Turn the number into text first with `ወደ_ጽሁፍ`, or give both to `ጻፍ`, separated by `፣`.',
    fixed: 'ዕድሜ = 12\nጻፍ("ዕድሜ፦ " + ወደ_ጽሁፍ(ዕድሜ))',
  },
  {
    code: 'AH3003',
    am: 'ፕሮግራሙ በ`/` ወይም በ`%` በዜሮ አካፍሏል። ይህ መልስ የለውም፤ ስለዚህ ፕሮግራሙ ይቆማል።',
    en: 'The program divided by zero, with `/` or `%`. That has no answer, so the program stops.',
    eg: 'ጠቅላላ = 10\nሰዎች = 0\nጻፍ(ጠቅላላ / ሰዎች)',
    fixAm: 'ከማካፈልዎ በፊት አካፋዩ ዜሮ አለመሆኑን ያረጋግጡ።',
    fixEn: 'Before dividing, check that the number you divide by is not zero.',
    fixed: 'ጠቅላላ = 10\nሰዎች = 0\nሰዎች != 0 ከሆነ፦\n    ጻፍ(ጠቅላላ / ሰዎች)\nአለበለዚያ፦\n    ጻፍ("ሰው የለም")',
  },
  {
    code: 'AH3004',
    am: 'ይህ ፓወር በተራ ቁጥር መልስ የለውም፤ ለምሳሌ አሉታዊ ቁጥር በክፍልፋይ ፓወር፣ እንደ `(-9) ^ 0.5`።',
    en: 'The power has no answer among ordinary numbers — a negative number to a fractional power, such as `(-9) ^ 0.5`.',
    eg: 'ጻፍ((-9) ^ 0.5)',
    fixAm: 'መሠረቱ አሉታዊ አለመሆኑን ያረጋግጡ፤ ወይም ሙሉ ቁጥር ፓወር ይጠቀሙ።',
    fixEn: 'Make sure the base is not negative, or use a whole-number power.',
    fixed: 'ጻፍ(9 ^ 0.5)',
  },
  {
    code: 'AH3005',
    am: 'ከ`ከሆነ` ወይም ከ`እስከሆነ ድረስ` በፊት ያለው ሁኔታ `እውነት` ወይም `ሐሰት` መሆን አለበት። ቁጥር ወይም ጽሁፍ ብቻውን ሁኔታ አይሆንም።',
    en: 'The condition before `ከሆነ` or `እስከሆነ ድረስ` must be `እውነት` or `ሐሰት`. A number or a text is not a condition by itself.',
    eg: 'ብዛት = 3\nብዛት ከሆነ፦\n    ጻፍ("አለ")',
    fixAm: 'ዋጋውን ከሌላ ነገር ጋር ያወዳድሩ፤ ለምሳሌ `ብዛት > 0`።',
    fixEn: 'Compare the value with something, such as `ብዛት > 0`.',
    fixed: 'ብዛት = 3\nብዛት > 0 ከሆነ፦\n    ጻፍ("አለ")',
  },
  {
    code: 'AH3006',
    am: 'ቁጥሩ አሃዱ ሊይዘው ከሚችለው በላይ ትልቅ ሆኗል፤ ወይም ጽሁፍ ወይም ስብስብ ከሚፈቀደው መጠን በላይ ረዝሟል።',
    en: 'A number grew too large for Ahadu to hold, or a text or a list grew past the size it may have.',
    eg: 'ጻፍ(10 ^ 400)',
    fixAm: 'ስሌቱን ያረጋግጡ፤ ፓወር ወይም የሚያባዛ ዑደት ካሰቡት በላይ በፍጥነት እያደገ ሊሆን ይችላል።',
    fixEn:
      'Check the calculation: a power, or a loop that multiplies, may be growing much faster than you meant.',
    fixed: 'ጻፍ(10 ^ 4)',
  },
  {
    code: 'AH3007',
    am: 'በስብስብ ወይም በጽሁፍ ውስጥ ያለ ቦታ ሙሉ ቁጥር መሆን አለበት፤ ለምሳሌ `0` ወይም `2`። `1.5` ቦታ አይሆንም።',
    en: 'A position in a list or a text must be a whole number, such as `0` or `2`. `1.5` is not a position.',
    eg: 'ዝ = ["ሀ"፣ "ለ"፣ "ሐ"]\nጻፍ(ዝ[3 / 2])',
    fixAm: 'ቦታውን መጀመሪያ ወደ ሙሉ ቁጥር ይቀይሩ፤ ለምሳሌ በ`ወለል_ዋጋ`።',
    fixEn: 'Turn the position into a whole number first, for example with `ወለል_ዋጋ`.',
    fixed: 'ዝ = ["ሀ"፣ "ለ"፣ "ሐ"]\nጻፍ(ዝ[ወለል_ዋጋ(3 / 2)])',
  },
  {
    code: 'AH3008',
    am: 'ቦታው ከስብስቡ ወይም ከጽሁፉ ውጪ ነው። ቦታዎች ከ0 ይጀምራሉ፤ ስለዚህ ሦስት ዕቃ ያለው ስብስብ ቦታዎቹ 0፣ 1 እና 2 ናቸው።',
    en: 'The position is outside the list or the text. Positions start at 0, so a list of three items has positions 0, 1 and 2.',
    eg: 'ቀለማት = ["ቀይ"፣ "ቢጫ"፣ "አረንጓዴ"]\nጻፍ(ቀለማት[3])',
    fixAm: 'ከ0 እስከ ርዝመቱ አንድ ያነሰ ያለ ቦታ ይጠቀሙ፤ የመጨረሻው ዕቃ ያለው `ርዝመት(ዝ) - 1` ላይ ነው።',
    fixEn: 'Use a position from 0 to one less than the length; the last item is at `ርዝመት(ዝ) - 1`.',
    fixed: 'ቀለማት = ["ቀይ"፣ "ቢጫ"፣ "አረንጓዴ"]\nጻፍ(ቀለማት[ርዝመት(ቀለማት) - 1])',
  },
  {
    code: 'AH3009',
    am: 'በአይነት የተገለጸ ተለዋጭ፣ ለምሳሌ `ቁጥር ዕድሜ`፣ የሌላ አይነት ዋጋ ተሰጥቶታል። ከተገለጸ በኋላ የዚያን አይነት ዋጋ ብቻ ይይዛል።',
    en: 'A variable declared with a type, such as `ቁጥር ዕድሜ`, was given a value of another type. Once declared, it holds only that type.',
    eg: 'ቁጥር ዕድሜ = 10\nዕድሜ = "አሥራ አንድ"',
    fixAm: 'የተገለጸውን አይነት ዋጋ ይስጡት፤ ለምሳሌ `ዕድሜ = 11`። ጽሁፍ ከሆነ በ`ወደ_ቁጥር` ይቀይሩት።',
    fixEn: 'Give it a value of the declared type, such as `ዕድሜ = 11`; convert text with `ወደ_ቁጥር`.',
    fixed: 'ቁጥር ዕድሜ = 10\nዕድሜ = 11\nጻፍ(ዕድሜ)',
  },
  {
    code: 'AH3010',
    am: 'ተግባሩ ከሚቀበለው ያነሰ ወይም የበለጠ ዋጋ ተሰጥቶታል። መልእክቱ ስንት እንደሚጠብቅ ይነግርዎታል።',
    en: 'A function was given more or fewer values than it takes. The message says how many it expects.',
    eg: 'ተግባር ደምር(ሀ፣ ለ)፦\n    ተመላሽ ሀ + ለ\nጻፍ(ደምር(1))',
    fixAm: 'ለእያንዳንዱ ግቤት አንድ ዋጋ፣ በቅደም ተከተል ይስጡ።',
    fixEn: 'Give one value for each parameter, in order.',
    fixed: 'ተግባር ደምር(ሀ፣ ለ)፦\n    ተመላሽ ሀ + ለ\nጻፍ(ደምር(1፣ 2))',
  },
  {
    code: 'AH3011',
    am: 'ክላሱ የሌለ የወላጅ ክላስ ይጠቅሳል፤ ወይም ወላጁ የተገለጸው በፕሮግራሙ ውስጥ ከሥሩ ነው።',
    en: 'A class names a parent class that does not exist, or that is only defined further down the program.',
    eg: 'ክላስ ተማሪ(ሰው)፦\n    ክፍል = 1\nክላስ ሰው፦\n    ስም = ""\nጻፍ(ተማሪ().ክፍል)',
    fixAm: 'የወላጁን ስም ያረጋግጡ፤ የወላጅ ክላሱንም ከሚጠቀመው ክላስ በላይ ይግለጹት።',
    fixEn: 'Check the parent’s name, and define the parent class above the class that uses it.',
    fixed: 'ክላስ ሰው፦\n    ስም = ""\nክላስ ተማሪ(ሰው)፦\n    ክፍል = 1\nጻፍ(ተማሪ().ክፍል)',
  },
  {
    code: 'AH3012',
    am: 'ፕሮግራሙ ክላሱ ላልገለጸው ባህሪ ዋጋ ይሰጣል። እያንዳንዱ ባህሪ በክላሱ ውስጥ ከመነሻ ዋጋው ጋር መገለጽ አለበት።',
    en: 'The program gives a value to an attribute its class does not declare. Every attribute must be declared in the class, with a starting value.',
    eg: 'ክላስ ሰው፦\n    ስም = ""\nሰ = ሰው()\nሰ.ዕድሜ = 20',
    fixAm: 'ባህሪውን ከመነሻ ዋጋ ጋር ወደ ክላሱ ይጨምሩ፤ ለምሳሌ `ዕድሜ = 0`።',
    fixEn: 'Add the attribute to the class with a starting value, such as `ዕድሜ = 0`.',
    fixed: 'ክላስ ሰው፦\n    ስም = ""\n    ዕድሜ = 0\nሰ = ሰው()\nሰ.ዕድሜ = 20\nጻፍ(ሰ.ዕድሜ)',
  },
  {
    code: 'AH3013',
    am: 'ፕሮግራሙ ተግባር ያልሆነን ነገር ይጠራል። ብዙ ጊዜ ይህ የሚሆነው ተለዋጭ የአሃዱን ተግባር ስም ሲወስድ ነው፤ ለምሳሌ `ርዝመት`። ከዚያ ስሙ ተግባር ሳይሆን ዋጋ ይይዛል።',
    en: 'The program calls something that is not a function. Often a variable has taken the name of one of Ahadu’s functions, such as `ርዝመት`, so the name now holds a value instead.',
    eg: 'ርዝመት = 5\nጻፍ(ርዝመት("ሰላም"))',
    fixAm: 'ተግባሩ ስሙን እንዲይዝ ለተለዋጭዎ ሌላ ስም ይስጡ።',
    fixEn: 'Give your variable a different name, so the function keeps its own.',
    fixed: 'መጠን = 5\nጻፍ(ርዝመት("ሰላም"))',
  },
  {
    code: 'AH3014',
    am: '`.` ከክላስ የተሠራን ነገር ባህሪ ወይም ዘዴ ያነባል። ቁጥር፣ ጽሁፍና ስብስብ ባህሪ የላቸውም።',
    en: '`.` reads an attribute or a method of an object made from a class. Numbers, texts and lists have none.',
    eg: 'ስም = "ሰላም"\nጻፍ(ስም.ርዝመት)',
    fixAm: 'በምትኩ ተግባሩን ይጠቀሙ፦ `ርዝመት(ስም)`።',
    fixEn: 'Use the function instead: `ርዝመት(ስም)`.',
    fixed: 'ስም = "ሰላም"\nጻፍ(ርዝመት(ስም))',
  },
  {
    code: 'AH3015',
    am: 'ጽሁፍን ፊደል በፊደል መቀየር አይቻልም፤ `ቃል[0] = "ከ"` አይፈቀድም። ስብስብ በዚህ መንገድ ይቀየራል፤ ጽሁፍ ግን አይቀየርም።',
    en: 'Text cannot be changed one letter at a time: `ቃል[0] = "ከ"` is not allowed. A list can be changed this way; a text cannot.',
    eg: 'ቃል = "ሰላም"\nቃል[0] = "ከ"\nጻፍ(ቃል)',
    fixAm: 'በምትኩ ክፍሎቹን በ`+` አገናኝተው አዲስ ጽሁፍ ይሥሩ።',
    fixEn: 'Build a new text instead, joining the pieces with `+`.',
    fixed: 'ቃል = "ሰላም"\nቃል = "ከ" + ቃል[1:]\nጻፍ(ቃል)',
  },
  {
    code: 'AH3017',
    am: 'ተግባራት ሳይመለሱ በጣም ብዙ ጊዜ ተጠርተዋል። ብዙ ጊዜ ይህ የሚሆነው ራሱን የሚጠራ ተግባር መቆሚያ ሳይኖረው ሲቀር ነው።',
    en: 'Functions were called too many times without returning — usually a function that calls itself with nothing to make it stop.',
    eg: 'ተግባር ቁጠር(ቁ)፦\n    ተመላሽ ቁጠር(ቁ + 1)\nጻፍ(ቁጠር(1))',
    fixAm: 'ተግባሩ ራሱን እንደገና ሳይጠራ የሚመለስበት ሁኔታ ይስጡት።',
    fixEn: 'Give the function a case in which it returns without calling itself again.',
    fixed: 'ተግባር ቁጠር(ቁ)፦\n    ቁ >= 5 ከሆነ፦\n        ተመላሽ ቁ\n    ተመላሽ ቁጠር(ቁ + 1)\nጻፍ(ቁጠር(1))',
  },
  {
    code: 'AH3018',
    am: 'ፕሮግራሙ በጣም ብዙ እርምጃ ስለሄደ ቆሟል። ብዙ ጊዜ ይህ ሁኔታው `ሐሰት` የማይሆን ዑደት ነው። ይህ ስተት የሚነሳው እንደዚህ ገጽና እንደ ሜዳው የእርምጃ ገደብ ባለበት ብቻ ነው።',
    en: 'The program ran for too many steps and was stopped — usually a loop whose condition never becomes `ሐሰት`. It is raised only where a step limit is set, as on this page and in the playground.',
    eg: 'ቁ = 0\nቁ < 3 እስከሆነ ድረስ፦\n    ቁ = ቁ - 1\nጻፍ(ቁ)',
    fixAm: 'እያንዳንዱ የዑደቱ ዙር ዑደቱን ወደ መጨረሻው እንዲያቀርበው ያረጋግጡ።',
    fixEn: 'Make sure each time round the loop brings it closer to its end.',
    fixed: 'ቁ = 0\nቁ < 3 እስከሆነ ድረስ፦\n    ቁ = ቁ + 1\nጻፍ(ቁ)',
  },
  {
    code: 'AH3019',
    am: '`ወደ_ቁጥር` ቁጥር ያልሆነ ጽሁፍ ተሰጥቶታል፤ ለምሳሌ `"አስር"` ወይም ባዶ መልስ።',
    en: '`ወደ_ቁጥር` was given text that is not a number, such as `"አስር"` or an empty answer.',
    eg: 'መልስ = "አስር"\nጻፍ(ወደ_ቁጥር(መልስ))',
    fixAm: 'ከመቀየርዎ በፊት ጽሁፉን በ`ቁጥር_ነው` ያረጋግጡ።',
    fixEn: 'Check the text with `ቁጥር_ነው` before converting it.',
    fixed: 'መልስ = "አስር"\nቁጥር_ነው(መልስ) ከሆነ፦\n    ጻፍ(ወደ_ቁጥር(መልስ))\nአለበለዚያ፦\n    ጻፍ("ቁጥር አይደለም")',
  },
  {
    code: 'AH3020',
    am: '`ዘፈቀደ_ቁጥር` ሁለት ሙሉ ቁጥሮች ያስፈልጉታል፤ የመጀመሪያው ከሁለተኛው መብለጥ የለበትም።',
    en: '`ዘፈቀደ_ቁጥር` needs two whole numbers, and the first may not be larger than the second.',
    eg: 'ጻፍ(ዘፈቀደ_ቁጥር(6፣ 1))',
    fixAm: 'ትንሹን ቁጥር መጀመሪያ ያስቀምጡ፦ `ዘፈቀደ_ቁጥር(1፣ 6)`።',
    fixEn: 'Put the smaller number first: `ዘፈቀደ_ቁጥር(1፣ 6)`.',
    fixed: 'ዳይ = ዘፈቀደ_ቁጥር(1፣ 6)\nጻፍ(ዳይ >= 1 እና ዳይ <= 6)',
  },
  {
    code: 'AH3021',
    am: 'የግዕዝ ቁጥሮች ዜሮ፣ አሉታዊ ቁጥርና ክፍልፋይ የላቸውም። ስለዚህ `ወደ_ግዕዝ` የሚቀበለው ከ1 ጀምሮ ያለ ሙሉ ቁጥር ብቻ ነው፤ ገደቡን መልእክቱ ይነግርዎታል።',
    en: 'Ge’ez numerals have no zero, no negatives and no fractions, so `ወደ_ግዕዝ` takes only a whole number from 1 up, to a limit the message gives.',
    eg: 'ጻፍ(ወደ_ግዕዝ(0))',
    fixAm: 'ከ1 የማያንስ ሙሉ ቁጥር ይስጡ፤ ዜሮን `0` ብለው ይጻፉ።',
    fixEn: 'Give it a whole number of 1 or more, and print zero as `0`.',
    fixed: 'ጻፍ(ወደ_ግዕዝ(10))',
  },
  {
    code: 'AH3022',
    am: 'የቀኑ ወይም የወሩ ቁጥር በቀን መቁጠሪያው ውስጥ የለም፤ ለምሳሌ ወር 14። የኢትዮጵያ ዓመት 13 ወር አለው።',
    en: 'A day or month number does not exist in the calendar, such as month 14: the Ethiopian year has 13 months.',
    eg: 'ጻፍ(ወር_መጠሪያ(14))',
    fixAm: 'ከ1 እስከ 13 ያለ ወር፣ በዚያ ወር ውስጥ ያለ ቀንም ይጠቀሙ።',
    fixEn: 'Use a month from 1 to 13, and a day that the month has.',
    fixed: 'ጻፍ(ወር_መጠሪያ(13))',
  },

  // -------------------------------------------------------------------------
  // Ahadu itself
  // -------------------------------------------------------------------------
  {
    code: 'AH9001',
    am: 'በአሃዱ ውስጥ ያልተጠበቀ ችግር ተፈጥሯል። ጥፋቱ የአሃዱ ነው እንጂ የፕሮግራምዎ አይደለም።',
    en: 'Something went wrong inside Ahadu itself. This is Ahadu’s fault, not your program’s.',
    // No example: no program can raise this one (see NO_EXAMPLE).
    eg: null,
    fixAm: 'እባክዎ ስተቱን ያመጣውን ፕሮግራም ይዘው በገጹ ግርጌ ባለው “ችግር አሳውቁ” ያሳውቁን።',
    fixEn:
      'Please tell us, with the program that caused it, through “Report a problem” at the foot of the page.',
  },
];
