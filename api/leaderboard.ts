import { createHmac } from 'node:crypto';
import {
  ConditionalCheckFailedException, DynamoDBClient, QueryCommand, UpdateItemCommand,
} from '@aws-sdk/client-dynamodb';
import { awsCredentialsProvider } from '@vercel/oidc-aws-credentials-provider';
import { parseSubmission } from '../server/submission.js';

let client: DynamoDBClient | undefined;

function error(status: number, message: string) {
  return Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function handle(request: Request) {
  const { GAME_TABLE: TableName, GAME_AWS_REGION: region, GAME_AWS_ROLE_ARN: roleArn, GAME_RATE_SECRET: secret } = process.env;
  if (!TableName || !region || !roleArn || !secret || secret.length < 32) {
    return error(503, 'Leaderboard is unavailable.');
  }
  const db = client ??= new DynamoDBClient({ region, credentials: awsCredentialsProvider({ roleArn }) });

  if (request.method === 'GET') {
    const { Items = [] } = await db.send(new QueryCommand({
      TableName,
      IndexName: 'byScore',
      KeyConditionExpression: 'board = :board',
      ExpressionAttributeValues: { ':board': { S: 'global' } },
      ProjectionExpression: 'nickname, score',
      ScanIndexForward: false,
      Limit: 20,
    }));
    const scores = Items.map(item => ({ nickname: item.nickname.S, score: Number(item.score.N) }));
    return Response.json({ scores }, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=5' } });
  }
  if (request.method !== 'POST') return error(405, 'Use GET or POST.');
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return error(415, 'Send a JSON score.');
  }
  if (Number(request.headers.get('content-length')) > 1024) return error(413, 'Score is too large.');
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > 1024) return error(413, 'Score is too large.');
  const submission = parseSubmission(await new Response(bytes).json().catch(() => null));
  if (!submission) return error(400, 'Check your score and choose a 2–20 character nickname.');

  // Vercel supplies this header. Scope counters to one minute without persisting raw addresses.
  const ip = request.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim();
  if (!ip) return error(503, 'Score submission is unavailable.');
  const minute = Math.floor(Date.now() / 60_000);
  const bucket = createHmac('sha256', secret).update(minute + ':' + ip).digest('hex');
  try {
    await db.send(new UpdateItemCommand({
      TableName,
      Key: { pk: { S: 'RATE#' + bucket }, sk: { S: 'ATTEMPTS' } },
      UpdateExpression: 'SET expiresAt = :ttl ADD attempts :one',
      ConditionExpression: 'attribute_not_exists(attempts) OR attempts < :limit',
      ExpressionAttributeValues: {
        ':one': { N: '1' }, ':limit': { N: '10' }, ':ttl': { N: String((minute + 2) * 60) },
      },
    }));
  } catch (cause) {
    if (cause instanceof ConditionalCheckFailedException) return error(429, 'Try again in a minute.');
    throw cause;
  }

  const { playerId, score, nickname } = submission;
  try {
    await db.send(new UpdateItemCommand({
      TableName,
      Key: { pk: { S: 'PLAYER#' + playerId }, sk: { S: 'BEST' } },
      UpdateExpression: 'SET board = :board, nickname = :nickname, score = :score',
      ConditionExpression: 'attribute_not_exists(score) OR score < :score',
      ReturnValuesOnConditionCheckFailure: 'ALL_OLD',
      ExpressionAttributeValues: {
        ':board': { S: 'global' }, ':nickname': { S: nickname }, ':score': { N: String(score) },
      },
    }));
    return Response.json({ score });
  } catch (cause) {
    if (cause instanceof ConditionalCheckFailedException && cause.Item?.score?.N) {
      return Response.json({ score: Number(cause.Item.score.N) });
    }
    throw cause;
  }
}

export default {
  async fetch(request: Request) {
    try {
      return await handle(request);
    } catch {
      return error(503, 'Leaderboard is unavailable.');
    }
  },
};
