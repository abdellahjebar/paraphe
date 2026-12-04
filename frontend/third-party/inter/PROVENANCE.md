# Provenance: Inter, the interface font

|                 |                                                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------------- |
| Source          | https://github.com/rsms/inter, release `v4.1` (2024-11-16), file `Inter-4.1.zip`                            |
| Archive SHA-256 | `9883fdd4a49d4fb66bd8177ba6625ef9a64aa45899767dde3d36aa425756b11e`                                          |
| Read on         | 2026-12-04                                                                                                  |
| Licence         | SIL Open Font License 1.1, Copyright (c) 2016 The Inter Project Authors; text in `src/assets/fonts/OFL.txt` |
| Chosen by       | The owner of the project, after a review of the fonts of enterprise design systems (issue #41)              |

## What is served

`src/assets/fonts/inter-latin-400-700.woff2` (91 KB, SHA-256
`ea147cbb2957e7174e46cca4e9220b82bc260b0fcade9d2325ede69c1859679c`), made from `InterVariable.ttf` of the archive with
fontTools 4.60.1, in two steps. The font is modified only by keeping a part of it, which the licence allows; its name is
unchanged because nothing is redesigned.

1. The weight axis is limited to 400 to 700, the weights the components use; the optical size axis (`opsz`, 14 to 32)
   is kept, so large headings use Inter's display design:

   ```
   python -m fontTools.varLib.instancer InterVariable.ttf wght=400:700 -o inter-400-700.ttf
   ```

2. The characters are limited to Latin and Latin Extended (French, and names from other European languages), general
   punctuation, the euro sign and a few symbols; every OpenType feature is kept:

   ```
   python -m fontTools.subset inter-400-700.ttf --output-file=inter-latin-400-700.woff2 --flavor=woff2 \
     --layout-features='*' --name-IDs='*' --name-languages='*' \
     --unicodes="U+0000-00FF,U+0100-017F,U+0192,U+0218-021B,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0300-0308,U+2000-206F,U+20AC,U+2116,U+2122,U+2190-2193,U+2212,U+2215,U+2248,U+2260,U+2264,U+2265,U+25CF,U+2713,U+2715"
   ```

The italic is not served: the interface does not use it.

## Features used

| Feature                                      | Where                               | Why                                                                                                                 |
| -------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `cv05`, lowercase l with a tail              | Everywhere (`src/styles/index.css`) | Tells l from I and 1 in references such as "STR-PL-R1-012-C"; the same choice as Atlassian Sans, derived from Inter |
| `tnum`, fixed-width figures (`tabular-nums`) | Tables, dates, delays, counts       | Figures line up in columns                                                                                          |
| `zero`, slashed zero (`slashed-zero`)        | References and codes                | Tells 0 from O                                                                                                      |

## Fallback while the font loads

`Inter Fallback` is Arial with Inter's metrics, measured with fontTools on a French sample text: average width 0.4712 em
against 0.4444 em for Arial (`size-adjust: 106%`), ascent 0.969 and descent 0.241 em (`ascent-override: 91.4%`,
`descent-override: 22.8%`, divided by the size adjustment).
