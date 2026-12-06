import Phaser from 'phaser';
import { generateGameTextures } from '../graphics/TextureFactory';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    generateGameTextures(this);
    this.scene.start('GameScene');
  }
}
