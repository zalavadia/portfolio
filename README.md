# Jay Zalavadia — Portfolio

Static portfolio site in plain HTML, CSS and JavaScript. No build step, no dependencies.

## Features

- "Aurora" design: deep dark background with violet/cyan glow, frosted-glass cards with gradient edges, gradient headline text, Geist and Geist Mono type
- Intro loader shown once per browser session, tied to real page load, with a 5-second failsafe
- Hero entrance animation, typewriter word rotator, count-up stats, tech marquee
- Scroll progress bar, nav that hides on scroll down, active-section highlighting
- Mobile menu with Esc-to-close and focus handling
- Project cards with live-site screenshots, cursor spotlight and hover motion
- Copy-email button with toast, live Mumbai clock in the footer
- Respects `prefers-reduced-motion`; skip link and visible focus styles
- Custom 404, Open Graph share image, cache and security headers (`vercel.json`)

## Structure

```
index.html            Page content
404.html              Not-found page
assets/css/styles.css Design tokens, layout, motion, Aurora finish
assets/js/main.js     Loader, theme, nav, animations, interactions
assets/img/           Screenshots (WebP), favicon, og.png
Jay-Zalavadia-Resume.pdf
vercel.json
```

## Run locally

```
npx serve .
```

## Deploy

Vercel project with the **Other** preset and no build command. Every push to `main` deploys.

## Update

- Content: `index.html`
- Colours and fonts: the `:root` block at the top of `styles.css`; Aurora-specific styling is in the "Aurora finish" section
- Resume: replace `Jay-Zalavadia-Resume.pdf`
- Project screenshots: 1200×633 WebP in `assets/img/` (plus a 600px `-sm` version)
