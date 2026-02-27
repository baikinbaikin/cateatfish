import Phaser from 'phaser';

export function showDamageNumber(
  scene: Phaser.Scene,
  x: number,
  y: number,
  damage: number,
  options?: {
    color?: string;
    fontSize?: string;
    isAdvantage?: boolean;
    isCrit?: boolean;
    isHeal?: boolean;
  },
): void {
  const color = options?.isHeal ? '#2ecc71' : (options?.color ?? '#ffffff');
  const fontSize = options?.isHeal ? '18px' : (options?.fontSize ?? '16px');

  let displayText = options?.isHeal ? `+${damage}` : `${damage}`;
  if (options?.isCrit) displayText += '!';

  const text = scene.add.text(x, y, displayText, {
    fontSize,
    color,
    fontFamily: 'monospace',
    fontStyle: 'bold',
    stroke: '#000000',
    strokeThickness: 3,
  }).setOrigin(0.5);

  if (options?.isAdvantage) {
    text.setColor('#ff6600');
    text.setFontSize(20);
  }

  scene.tweens.add({
    targets: text,
    y: y - 40,
    alpha: 0,
    duration: 800,
    ease: 'Power2',
    onComplete: () => text.destroy(),
  });
}
