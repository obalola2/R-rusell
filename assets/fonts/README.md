# Fonts

Self-hosted, so neither the pages nor the build ever reach Google Fonts.

- `archivo-latin-{700,800,900}-normal.woff2`: Archivo, the display face
  (headlines, headings, the wordmark, the buttons). Copyright 2020 The Archivo
  Project Authors (https://github.com/Omnibus-Type/Archivo).
- `inter-latin-{400,500,600,700}-normal.woff2`: Inter, the body face.
  Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter).
- `archivo-latin-800-normal.woff`, `inter-latin-500-normal.woff`: the same
  faces as WOFF for `app/opengraph-image.tsx` (`next/og` cannot read WOFF2).

The pages load the WOFF2 files through `next/font/local` in `lib/fonts.ts`.
Files taken from the `@fontsource/archivo` and `@fontsource/inter` npm
packages. All are licensed under the SIL Open Font License, Version 1.1:
https://openfontlicense.org/open-font-license-official-text/
