# Contributing

Thank you. The README's [Working on Ahadu](README.md#working-on-ahadu) section
has the commands and the layout; the short version:

- `spec/LANGUAGE.md` is normative. A change in behaviour changes the spec in
  the same pull request, with a conformance case under
  `tests/conformance/cases/`.
- Run `npm run check` before you push; CI runs the same, plus the site build.
- Amharic text in lessons, messages and the site is reviewed by a native
  speaker before it ships.

Problems with a lesson or the site can also be reported from the footer of
any page on [ahaducode.com](https://ahaducode.com).
