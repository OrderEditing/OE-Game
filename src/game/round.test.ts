import assert from 'node:assert/strict';
import test from 'node:test';
import { consumeEdit, held, requestEdit, resetControls } from './controls.ts';
import { saveRound } from './scores.ts';
import { stationTracker } from './utils/stationTracker.ts';

test('a new round clears held directions and queued edits', () => {
  requestEdit();
  assert.equal(consumeEdit(), true);
  assert.equal(consumeEdit(), false);
  held.add('up');
  requestEdit();
  resetControls();
  assert.equal(held.size, 0);
  assert.equal(consumeEdit(), false);
});

test('a lower score replaces the last round but preserves the personal best', () => {
  const session = new Map<string, string>();
  const local = new Map<string, string>();
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { setItem: session.set.bind(session) } });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: local.get.bind(local),
    setItem: local.set.bind(local),
  } });
  saveRound(10);
  saveRound(0);
  assert.equal(session.get('oe-game-score'), '0');
  assert.equal(local.get('oe-game-best'), '10');
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('disabled'); } });
  saveRound(25);
  assert.equal(session.get('oe-game-score'), '25');
  Object.defineProperty(globalThis, 'sessionStorage', { get() { throw new Error('disabled'); } });
  assert.doesNotThrow(() => saveRound(15));
});

test('radio songs unlock once per round, even without storage', () => {
  const events = new EventTarget();
  Object.defineProperty(globalThis, 'window', { configurable: true, value: events });
  let unlocked = 0;
  events.addEventListener('stationUnlocked', () => unlocked++);
  stationTracker.unlockStation('quantity');
  stationTracker.unlockStation('quantity');
  assert.equal(unlocked, 1);
  assert.equal(stationTracker.isStationUnlocked('quantity'), true);
  stationTracker.resetStations();
  assert.equal(stationTracker.isStationUnlocked('quantity'), false);
  assert.equal(stationTracker.isStationUnlocked('warehouse'), true);
});
