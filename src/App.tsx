import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { gameConfig } from './game/config';
import { directions, held, requestEdit, resetControls } from './game/controls';
import Radio, { type RadioHandle } from './components/Radio';
import RadioButton from './components/RadioButton';
import SongNotification from './components/SongNotification';
import { tracks, type Track } from './data/musicData';
import './styles/main.css';

export default function App() {
  const [showRadio, setShowRadio] = useState(false);
  const [newSongCount, setNewSongCount] = useState(0);
  const [notification, setNotification] = useState<Track>();
  const [score, setScore] = useState<number>();
  const radio = useRef<RadioHandle>(null);

  useEffect(() => {
    function unlocked(event: Event) {
      const track = tracks.find(t => t.stationType === (event as CustomEvent<string>).detail);
      if (!track) return;
      setNotification(track);
      setNewSongCount(count => count + 1);
    }
    function reset() {
      setNewSongCount(0);
      setNotification(undefined);
      setScore(undefined);
    }
    function finished(event: Event) {
      setScore((event as CustomEvent<number>).detail);
    }

    window.addEventListener('stationUnlocked', unlocked);
    window.addEventListener('stationReset', reset);
    window.addEventListener('roundFinished', finished);
    window.addEventListener('blur', resetControls);
    const game = new Phaser.Game(gameConfig);
    return () => {
      window.removeEventListener('stationUnlocked', unlocked);
      window.removeEventListener('stationReset', reset);
      window.removeEventListener('roundFinished', finished);
      window.removeEventListener('blur', resetControls);
      game.destroy(true);
    };
  }, []);

  function toggleRadio() {
    setShowRadio(!showRadio);
    setNewSongCount(0);
  }

  return (
    <main className="min-h-screen bg-gray-900 text-white flex flex-col items-center p-2 sm:p-4">
      <nav className="w-full max-w-6xl flex justify-between gap-2 mb-3 text-sm text-blue-200">
        <a href={import.meta.env.BASE_URL}>← Game home</a>
        <a href="tutorial">How to play</a>
        <a href="leaderboard">Leaderboard</a>
      </nav>
      <h1 className="sr-only">Order Editing: The Game</h1>
      <div id="game-container" className="w-full max-w-6xl aspect-video bg-gray-800 rounded-lg overflow-hidden relative" />
      <div className="mt-4 flex flex-wrap gap-3 items-center justify-center">
        {score === undefined ? (
          <div className="flex gap-2 flex-wrap justify-center items-center text-sm">
            <span>Move</span>
            {directions.map((direction, index) => (
              <button
                key={direction}
                aria-label={`Move ${direction}`}
                className="touch-none select-none bg-slate-700 text-lg h-11 w-11 p-0"
                onPointerDown={event => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  held.add(direction);
                }}
                onLostPointerCapture={() => held.delete(direction)}
              >
                {['←', '↑', '↓', '→'][index]}
              </button>
            ))}
            <button className="touch-manipulation bg-slate-700 h-11 px-3" onClick={requestEdit}>Grab / edit · Space</button>
          </div>
        ) : (
          <a className="underline" href="leaderboard">Final score {score} · View leaderboard</a>
        )}
        <RadioButton onClick={toggleRadio} showRadio={showRadio} wiggle={!!notification} newSongCount={newSongCount} />
      </div>
      <div className="w-full max-w-6xl mt-2">
        <Radio isOpen={showRadio} onClose={toggleRadio} ref={radio} />
      </div>
      {notification && (
        <SongNotification
          title={notification.title}
          artist={notification.artist}
          isVisible
          onClose={() => setNotification(undefined)}
          onListen={() => {
            radio.current?.playTrack(notification.id);
            setNotification(undefined);
            setNewSongCount(0);
          }}
        />
      )}
    </main>
  );
}
