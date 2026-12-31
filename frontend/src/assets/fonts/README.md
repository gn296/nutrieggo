Mukta and Tiro Devanagari Marathi, both under the SIL Open Font License. The letters are unchanged.
Two tiny files hold only a few letters: `label-marathi` (the word मराठी in the menu) and `dm-sans-rupee` (the ₹ sign), so English pages need no full Marathi font.
Screen hinting (fine tuning for old low-resolution screens) was removed with fonttools, which makes each file about 40% smaller:

    pyftsubset <font from @fontsource>.woff2 --unicodes="U+0900-097F,U+200C,U+200D,U+20B9,U+25CC,U+1CD0,U+A8F2" --no-hinting --flavor=woff2

Baloo 2 (headings in both languages, SIL Open Font License) is unchanged from @fontsource-variable/baloo-2. Tiro is no longer used on the site.
