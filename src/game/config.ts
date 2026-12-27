import Phaser from 'phaser';
import { frameLimit } from './motion';
import { Level1Scene } from './scenes/Level1Scene';
import { GameOverScene } from './scenes/GameOverScene';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#1a202c',
  transparent: false,
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1280,
    height: 720,
    max: {
      width: 1920,
      height: 1080
    }
  },
  // Phaser discards the remainder after each draw. Allow 0.1ms of browser timestamp rounding.
  fps: { target: frameLimit, limit: 1000 / (1000 / frameLimit - 0.1), smoothStep: false },
  audio: {
    noAudio: true
  },
  scene: [Level1Scene, GameOverScene],
  loader: {
    baseURL: document.baseURI,
    maxParallelDownloads: 32,
    crossOrigin: 'anonymous'
  },
  render: {
    pixelArt: true,
    antialias: false
  }
};