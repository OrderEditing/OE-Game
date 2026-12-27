// Preserve the original 60 Hz pace. A delayed frame must not teleport the player past a station.
export const frameLimit = 60;
export const playerPixelsPerSecond = 480;
export const beltPixelsPerSecond = 30;

export function motionSeconds(deltaMs: number) {
  return Math.min(50, Math.max(0, deltaMs)) / 1000;
}

type Point = { x: number; y: number };
type SpriteBounds = Point & { displayWidth: number; displayHeight: number };

export function withinReach(player: Point, target: Point, reach: number) {
  return Math.abs(target.x - player.x) < reach && Math.abs(target.y - player.y) < reach;
}

// Centered sprites. Only the middle tenth of the player's bottom two pixels trips the switch.
export function feetOnSwitch(player: SpriteBounds, button: SpriteBounds) {
  const bottom = player.y + player.displayHeight / 2;
  return Math.abs(player.x - button.x) < player.displayWidth * 0.05 + button.displayWidth * 0.3
    && bottom > button.y - button.displayHeight * 0.1
    && bottom - 2 < button.y + button.displayHeight / 2;
}
