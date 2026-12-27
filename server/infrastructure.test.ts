import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(new URL('../docs/DEPLOYMENT.md', import.meta.url), 'utf8');
const [trust, permissions] = [...guide.matchAll(/```json\n([\s\S]*?)\n```/g)].map(match => JSON.parse(match[1]));

test('the documented role trusts only the production game identity', () => {
  assert.deepEqual(trust.Statement, [{
    Effect: 'Allow',
    Principal: { Federated: 'arn:aws:iam::ACCOUNT_ID:oidc-provider/oidc.vercel.com/via-glamour' },
    Action: 'sts:AssumeRoleWithWebIdentity',
    Condition: { StringEquals: {
      'oidc.vercel.com/via-glamour:aud': 'https://vercel.com/via-glamour',
      'oidc.vercel.com/via-glamour:sub': 'owner:via-glamour:project:oe-game:environment:production',
    } },
  }]);
});

test('the documented permissions update only game records and query only the ranking index', () => {
  const table = 'arn:aws:dynamodb:us-east-1:ACCOUNT_ID:table/oe-game-scores-production';
  assert.deepEqual(permissions.Statement, [
    { Effect: 'Allow', Action: 'dynamodb:UpdateItem', Resource: table },
    { Effect: 'Allow', Action: 'dynamodb:Query', Resource: table + '/index/byScore' },
  ]);
});
