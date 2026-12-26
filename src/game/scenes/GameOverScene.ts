import Phaser from 'phaser';
import { saveRound } from '../scores';

export class GameOverScene extends Phaser.Scene {
  private score = 0;

  constructor() {
    super({ key: 'GameOverScene' });
  }

  init({ score }: { score: number }) {
    this.score = score;
    saveRound(score);
    window.dispatchEvent(new CustomEvent('roundFinished', { detail: score }));
  }

  preload() {
    if (!this.textures.exists('gameOverBG')) {
      this.load.image('gameOverBG', 'game/Background/GameOverBG2.webp');
    }
  }

  create() {
    const { width, height } = this.cameras.main;
    // Add the game over background image back
    const background = this.add.image(width / 2, height / 2, 'gameOverBG');

    // Scale the background to cover the screen while maintaining aspect ratio
    const scaleX = width / background.width;
    const scaleY = height / background.height;
    const scale = Math.max(scaleX, scaleY);
    background.setScale(scale).setDepth(0);

    // Add semi-transparent overlay to ensure text is readable
    this.add.rectangle(0, 0, width, height, 0x000000, 0.4).setOrigin(0, 0).setDepth(0.5);

    // Game Over title
    this.add.text(width * 0.5, height * 0.3, 'GAME OVER', {
      fontSize: '64px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 6,
      fontStyle: 'bold',
      shadow: { color: '#000000', fill: true, offsetX: 2, offsetY: 2, blur: 8 }
    }).setOrigin(0.5).setDepth(1);

    // Final score text
    this.add.text(width * 0.5, height * 0.4, `Final Score: ${this.score}`, {
      fontSize: '48px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4,
      shadow: { color: '#000000', fill: true, offsetX: 2, offsetY: 2, blur: 8 }
    }).setOrigin(0.5).setDepth(1);

    // Create a wooden sign container for the leaderboard button
    const leaderboardContainer = this.add.container(width * 0.5, height * 0.6);

    // Create shadow for depth
    const signShadow = this.add.rectangle(4, 4, 400, 60, 0x000000, 0.4).setOrigin(0.5);

    // Create wood background with darker color (darker than previous but still visible)
    const signBackground = this.add.rectangle(0, 0, 400, 60, 0x4A3629).setOrigin(0.5);

    // Create wood border with adjusted color
    const borderTop = this.add.rectangle(0, -30, 400, 4, 0x755C49).setOrigin(0.5, 0.5);
    const borderBottom = this.add.rectangle(0, 30, 400, 4, 0x755C49).setOrigin(0.5, 0.5);
    const borderLeft = this.add.rectangle(-200, 0, 4, 60, 0x755C49).setOrigin(0.5, 0.5);
    const borderRight = this.add.rectangle(200, 0, 4, 60, 0x755C49).setOrigin(0.5, 0.5);

    // Create simple end caps for the wooden sign with adjusted color
    const leftCap = this.add.rectangle(-200, 0, 12, 40, 0x614A3C).setOrigin(0.5, 0.5);
    const rightCap = this.add.rectangle(200, 0, 12, 40, 0x614A3C).setOrigin(0.5, 0.5);

    // Create the leaderboard button text with bright appearance
    const leaderboardButton = this.add.text(0, 0, 'VIEW LEADERBOARD', {
      fontSize: '30px',
      color: '#FFFFFF',
      stroke: '#000000',
      strokeThickness: 3,
      fontStyle: 'bold',
      align: 'center'
    }).setOrigin(0.5).setDepth(1);

    // Add all elements to container in correct layering order
    leaderboardContainer.add([
      signShadow,
      signBackground,
      borderTop,
      borderBottom,
      borderLeft,
      borderRight,
      leftCap,
      rightCap,
      leaderboardButton
    ]);

    // Give the container a slight glow to make it stand out
    leaderboardContainer.setDepth(1);

    // Make the container interactive
    leaderboardContainer.setInteractive(new Phaser.Geom.Rectangle(-200, -30, 400, 60), Phaser.Geom.Rectangle.Contains);

    leaderboardContainer.on('pointerdown', () => {
      window.location.assign(import.meta.env.BASE_URL + 'leaderboard');
    });

    // Simple hover effects - brighter feedback
    leaderboardContainer.on('pointerover', () => {
      // Lighten the wood color more significantly on hover
      signBackground.setFillStyle(0x5A4639);
      leaderboardButton.setStyle({ fontSize: '31px' }); // Slightly grow text
    });

    leaderboardContainer.on('pointerout', () => {
      // Return to normal wood color
      signBackground.setFillStyle(0x4A3629);
      leaderboardButton.setStyle({ fontSize: '30px' }); // Return to normal size
    });

    // Add spacebar restart prompt with enhanced styling and visual cue
    const restartText = this.add.text(width * 0.5, height * 0.82, 'Tap or press SPACE to restart', {
      fontSize: '36px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4,
      fontStyle: 'bold',
      backgroundColor: '#00000080',
      padding: { x: 25, y: 15 },
      shadow: { color: '#000000', fill: true, offsetX: 2, offsetY: 2, blur: 8 }
    }).setOrigin(0.5).setDepth(1);

    // Add a pulsing animation to the spacebar text to draw attention
    this.tweens.add({
      targets: restartText,
      scale: { from: 1.0, to: 1.1 },
      alpha: { from: 1, to: 0.8 },
      duration: 800,
      ease: 'Sine.InOut',
      yoyo: true,
      repeat: -1
    });

    const restart = () => this.scene.start('Level1Scene');
    restartText.setInteractive().once('pointerdown', restart);
    this.input.keyboard?.once('keydown-SPACE', restart);
  }
}
