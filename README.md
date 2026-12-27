# Order Editing • Warehouse Arcade

This Vite project owns the game, its assets and a Vercel leaderboard function. Vercel Microfrontends routes /promotions/game and its descendants from the marketing website to this project. Use the same prefix in previews. Only the play screen loads Phaser. Music starts on a player action.

## Local checks

Use Node 22. Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. Tests mock DynamoDB. Vite alone runs the game without a leaderboard. A Vercel preview also runs the function.

## Deploying the game

Follow the [deployment runbook](docs/DEPLOYMENT.md). Create one dedicated production table and OIDC role manually. Preview scores are optional and require isolated resources. Keep the marketing link disabled until the production API works.

## Public scores

GET /promotions/game/api/leaderboard returns the top 20 nicknames and scores. The index is eventually consistent and results may be cached for five seconds. POST accepts a public nickname, integer score and browser-generated UUID. A conditional write keeps the highest score per browser identifier. Submissions are limited to ten per minute per address using a short-lived keyed digest. Only a higher score replaces the public nickname. Existing Firebase accounts and rankings are not imported.

This is a casual board. A browser identifier does not authenticate a person and a client-reported score does not prove gameplay. Do not award prizes based on these rankings. Clearing browser storage resets local history. If the API is unavailable, play and local records still work where browser storage is available.
