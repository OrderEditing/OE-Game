# Deploy the warehouse game

Use the existing [oe-game project](https://vercel.com/via-glamour/oe-game) in the via-glamour team. This repository is public. Never commit environment files, tokens, deployment bypass secrets or AWS account details.

## 1. Check Vercel

- Use Vite at the repository root, Node 22, `npm ci`, `npm run build`, output `dist` and functions in `iad1`.
- Enable [team OIDC](https://vercel.com/docs/oidc/aws). Keep deployment protection on for generated URLs. Do not share environment variables from marketing or the Shopify app.
- For automatic builds, grant the Vercel GitHub installation access to OrderEditing/OE-Game only as needed, then connect this repository in Project Settings → Git. Use main for production. Check that main contains the new game before enabling production builds. Until connected, use the CLI from a clean checkout with `vercel link --scope via-glamour --project oe-game`.
- Keep untrusted fork previews subject to approval. All preview deployments share the preview OIDC subject. Never put real merchant data in either environment.

## 2. Provision two isolated stacks

The AWS infrastructure owner should check the existing IAM OIDC provider for `https://oidc.vercel.com/via-glamour`. Its audience list must include `https://vercel.com/via-glamour`. Reuse the provider. Do not reuse another project's role.

Validate [leaderboard.json](../infrastructure/leaderboard.json) with `cfn-lint infrastructure/leaderboard.json`. In CloudFormation, region `us-east-1`, upload this template twice, one stack at a time. Review the change set and acknowledge CAPABILITY_IAM. Each new stack must add exactly one DynamoDB table and one IAM role. Do not import an existing table. Never change Environment on an existing stack, as that would hand its data to another environment.

| Stack | Environment parameter | Vercel scope |
| --- | --- | --- |
| oe-game-preview | preview | Preview |
| oe-game-production | production | Production |

Wait for CREATE_COMPLETE and an ACTIVE byScore index. The table uses on-demand capacity. Rate counters expire via expiresAt. Player records persist. CloudFormation retains the table on deletion or replacement. Keep the stack and table mapping for recovery.

Trust requires the team issuer, exact audience and exact subject `owner:via-glamour:project:oe-game:environment:production` or the corresponding preview subject in the preview stack. Renaming the team or project requires a planned trust update. The function obtains temporary credentials through the Vercel AWS provider. Never add static AWS keys, a personal access token or a shared DynamoDB policy.

## 3. Bind each stack to its matching environment

In Vercel Project Settings → Environment Variables, use only the corresponding stack outputs. No variable below should start with VITE_ or be exposed in client code.

| Server variable | Source |
| --- | --- |
| GAME_TABLE | TableName |
| GAME_AWS_ROLE_ARN | RoleArn |
| GAME_AWS_REGION | Region, expected us-east-1 |
| GAME_RATE_SECRET | Independent sensitive random value per environment, at least 32 random bytes encoded as hex |

The region and rate secrets were configured during project creation. Preserve them on redeploy. The secret hashes rate buckets and grants no AWS access. Redeploy after setting the table and role. Local Vite needs no AWS access.

In the IAM policy simulator check each role against both stack outputs. Allow UpdateItem only on its TableArn and Query only on its TableArn/index/byScore. Expect implicit denial for the other stack, unrelated tables, table scans, DeleteItem and ListTables. Confirm no additional attached policies. Check trust separately against the exact subject and audience above. Never test denial by writing to another table.

## 4. Verify and release

1. Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. On a brand new project Vercel requires a production-target build first. Keep it protected and unassigned with `vercel deploy --prod --skip-domain --scope via-glamour`. Do not attach a custom domain yet.
2. Deploy a trusted preview with `vercel deploy --environment preview --scope via-glamour`. On that deployment check GET /promotions/game/api/leaderboard returns 200 and a scores array. A 503 is downtime, not an empty board. Check environment scope, deployment age, provider audience, subject, role policy and index status without logging tokens.
3. In preview only, finish a round, post a nickname, refresh after five seconds and verify the best score survives a lower submission. Check that the proxy supplies the client address for throttling. Confirm the response contains no player IDs. No production test submissions.
4. Check direct loads and refreshes of /promotions/game and its /play, /tutorial, /intro.html and /leaderboard paths. Test keyboard, touch, restart, radio unlocks and delayed audio loading. Confirm nested assets resolve with their real content types.
5. Deploy the reviewed production revision with domain assignment disabled. Verify its protected URL and read-only leaderboard GET. Assign the verified production deployment and attach game.orderediting.com to this project, following Vercel DNS instructions. Verify TLS and the same GET through the domain.
6. Check the marketing preview for /game, /game/tutorial and nested assets. A marketing preview pointing at game.orderediting.com uses production scores. Publish the marketing link only after these checks pass. Game changes then build independently.

For a bad game release, restore the previous working deployment with the same stack. To remove the integration, revert marketing routing and the footer link first. Leave the origin available until rollback completes. Never delete or repurpose the table as a rollback step.
