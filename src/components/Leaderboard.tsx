import { useEffect, useState, type FormEvent } from 'react';

type Entry = { nickname: string; score: number };
const endpoint = import.meta.env.BASE_URL + 'api/leaderboard';

function stored(key: string, session = false) {
  try {
    return (session ? sessionStorage : localStorage).getItem('oe-game-' + key);
  } catch {
    return null;
  }
}

function playerId() {
  const existing = stored('player');
  if (existing) return existing;
  const id = crypto.randomUUID();
  try {
    localStorage.setItem('oe-game-player', id);
  } catch {
    // A player with blocked storage can still post this round.
  }
  return id;
}

export default function Leaderboard() {
  const [id] = useState(playerId);
  const [round] = useState(() => stored('score', true));
  const [best] = useState(() => stored('best'));
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [offline, setOffline] = useState(false);
  const [posting, setPosting] = useState(false);
  const [message, setMessage] = useState('');
  const [posted, setPosted] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setOffline(false);
    fetch(endpoint, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!Array.isArray(data.scores)) throw new Error();
        setEntries(data.scores);
      })
      .catch(() => { if (!controller.signal.aborted) setOffline(true); });
    return () => controller.abort();
  }, [revision]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (posting || round === null) return;
    const nickname = String(new FormData(event.currentTarget).get('nickname')).trim();
    setPosting(true);
    setMessage('');
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname, score: Number(round), playerId: id }),
      });
      const data = await response.json();
      if (!response.ok || !Number.isInteger(data.score)) {
        setMessage(data.error || 'Could not post your score. Please retry.');
        return;
      }
      setPosted(true);
      setMessage('Your published best is ' + data.score + '. Rankings refresh in a few seconds.');
      try {
        localStorage.setItem('oe-game-nickname', nickname);
        sessionStorage.removeItem('oe-game-score');
      } catch { /* The public score was already saved. */ }
      setRevision(value => value + 1);
    } catch {
      setMessage('Could not post your score. Please retry.');
    } finally {
      setPosting(false);
    }
  }

  return <>
    <h1>Leaderboard</h1>
    {best !== null && <p>Personal best on this device · {best}</p>}
    {round !== null && !posted && <form onSubmit={submit}>
      <label>Public nickname<br />
        <input name="nickname" autoComplete="off" required minLength={2} maxLength={20}
          defaultValue={stored('nickname') ?? ''} placeholder="2–20 characters" />
      </label>
      <button disabled={posting}>{posting ? 'Posting…' : 'Post score · ' + round}</button>
    </form>}
    <p role="status">{message}</p>
    {offline ? <p role="alert">Rankings are temporarily unavailable. You can still play.</p>
      : !entries ? <p role="status">Loading scores…</p>
      : entries.length === 0 ? <p>No scores yet. Set the first record!</p>
      : <table>
        <caption>Top 20 warehouse shifts</caption>
        <thead><tr><th>Rank</th><th>Player</th><th>Best</th></tr></thead>
        <tbody>{entries.map(({ nickname, score }, index) =>
          <tr key={index}><td>{index + 1}</td><td>{nickname}</td><td>{score}</td></tr>)}</tbody>
      </table>}
    <div className="choices">
      <button onClick={() => setRevision(value => value + 1)}>Refresh</button>
      <a href="play">Play now</a>
    </div>
  </>;
}
