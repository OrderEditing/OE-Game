import { Suspense, lazy, useState } from 'react';
import Leaderboard from './components/Leaderboard';
import './arcade.css';

const Play = lazy(async () => {
  await import('./index.css');
  return import('./App');
});

const page = location.pathname.replace(/\/$/, '').split('/').pop();

function Tutorial() {
  const [step, setStep] = useState(0);
  const instructions = [
    ['Find the station', 'Read the edit on a moving box. Use the arrow keys or hold a direction button to guide Ed to the station with the matching symbol.'],
    ['Pick up an edit', 'Stand beside the station and press Space or tap Grab / edit. You can carry up to three edits.'],
    ['Catch the box', 'Walk up to the matching box and press Space or tap Grab / edit again before it leaves the belt. Away from a box or station, the same action drops your oldest edit.'],
  ];
  return <>
    <h1>How to play</h1>
    <section aria-live="polite">
      <h2>{step + 1} / 3 · {instructions[step][0]}</h2>
      <p>{instructions[step][1]}</p>
    </section>
    <div className="choices">
      {step > 0 && <button onClick={() => setStep(step - 1)}>Back</button>}
      {step < 2 ? <button onClick={() => setStep(step + 1)}>Next</button> : <a href="play">Enter warehouse</a>}
    </div>
  </>;
}

export default function Arcade() {
  if (page === 'play') return <Suspense fallback={<p className="loading" role="status">Opening the warehouse…</p>}><Play /></Suspense>;
  return <main className="arcade">
    <nav aria-label="Game">
      <a href={import.meta.env.BASE_URL}>Home</a>
      <a href="tutorial">How to play</a>
      <a href="leaderboard">Leaderboard</a>
    </nav>
    {page === 'leaderboard' ? <Leaderboard /> : page === 'tutorial' ? <Tutorial /> : <>
      <img className="hero" src="game/Misc-Images/ED-IT.webp" alt="" />
      <h1>Order Editing<br /><span>The Game</span></h1>
      <p>One viral outfit. Hundreds of order edits. Help Ed save the Friday shift before the boxes leave the belt.</p>
      <div className="choices"><a href="play">▶ Play now</a><a href="intro.html">Watch intro</a></div>
    </>}
    <footer><a href="https://orderediting.com/">Visit Order Editing</a></footer>
  </main>;
}
