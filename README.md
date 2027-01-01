# Ley del Caos

Source of [leydelcaos.com](https://leydelcaos.com), the official website of Ley del Caos, built with Jekyll and GitHub Pages.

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
- Content keeps one record for every language: `about` in English plus `about_es` and `about_pt` (the same for `note`, `caption`, `role`, `story`…), in `_data/` and in the front matter of the music files. A missing translation shows the English text.
- Videos are listed once, in `_data/videos.yml`; the releases point to them by their YouTube ID.
- Music is in `_pages/_music/`, by type and release: `LP/Un_Nuevo_Origen/`, `EP/Beffect/`, `Singles/Origen/`… Each release folder holds its file and a folder for each of its songs with a page of their own.
- The `lang/<code>/` folders (in `_pages/` and in every music folder) only hold stubs that build each page in that language.

`_config.yml` explains how to add another language.

## Page backgrounds and share banners

- Each section page has the band's art or photos behind its header (`_includes/page-hero.html`). Music takes the newest release's cover and Gallery its own photos, by themselves; Shows, Merch, Contact, Legal and Band use the images in `assets/img/bg/`, already blurred.
- The top bar and the panels it opens (side menu, settings and search) are glass: the page shows through them, blurred. Their tint is in the `--glass…` tokens of `style.css`, and the side menu has the giant of Un Nuevo Origen at the bottom (`assets/img/bg/menu.webp`).
- `image:` in a page's front matter is its share banner, 1200×630, in `assets/img/og/`: `<page>-<lang>.jpg` for the section pages, one per language, and `<release>.jpg` for the music. The Shows ones carry the next show, so they are remade after each one.

## Chaos Mode

Hidden for now, as it isn't stable on every device: set `chaos_mode: true` in `_config.yml` to bring it back.

A switch in Settings draws a volcanic valley behind the page with WebGL (`assets/js/world.js`, no libraries). It starts on for desktops and off for phones, never runs in the light theme, waits for the home intro, shows a still frame to visitors who asked for reduced motion, and stops while the tab is hidden. The scene is based on Rafael Oteiza's ([RafaOteiza](https://github.com/RafaOteiza)) "Inferno World" page, used with his permission.

## Install as an app

The site can be installed as an app (`manifest.webmanifest`). `sw.js` doesn't cache the site, so pages always load fresh; it only keeps an offline page in each language (`_layouts/offline.html`) to show when a page can't be reached, which is what lets browsers offer installing. The Install app button in Settings shows only where the browser can install, and on iPhone and iPad it explains the Share menu. Kombat of Chaos has its own worker under `/kombat-of-chaos/`.

## License

Distributed under the [Apache License 2.0](LICENSE).

Copyright (C) 2006 - 2027 Ley del Caos\
Copyright (C) 2017 - 2027 Deivid Ignacio Parra (Deivid21)

Band name, logo, photos and music are property of Ley del Caos and are not covered by this license.
