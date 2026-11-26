# Ankit Pardeshi — Minecraft Overworld Portfolio

This is the redesigned Minecraft-themed portfolio frontend.

## Run locally
Because the site loads Three.js and GSAP from CDNs, use an internet connection and serve this folder over HTTP rather than opening `index.html` directly.

For example, from this folder:

```bash
python -m http.server 8000
```

Then open http://localhost:8000 in your browser.

## Main files
- `index.html` — page structure and content
- `style.css` — responsive visual system and UI styling
- `script.js` — navigation, animations, interactions and contact form
- `minecraft-earth.js` — Three.js Minecraft Earth experience

The contact form opens the visitor's configured email client addressed to the portfolio email already configured in the project. It does not send messages through a server.
