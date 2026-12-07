# RIFF — Three Divisions Landing

Static landing page for RIFF: stairs, veneer products, furniture facades.

## Stack
- HTML / CSS / vanilla JS — no build step
- Fonts: Manrope, DM Sans, Playfair Display (Google Fonts)
- Photos: Unsplash placeholders — replace with real RIFF project photos

## Project structure
```
assets/icons/   logo, favicon
assets/img/     hero / directions / details / gallery photos
css/style.css   all styles (sectioned)
js/script.js    interactions (reveal, parallax, lightbox, form)
index.html      single page
```

## Run
Open `index.html` via the IDE built-in server, or:
```
npx serve .
```

## Photos: drop-in replacement
Put your file into `assets/img/<folder>/` and name it exactly as listed in
`assets/img/README.md`. The site picks it up automatically on next load —
no HTML edits. Until then the Unsplash demo photo stays.

- Any image format works; rename it to `.jpg`.
- Gallery items use the same file for thumbnail and lightbox.
- Add `?debug` to the URL for a live slot inspector (local / demo status,
  «Проверить снова» re-scans without a page reload).
- Missing local files produce harmless 404s in the Network tab while in demo
  mode — this is how the auto-detection probes for your photos.

If an image fails to load, the CSS-art fallback stays visible.

## Notes
- The contact form opens a pre-filled `mailto:` draft (no backend).
- All animations respect `prefers-reduced-motion`; the page works without JS.

# RIFF — photo slots

Drop a file with the EXACT name below and it replaces the demo photo automatically.
No code edits needed. Any format works — just rename it to `.jpg`
(browsers detect the real format from the file content).

| Folder | File name | Where it shows | Recommended size |
|---|---|---|---|
| hero/ | hero-stairs.jpg | Hero, large photo | 900×1200 (3:4) |
| hero/ | hero-veneer.jpg | Hero, small photo | 800×600 (4:3) |
| directions/ | stairs.jpg | Card «Лестницы» | 1000×750 |
| directions/ | veneer.jpg | Card «Изделия из шпона» | 1000×750 |
| directions/ | facades.jpg | Card «Мебельные фасады» | 1000×750 |
| details/ | stairs-main.jpg | Section 01, large | 1000×1250 (4:5) |
| details/ | stairs-small.jpg | Section 01, small | 800×600 (4:3) |
| details/ | veneer-main.jpg | Section 02, large | 1000×1250 (4:5) |
| details/ | veneer-small.jpg | Section 02, small | 800×600 (4:3) |
| details/ | facades-main.jpg | Section 03, large | 1000×1250 (4:5) |
| details/ | facades-small.jpg | Section 03, small | 800×600 (4:3) |
| gallery/ | work-01.jpg … work-06.jpg | Gallery + lightbox | 1400×1000 |

Tips
- Keep files under ~1600px wide and ~300 KB for fast loading.
- Photos are cropped with `object-fit: cover`, so keep the subject centered.
- Open the site with `?debug` to see which slots are local vs demo,
  and use «Проверить снова» after dropping new files (no reload needed).
- While a file is missing, the Unsplash demo photo stays in place.
