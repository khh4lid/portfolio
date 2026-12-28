# BINA watch in 3D

Source of `assets/bina-watch.js`, the 3D watch in the BINA section. `parts.js` builds the parts, `watch.js` opens, turns and explains them. The text for each part is in `index.html` (`.wx-text`).

To rebuild after a change, run this in a copy of the repo (it adds a `node_modules` folder, which does not belong in the site):

```
npm install --no-save three@0.188 esbuild
npx esbuild src/bina-watch/watch.js --bundle --minify --format=esm --target=es2021 --legal-comments=none --outfile=assets/bina-watch.js
```
