# Digi-Closet

Paskamer: een kast-app met looks, advies en paklijsten. Statische site zonder build-stap.

Uitleg over opbouw en datamodel: [docs/ARCHITECTUUR.md](docs/ARCHITECTUUR.md).

De app staat in `public/`. Cloudflare Workers zet elke push naar `main` online via `wrangler.jsonc` (deploy command: `npx wrangler deploy`).
