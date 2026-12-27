## Manual setup for the warehouse game

The public URL is `https://orderediting.com/promotions/game`. Vercel routes the game, its assets and its API by path. No game DNS record is needed. The game can run while the leaderboard is unavailable.

### 1. Create one production table

1. Open [DynamoDB tables in N. Virginia](https://us-east-1.console.aws.amazon.com/dynamodbv2/home?region=us-east-1#tables) in the AWS account that owns the Vercel identity provider. Choose **Create table**.
2. Name it `oe-game-scores-production`. Set **Partition key** to `pk` (String) and **Sort key** to `sk` (String). Both names are lowercase. Choose on-demand capacity, retain default encryption and create the table. Do not reuse a merchant table.
3. Wait for **Active**. On the table's **Indexes** tab choose **Create index**. The index uses different keys from the table. Use these exact values.

| Global secondary index field | Value |
| --- | --- |
| Partition key | `board` (String) |
| Sort key | `score` (Number) |
| Index name | `byScore` |
| Attribute projections | Include, with `nickname` as the only additional attribute |

4. Create the index. Under **Additional settings → Time to Live**, turn on TTL for `expiresAt` (case sensitive). Only the short-lived rate counters receive this field. The game creates its own player records. Do not seed data.
5. Check that both table and index are **Active**. Keep the table ARN handy for step 3.

### 2. Check the existing provider and create the game role

Open [IAM → Identity providers](https://console.aws.amazon.com/iam/home#/identity_providers). Select the existing provider for `https://oidc.vercel.com/via-glamour`. Confirm its audiences include `https://vercel.com/via-glamour`. If either is missing, pause and check the shared provider with the AWS owner. Do not replace it or remove other audiences.

Open **IAM → Roles → Create role → Custom trust policy**. In both JSON blocks replace `ACCOUNT_ID` with your 12-digit AWS account ID locally. Keep the real ID out of this public PR. This [Vercel OIDC trust policy](https://vercel.com/docs/oidc/aws) accepts only the production deployment identity of oe-game.

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": {
      "Federated": "arn:aws:iam::ACCOUNT_ID:oidc-provider/oidc.vercel.com/via-glamour"
    },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "oidc.vercel.com/via-glamour:aud": "https://vercel.com/via-glamour",
        "oidc.vercel.com/via-glamour:sub": "owner:via-glamour:project:oe-game:environment:production"
      }
    }
  }]
}
```

Choose **Next**. Skip managed permissions. Name the role `oe-game-leaderboard-production`, then create it. No IAM user or long-lived AWS keys are required.

### 3. Add only the two permissions the API uses

Open the new role → **Permissions → Add permissions → Create inline policy → JSON**. Paste the following after replacing both occurrences of `ACCOUNT_ID`. Verify the first resource matches the ARN from step 1 and the second appends `/index/byScore`. Save as `OEGameLeaderboard`.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "dynamodb:UpdateItem",
      "Resource": "arn:aws:dynamodb:us-east-1:ACCOUNT_ID:table/oe-game-scores-production"
    },
    {
      "Effect": "Allow",
      "Action": "dynamodb:Query",
      "Resource": "arn:aws:dynamodb:us-east-1:ACCOUNT_ID:table/oe-game-scores-production/index/byScore"
    }
  ]
}
```

Check that no other policies are attached. In the [IAM policy simulator](https://policysim.aws.amazon.com/) verify UpdateItem on the table and Query on the index are allowed. Scan, DeleteItem, ListTables and access to unrelated tables should be denied. Do not test with writes to another table. Copy the new role ARN from its **Summary**.

### 4. Connect the game project only

In [oe-game → Settings → Environment Variables](https://vercel.com/via-glamour/oe-game/settings/environment-variables), choose **Production only**. Keep team OIDC enabled. Do not add these variables to marketing or use a VITE_ prefix.

| Variable | Action |
| --- | --- |
| `GAME_TABLE` | Add `oe-game-scores-production` |
| `GAME_AWS_ROLE_ARN` | Add the full role ARN copied in step 3 |
| `GAME_AWS_REGION` | Verify the existing value is `us-east-1` |
| `GAME_RATE_SECRET` | Keep the existing sensitive rate-limit secret. It grants no AWS access. |

Redeploy the reviewed game revision to Production after saving. Check GET `/promotions/game/api/leaderboard` on the protected deployment. Expect HTTP 200 and a scores array, initially empty on a new table. A 503 means the board is unavailable. Check environment scope, deployment age, OIDC claims, permissions and index status.

**Optional preview testing.** Leave Preview without a leaderboard by default. For isolated submission tests repeat steps 1–4 with `oe-game-scores-preview`, role `oe-game-leaderboard-preview`, subject ending in `environment:preview` and both policy ARNs pointing to the preview table. Set the two new variables only in Preview. Never widen the production role. Use a trusted preview to submit a nickname and score, refresh after five seconds and verify a lower score cannot replace the best.

### 5. Connect the projects in Vercel

1. In the via-glamour team, create a [Microfrontends group](https://vercel.com/docs/microfrontends/quickstart) with `ordereditingca-marketing` as default and `oe-game` as the child. Do this before deploying the marketing configuration. The marketing project owns `apps/marketing/microfrontends.json`. No external rewrite is required.
2. Grant the Vercel GitHub installation access to OrderEditing/OE-Game for automated builds, then connect it under **Settings → Git** when main contains the reviewed game. Until then deploy from the reviewed checkout via CLI. Keep generated URLs protected. Use the repository root, Node 22, Vite, `npm ci`, `npm run build`, output `dist` and functions in `iad1`.
3. Redeploy the game after grouping, verify the production API again and make the reviewed version the child's active production deployment. Use a marketing preview to check `/game`, `/game/tutorial`, `/promotions/game`, its play, tutorial, intro.html and leaderboard pages, assets and API. Check direct refreshes, keyboard, touch, restart and radio. A preview can fall back to the production child. Verify the selected deployment before any test submission.
4. Publish the marketing routing and footer only after those checks pass. Roll back by restoring the previous marketing deployment first. Preserve the score table and role.
