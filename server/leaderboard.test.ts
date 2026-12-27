import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ConditionalCheckFailedException, DynamoDBClient, QueryCommand, UpdateItemCommand,
} from '@aws-sdk/client-dynamodb';
import leaderboard from '../api/leaderboard.js';

Object.assign(process.env, {
  GAME_TABLE: 'game-test',
  GAME_AWS_REGION: 'us-east-1',
  GAME_AWS_ROLE_ARN: 'test-role',
  GAME_RATE_SECRET: 'test-only'.repeat(4),
});

const url = 'https://example.org/api/leaderboard';
const valid = { nickname: 'Rocket', playerId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', score: 55 };
function submit(body: unknown, contentType = 'application/json') {
  return leaderboard.fetch(new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': contentType, 'x-vercel-forwarded-for': '192.0.2.1' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }));
}

test('GET uses a descending index query and returns only public fields', async t => {
  const send = t.mock.method(DynamoDBClient.prototype, 'send', async () => ({
    Items: [{ pk: { S: 'hidden' }, sk: { S: 'BEST' }, nickname: { S: 'Rocket' }, score: { N: '55' } }],
  }));
  const response = await leaderboard.fetch(new Request(url));
  const [query] = send.mock.calls[0].arguments;
  assert.ok(query instanceof QueryCommand);
  assert.equal(query.input.IndexName, 'byScore');
  assert.equal(query.input.ScanIndexForward, false);
  assert.equal(query.input.Limit, 20);
  assert.deepEqual(await response.json(), { scores: [{ nickname: 'Rocket', score: 55 }] });
});

test('malformed, profane and oversized submissions never access storage', async t => {
  const send = t.mock.method(DynamoDBClient.prototype, 'send', async () => ({}));
  for (const body of [
    '{', {}, null, { ...valid, playerId: 'bad-id' },
    ...['x', '---', 'X'.repeat(21), 'F_U_C_K', 'Sh1t', 'test damn', '<svg>'].map(nickname => ({ ...valid, nickname })),
    ...[-5, 0.5, 10_000_000, '5', null].map(score => ({ ...valid, score })),
  ]) assert.equal((await submit(body)).status, 400);
  assert.equal((await submit('a'.repeat(1025))).status, 413);
  assert.equal((await submit(valid, 'text/plain')).status, 415);
  assert.equal((await leaderboard.fetch(new Request(url, { method: 'DELETE' }))).status, 405);
  assert.equal(send.mock.callCount(), 0);
});

test('admit one attempt then conditionally update one player, without retaining the IP', async t => {
  const send = t.mock.method(DynamoDBClient.prototype, 'send', async () => ({}));
  assert.deepEqual(await (await submit(valid)).json(), { score: 55 });
  const [rate, best] = send.mock.calls.map(call => call.arguments[0]);
  assert.ok(rate instanceof UpdateItemCommand && best instanceof UpdateItemCommand);
  assert.match(rate.input.Key?.pk.S ?? '', /^RATE#[0-9a-f]{64}$/);
  assert.deepEqual(rate.input.Key, { pk: rate.input.Key?.pk, sk: { S: 'ATTEMPTS' } });
  assert.equal(rate.input.ExpressionAttributeValues?.[':limit'].N, '10');
  assert.deepEqual(best.input.Key, { pk: { S: 'PLAYER#' + valid.playerId }, sk: { S: 'BEST' } });
  assert.equal(best.input.ConditionExpression, 'attribute_not_exists(score) OR score < :score');
  assert.equal(best.input.ReturnValuesOnConditionCheckFailure, 'ALL_OLD');
});

test('a repeat or lower score returns the best stored by the winning write', async t => {
  t.mock.method(DynamoDBClient.prototype, 'send', async (command: UpdateItemCommand) => {
    if (command.input.Key?.sk.S === 'BEST') {
      throw new ConditionalCheckFailedException({ $metadata: {}, message: 'old score', Item: { score: { N: '75' } } });
    }
    return {};
  });
  assert.deepEqual(await (await submit(valid)).json(), { score: 75 });
  assert.deepEqual(await (await submit({ ...valid, score: 75 })).json(), { score: 75 });
});

test('when rate limited, do not attempt the score write', async t => {
  const send = t.mock.method(DynamoDBClient.prototype, 'send', async () => {
    throw new ConditionalCheckFailedException({ $metadata: {}, message: 'limit' });
  });
  assert.equal((await submit(valid)).status, 429);
  assert.equal(send.mock.callCount(), 1);
});

test('storage errors return a generic failure instead of a false empty board', async t => {
  t.mock.method(DynamoDBClient.prototype, 'send', async () => { throw new Error('internal details'); });
  const response = await leaderboard.fetch(new Request(url));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: 'Leaderboard is unavailable.' });
});

test('missing deployment configuration or proxy identity prevents writes', async t => {
  const send = t.mock.method(DynamoDBClient.prototype, 'send', async () => ({}));
  const request = new Request(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(valid),
  });
  assert.equal((await leaderboard.fetch(request)).status, 503);
  const table = process.env.GAME_TABLE;
  delete process.env.GAME_TABLE;
  try {
    assert.equal((await submit(valid)).status, 503);
  } finally {
    process.env.GAME_TABLE = table;
  }
  assert.equal(send.mock.callCount(), 0);
});
