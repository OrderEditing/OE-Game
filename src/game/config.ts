import Phaser from 'phaser';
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
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false
    }
  },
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