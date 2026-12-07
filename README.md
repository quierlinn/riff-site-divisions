# RIFF — Three Divisions Landing

Static landing page for RIFF: stairs, veneer products, furniture facades.
Deployed on GitHub Pages. Contact form delivers leads by email (no backend).

## Stack
- HTML / CSS / vanilla JS — no build step
- Fonts: Manrope, DM Sans, Playfair Display (Google Fonts)
- Form delivery: FormSubmit AJAX (default), switchable to Formspree / Web3Forms
- Photos: drop-in local slots with Unsplash demo fallback

## Project structure
```
assets/icons/   logo, favicon
assets/img/     hero / directions / details / gallery photo slots
css/style.css   all styles (sectioned)
js/script.js    interactions, photo slots, contact form
index.html      single page
.nojekyll       disables Jekyll on GitHub Pages
```

## Contact form
Default provider is FormSubmit — no account or API key required.
1. Deploy the site and submit the form once.
2. Open the activation email sent to peetzzz.tim@gmail.com and confirm.
3. Every later submission arrives as a formatted email (name, email, phone,
   direction, message); the visitor also gets an auto-reply.

To switch provider, edit `FORM_CONFIG` at the top of `js/script.js`:
- `formspree`: create a form at formspree.io, paste its ID into `formspreeId`.
- `web3forms`: get an access key at web3forms.com, paste into `web3formsKey`.

Spam protection: hidden honeypot field; consent checkbox is required.
On network/provider failure the form shows an inline error with a pre-filled
`mailto:` fallback so a lead is never lost.

## Photos: drop-in replacement
Put your file into `assets/img/<folder>/` with the exact name listed in
`assets/img/README.md`; it replaces the demo photo on next load.
Add `?debug` to the URL for a live slot + form-status inspector.

## Run locally
Open `index.html` via the IDE built-in server, or `npx serve .`

## Deploy (GitHub Pages)
Repo must be public. Settings → Pages → Deploy from a branch → main / (root).
Live at https://quierlinn.github.io/riff-site-divisions/
