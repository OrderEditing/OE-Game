# Order Editing • Warehouse Arcade

This Vite project owns the game, its assets and a Vercel leaderboard function. Marketing forwards the full /promotions/game prefix to game.orderediting.com. Use the same prefix in previews. Only the play screen loads Phaser. Music starts on a player action.

## Local checks

Use Node 22. Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. Tests mock DynamoDB. Vite alone runs the game without a leaderboard. A Vercel preview also runs the function.

## Before connecting marketing

1. Import this repository as a separate Vite project on Vercel. Use the repository root, main branch, npm run build and dist. Keep deployment credentials server-side.
2. Provision [the dedicated on-demand table](infrastructure/leaderboard.json) through the AWS infrastructure owner. Use separate preview and production stacks. Retain the table on stack deletion. Allow the project-specific Vercel OIDC role only dynamodb:UpdateItem on TableArn and dynamodb:Query on TableArn/index/byScore. Restrict role trust to this project and environment.
3. Set GAME_TABLE to TableName, GAME_AWS_REGION to the stack region, GAME_AWS_ROLE_ARN to that role and GAME_RATE_SECRET to a separate random secret of at least 32 characters per environment. No VITE_ prefix. No Shopify credentials.
4. Check /promotions/game, /promotions/game/intro.html, /promotions/game/tutorial, /promotions/game/play and /promotions/game/leaderboard on direct load and refresh. Check keyboard and touch movement, grab, restart, song unlocks and the leaderboard after game over. Verify no audio request before playback on the play screen.
5. Connect game.orderediting.com to the game project. Before the marketing change lands, check /game and /game/tutorial on the marketing preview. Confirm nested assets return their real content types and the same-origin API receives Vercel's client IP header. Submit a test score against isolated preview data only. The production origin uses production data, including through a marketing preview that points there.
6. To roll back the integration, revert the marketing footer and routing change first. Keep the game origin available until the marketing rollback is live.

## Public scores

GET /promotions/game/api/leaderboard returns the top 20 nicknames and scores. The index is eventually consistent and results may be cached for five seconds. POST accepts a public nickname, integer score and browser-generated UUID. A conditional write keeps the highest score per browser identifier. Submissions are limited to ten per minute per address using a short-lived keyed digest. Only a higher score replaces the public nickname. Existing Firebase accounts and rankings are not imported.

This is a casual board. A browser identifier does not authenticate a person and a client-reported score does not prove gameplay. Do not award prizes based on these rankings. Clearing browser storage resets local history. If the API is unavailable, play and local records still work where browser storage is available.
