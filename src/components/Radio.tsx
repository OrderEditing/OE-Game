import { useState, useRef, useEffect, useLayoutEffect, type RefObject, forwardRef, useImperativeHandle } from 'react';
import { tracks, type Track } from '../data/musicData';
import { stationTracker } from '../game/utils/stationTracker';
import './Radio.css';

interface RadioProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface RadioHandle {
  playTrack: (trackId: string) => void;
}

const gameOver: Track = {
  id: 'game-over', title: 'Game Over', artist: 'The Order Editors',
  src: 'game/Music/BG-Music/Game Over.mp3', lyrics: '', stationType: 'warehouse',
};

function TrackProgress({ audioRef, track }: { audioRef: RefObject<HTMLAudioElement>; track: Track }) {
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  useLayoutEffect(() => {
    const audio = audioRef.current!;
    let displayedSecond = -1;
    function syncTime() {
      const second = Math.floor(audio.currentTime);
      if (second === displayedSecond) return;
      displayedSecond = second;
      setCurrentTime(second);
    }
    const syncDuration = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    syncTime();
    syncDuration();
    audio.addEventListener('timeupdate', syncTime);
    audio.addEventListener('durationchange', syncDuration);
    return () => {
      audio.removeEventListener('timeupdate', syncTime);
      audio.removeEventListener('durationchange', syncDuration);
    };
  }, [audioRef]);

  function formatTime(seconds: number) {
    return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  }

  return (
    <>
      <div className="track-info-container">
        <div className="track-title">{track.title}</div>
        <div className="track-artist">{track.artist}</div>
        <div className="time-display">
          {formatTime(currentTime)} / {formatTime(duration)}
        </div>
      </div>

      <input type="range" aria-label="Track position" min={0} max={duration} value={currentTime}
        disabled={!duration} onChange={event => {
          if (audioRef.current) audioRef.current.currentTime = event.currentTarget.valueAsNumber;
        }}
      />
    </>
  );
}

const Radio = forwardRef<RadioHandle, RadioProps>(({ isOpen, onClose }, ref) => {
  const [currentTrack, setCurrentTrack] = useState(tracks[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [activeTab, setTab] = useState<'lyrics' | 'playlist'>('playlist');
  const [error, setError] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const playlist = tracks.filter(t => stationTracker.isStationUnlocked(t.stationType));
  const index = playlist.indexOf(currentTrack);

  function changeTrack(track: Track) {
    const audio = audioRef.current;
    if (!audio || !stationTracker.isStationUnlocked(track.stationType)) return;
    setError(false);
    if (audio.getAttribute('src') !== track.src) {
      audio.src = track.src;
      setCurrentTrack(track);
    }
    audio.play().catch(reason => {
      if (reason.name !== 'AbortError') setError(true);
    });
  }

  useImperativeHandle(ref, () => ({
    playTrack(id) {
      const track = tracks.find(t => t.id === id);
      if (track) changeTrack(track);
    },
  }));

  useEffect(() => {
    const audio = audioRef.current!;
    function reset() {
      if (!audio.paused) changeTrack(tracks[0]);
      else {
        audio.removeAttribute('src');
        audio.load();
        setCurrentTrack(tracks[0]);
      }
    }
    function finish() {
      if (!audio.paused) changeTrack(gameOver);
    }
    window.addEventListener('stationReset', reset);
    window.addEventListener('roundFinished', finish);
    return () => {
      window.removeEventListener('stationReset', reset);
      window.removeEventListener('roundFinished', finish);
      audio.pause();
    };
  }, []);

  function togglePlay() {
    if (isPlaying) audioRef.current?.pause();
    else changeTrack(currentTrack);
  }

  function stopPlayback() {
    if (!audioRef.current) return;
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
  }

  const renderEqualizer = () => {
    return (
      <div className="equalizer">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="equalizer-bar" style={{
            animationPlayState: isPlaying ? 'running' : 'paused'
          }} />
        ))}
      </div>
    );
  };

  return (
    <div className={`radio-player ${isOpen ? 'open' : ''}`}>
      <audio
        ref={audioRef}
        preload="none"
        onPlaying={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          if (currentTrack !== gameOver) changeTrack(playlist[(index + 1) % playlist.length]);
        }}
      />
      {error && <p role="status">Couldn’t play this track. Try another song.</p>}
      <div className="radio-content">
        {/* Main player UI - only shown when isOpen is true */}
        {isOpen && currentTrack && (
          <div className="radio-container">
            <div className="radio-header">
              <div className="radio-header-title">
                <span>ORDER EDITING RADIO</span>
                {isPlaying && renderEqualizer()}
              </div>
              <button
                aria-label="Close radio" onClick={onClose}
                className="radio-button"
              >
                ✕
              </button>
            </div>

            <div className="radio-body">
              {/* Left side: Controls - made more compact */}
              <div className="radio-controls">
                <TrackProgress audioRef={audioRef} track={currentTrack} />

                {/* Playback controls in a more condensed layout */}
                <div className="control-panel">
                  <button
                    aria-label="Previous track" onClick={() => changeTrack(playlist[index - 1])}
                    className="radio-button"
                    disabled={index <= 0}
                  >
                    ⏮
                  </button>
                  <button
                    aria-label={isPlaying ? 'Pause' : 'Play'} onClick={togglePlay}
                    className="radio-button radio-button-primary"
                  >
                    {isPlaying ? '⏸' : '▶'}
                  </button>
                  <button
                    aria-label="Stop" onClick={stopPlayback}
                    className="radio-button"
                  >
                    ⏹
                  </button>
                  <button
                    aria-label="Next track" onClick={() => changeTrack(playlist[index + 1])}
                    className="radio-button"
                    disabled={index === playlist.length - 1}
                  >
                    ⏭
                  </button>

                  {/* Volume control now inside the control panel */}
                  <div className="volume-control">
                    <span>VOL</span>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={volume}
                      aria-label="Volume"
                      onChange={event => {
                        setVolume(event.currentTarget.valueAsNumber);
                        if (audioRef.current) audioRef.current.volume = event.currentTarget.valueAsNumber;
                      }}
                      className="pixel-slider"
                    />
                  </div>
                </div>

              </div>

              {/* Right side: Display - playlist/lyrics */}
              <div className="radio-display">
                {/* Tab buttons */}
                <div className="tab-buttons">
                  <button
                    className={`tab-button ${activeTab === 'playlist' ? 'active' : ''}`}
                    onClick={() => setTab('playlist')}
                  >
                    Playlist
                  </button>
                  <button
                    className={`tab-button ${activeTab === 'lyrics' ? 'active' : ''}`}
                    onClick={() => setTab('lyrics')}
                  >
                    Lyrics
                  </button>
                </div>

                {/* Playlist */}
                {activeTab === 'playlist' && (
                  <div className="playlist-panel">
                    {/* Display free songs (warehouse type) */}
                    {tracks.filter(track => track.stationType === 'warehouse').map(track => {
                      const isActive = currentTrack?.id === track.id;

                      return (
                        <button
                          key={track.id}
                          className={`playlist-item w-full text-left ${isActive ? 'active' : ''}`}
                          onClick={() => changeTrack(track)}
                        >
                          {track.title}
                        </button>
                      );
                    })}

                    {/* Unlockable Songs Header */}
                    <div className="playlist-section-header">UNLOCKABLE SONGS</div>

                    {/* Display unlockable songs (non-warehouse type) */}
                    {tracks.filter(track => track.stationType !== 'warehouse').map(track => {
                      const isLocked = !stationTracker.isStationUnlocked(track.stationType);
                      const isActive = currentTrack?.id === track.id;

                      return (
                        <button
                          key={track.id}
                          className={`playlist-item w-full text-left ${isActive ? 'active' : ''} ${isLocked ? 'locked' : 'unlocked'}`}
                          disabled={isLocked} onClick={() => changeTrack(track)}
                        >
                          {isLocked && <span className="lock-icon">🔒 </span>}
                          {isLocked ? "Fix more orders to unlock this song!" : track.title}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Lyrics panel */}
                {activeTab === 'lyrics' && (
                  <div className="lyrics-panel" style={{ overflowY: 'auto', maxHeight: '100%' }}>
                    {currentTrack?.lyrics.split('\n').map((line, index, array) => {
                      // Check if this line or the next line has a section header like [Chorus], [Verse], etc.
                      const isHeader = line.match(/^\[.*\]/) !== null;
                      const isEmptyLine = line.trim() === '';
                      const nextLineIsHeader = index < array.length - 1 && array[index + 1].match(/^\[.*\]/) !== null;

                      // Add extra margin before section headers or if the next line is a header
                      const style = {
                        margin: '0',
                        ...(isEmptyLine ? { height: '1em' } : {}),
                        ...(isHeader ? { marginTop: '1.5em', fontWeight: 'bold' } : {}),
                        ...(nextLineIsHeader && !isEmptyLine ? { marginBottom: '1.5em' } : {})
                      };

                      return <p key={index} style={style}>{line}</p>;
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {!isOpen && isPlaying && (
        <div className="mini-player">
          <button aria-label="Pause radio" onClick={togglePlay}>⏸</button>
          <button className="mini-track-info" onClick={onClose}>{currentTrack.title}</button>
        </div>
      )}
    </div>
  );
});

Radio.displayName = 'Radio';
export default Radio;
