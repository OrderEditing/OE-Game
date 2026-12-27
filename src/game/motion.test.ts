import assert from 'node:assert/strict';
import test from 'node:test';
import { beltPixelsPerSecond, feetOnSwitch, frameLimit, motionSeconds, playerPixelsPerSecond, withinReach } from './motion.ts';

test('movement and order speed stay at the original 60 Hz pace', () => {
  assert.equal(frameLimit, 60);
  for (const hz of [30, 60, 90, 120, 144]) {
    const seconds = motionSeconds(1000 / hz) * hz;
    assert.ok(Math.abs(playerPixelsPerSecond * seconds - 480) < 1e-9);
    assert.ok(Math.abs(beltPixelsPerSecond * seconds - 30) < 1e-9);
  }
  assert.equal(motionSeconds(-5), 0);
  assert.equal(motionSeconds(5000) * playerPixelsPerSecond, 24);
});

test('switch overlap excludes touching edges and tracks the button pulse', () => {
  const button = { x: 100, y: 100, displayWidth: 100, displayHeight: 100 };
  const player = { x: 100, y: 41, displayWidth: 80, displayHeight: 100 };
  assert.equal(feetOnSwitch(player, button), true);
  assert.equal(feetOnSwitch({ ...player, y: 40 }, button), false);
  assert.equal(feetOnSwitch({ ...player, y: 102 }, button), false);
  assert.equal(feetOnSwitch({ ...player, x: 134 }, button), false);
  assert.equal(feetOnSwitch({ ...player, x: 66 }, button), false);
  assert.equal(feetOnSwitch({ ...player, x: 134 }, { ...button, displayWidth: 110 }), true);
});

test('station and order interactions keep their distinct square overlap limits', () => {
  const player = { x: 150, y: 150 };
  assert.equal(withinReach(player, { x: 41, y: 259 }, 110), true);
  assert.equal(withinReach(player, { x: 40, y: 150 }, 110), false);
  assert.equal(withinReach(player, { x: 40, y: 150 }, 120), true);
  assert.equal(withinReach(player, { x: 150, y: 270 }, 120), false);
});
