import { PROFANE_WORDS } from '../src/utils/profanityList.js';

const blocked = new Set([...PROFANE_WORDS, 'anal', 'ass', 'cock']);
const substitutions: Record<string, string> = {
  0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't',
};

function inappropriate(nickname: string) {
  const words = nickname.toLowerCase().split(/[ _-]+/);
  return [...words, words.join('')].some(word =>
    blocked.has(word) || blocked.has(word.replace(/[013457]/g, digit => substitutions[digit])),
  );
}

export function parseSubmission(value: unknown) {
  if (!value || typeof value !== 'object') return null;
  const { nickname, score, playerId } = value as Record<string, unknown>;
  if (
    typeof nickname !== 'string' ||
    !/^[\p{L}\p{N} _-]{2,20}$/u.test(nickname.trim()) ||
    !/[\p{L}\p{N}]/u.test(nickname) ||
    inappropriate(nickname.trim()) ||
    typeof score !== 'number' || !Number.isInteger(score) || score < 0 || score > 9_999_999 ||
    typeof playerId !== 'string' ||
    !/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(playerId)
  ) return null;

  return { nickname: nickname.trim(), score, playerId: playerId.toLowerCase() };
}
