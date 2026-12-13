# Akash Samanta — portfolio redesign

This is the static HTML, CSS and TypeScript redesign. An animated eclipse introduces the homepage once per browser tab. Skip it with the button or Escape. Reduced motion and direct section links bypass the animation. There are no accounts, API keys, environment variables or database dependencies. The private preview’s ChatGPT access check belongs to its hosting service.

## Run locally

Open this directory in VS Code or your preferred editor. With Node.js 22.6 or newer and npm installed, run these commands from the directory containing package.json.

```sh
npm install
npm run dev
```

Open http://127.0.0.1:4173/ in a browser. Stop the server with Ctrl+C.

## Edit

- Edit `dist/index.html` for the headings, project descriptions, social links, contact details and certificate links.
- Edit `dist/style.css` for the layout, colours, animation and phone breakpoints.
- Edit `boot.ts` for the first-paint check and `app.ts` for the loader, project dialogs, navigation, copy email button and opt-in ambient audio. Use `npm run watch` in a second terminal to recompile changes. Refresh your browser to see edits.
- Replace images in `dist/img` and the résumé PDF in `dist`. Update paths in the HTML if the filenames change.
- Keep `dist` in version control. It contains the original HTML, CSS and assets. TypeScript regenerates `dist/app.js` and `dist/boot.js`.

## Publish

Run `npm run build` and serve the contents of `dist` at your static host. For a Vercel import, use the Other preset, build command `npm run build`, and output directory `dist`. Configure public access on the host if you want visitors to view the site without a hosting login.

MemoryVault and the linked evidence excerpts are hosted with the portfolio. LandGuard, GitHub, profile links, and issuer verification links open external sites.

Based on portfolio source revision a1bd8208414348e77f8e46402dbe3296414577c1. This version includes the new eclipse loading screen, local npm scripts and this guide.
