# Ley del Caos

Source of [leydelcaos.github.io](https://leydelcaos.github.io), the official website of Ley del Caos, built with Jekyll and GitHub Pages.

## Local preview

```sh
bundle install
bundle exec jekyll serve
```

## Languages

The site is in English, Spanish and Portuguese (Brazil), each at its own address: English at `/`, Spanish under `/es/` and Portuguese under `/pt/`. The first time someone opens an English page, `assets/js/boot.js` takes them to their browser's language when the site has it; the language picked in Settings is remembered and always wins.

- `_data/languages.yml`: each language's name, address prefix and locale.
- `_data/i18n/<lang>.yml`: interface text, page titles and descriptions.
- `_includes/i18n/<lang>/`: longer page text (the band's story, Legal).
- Content keeps one record for every language: `about` in English plus `about_es` and `about_pt` (the same for `note`, `caption`, `role`, `story`…), in `_data/` and in the front matter of `_releases/` and `_songs/`. A missing translation shows the English text.
- `_pages/es/`, `_pages/pt/`, `_releases/es/`, `_releases/pt/`, `_songs/es/` and `_songs/pt/` only hold stubs that build each page in that language.

`_config.yml` explains how to add another language.

## License

Distributed under the [Apache License 2.0](LICENSE).

Copyright (C) 2006 - 2026 Ley del Caos · Website by [Deivid Ignacio Parra (Deivid21)](https://deivid21.github.io)

Band name, logo, photos and music are property of Ley del Caos and are not covered by this license.
