import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const template = JSON.parse(readFileSync(new URL('../infrastructure/leaderboard.json', import.meta.url), 'utf8'));
const role = template.Resources.GameRole.Properties;

test('only the game project in the selected environment can assume this role', () => {
  assert.deepEqual(template.Parameters.Environment.AllowedValues, ['preview', 'production']);
  assert.deepEqual(role.AssumeRolePolicyDocument.Statement, [{
    Effect: 'Allow',
    Principal: { Federated: { 'Fn::Sub': 'arn:${AWS::Partition}:iam::${AWS::AccountId}:oidc-provider/oidc.vercel.com/via-glamour' } },
    Action: 'sts:AssumeRoleWithWebIdentity',
    Condition: { StringEquals: {
      'oidc.vercel.com/via-glamour:aud': 'https://vercel.com/via-glamour',
      'oidc.vercel.com/via-glamour:sub': { 'Fn::Sub': 'owner:via-glamour:project:oe-game:environment:${Environment}' },
    } },
  }]);
});

test('the only grants update the stack table and query its byScore index', () => {
  assert.equal(template.Resources.Scores.Type, 'AWS::DynamoDB::Table');
  assert.equal(template.Resources.Scores.Properties.GlobalSecondaryIndexes[0].IndexName, 'byScore');
  assert.equal(role.ManagedPolicyArns, undefined);
  assert.equal(role.Policies.length, 1);
  assert.deepEqual(role.Policies[0].PolicyDocument.Statement, [
    { Effect: 'Allow', Action: 'dynamodb:UpdateItem', Resource: { 'Fn::GetAtt': ['Scores', 'Arn'] } },
    { Effect: 'Allow', Action: 'dynamodb:Query', Resource: { 'Fn::Sub': '${Scores.Arn}/index/byScore' } },
  ]);
});
