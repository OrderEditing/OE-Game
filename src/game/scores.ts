export function saveRound(score: number) {
  try {
    sessionStorage.setItem('oe-game-score', String(score));
  } catch {
    // Some private windows disable session storage.
  }

  try {
    const best = Number(localStorage.getItem('oe-game-best'));
    if (!Number.isSafeInteger(best) || score >= best) {
      localStorage.setItem('oe-game-best', String(score));
    }
  } catch {
    // Local storage may be full or disabled. The round can still be submitted.
  }
}
