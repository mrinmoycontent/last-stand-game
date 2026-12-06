import Phaser from 'phaser';
import { PALETTE } from './config/constants';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';

export function createLastStandGame(parent: HTMLElement): Phaser.Game {
  const initialWidth = Math.max(320, parent.clientWidth || window.innerWidth || 1280);
  const initialHeight = Math.max(240, parent.clientHeight || window.innerHeight || 720);

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    width: initialWidth,
    height: initialHeight,
    backgroundColor: PALETTE.bgCss,
    render: {
      antialias: true,
      roundPixels: false,
    },
    audio: {
      noAudio: true,
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
      expandParent: true,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [BootScene, GameScene],
  };

  return new Phaser.Game(config);
}
