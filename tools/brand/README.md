# The logo

**፩** — the Ge'ez numeral one — in the site's accent orange, on its dark
ground. *Ahadu* (አሃዱ) means one, a unit: the name and the mark say the same
thing, in the script the language is written in.

| File | Use |
| --- | --- |
| `logo.svg` | the logo: ፩ on a rounded dark tile |
| `logo-maskable.svg` | full bleed, for app launchers that crop to their own shape |
| `mark.svg` | ፩ alone in `currentColor`, beside the name in the site's header |
| `logo.png` | the logo as an image, 1024 × 1024 — for slides, documents, social media |
| `mark.png` | ፩ alone in the logo's orange on a transparent ground, 1024 × 1024 |

The SVGs are the source. Every PNG — the two images above, the favicon, the
app icons in `tools/site/public/icons/`, the VS Code extension's icons in
`editors/vscode/images/` — is rendered from them:

```sh
node tools/brand/icons.mjs
```

## Where the outline comes from

The ፩ is the glyph from **Noto Serif Ethiopic Bold**, converted to outlines by
`outline.py` (with fontTools). Noto Serif Ethiopic is © the Noto Project
Authors and licensed under the [SIL Open Font License
1.1](https://openfontlicense.org), which allows a glyph's outline to be used in
artwork like this. The SVGs are outlines, so they display the same everywhere
and need no font.

To redraw it — another weight, another glyph, another size in the tile — edit
`outline.py`, run it against the font, then render the icons again:

```sh
python3 tools/brand/outline.py path/to/NotoSerifEthiopic-Bold.ttf
node tools/brand/icons.mjs
```

The colours are `--bg` and `--accent` in `tools/shared/tokens.css`. The site's
header shows the mark in `--accent-text`, the accent tuned for contrast in
each theme.
