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
  const baseFontSize = options?.isHeal ? 18 : 16;
  const fontSize = options?.isCrit ? baseFontSize + 6 : baseFontSize;

  let displayText = options?.isHeal ? `+${damage}` : `${damage}`;
  if (options?.isCrit) displayText += '!';

  const text = scene.add.text(x, y, displayText, {
    fontSize: `${fontSize}px`,
    color,
    fontFamily: 'monospace',
    fontStyle: 'bold',
    stroke: '#000000',
    strokeThickness: 4,
  }).setOrigin(0.5);

  if (options?.isAdvantage) {
    text.setColor('#ff6600');
    text.setFontSize(20);
  }

  // Crit: bounce scale effect
  if (options?.isCrit) {
    text.setScale(1.5);
    scene.tweens.add({
      targets: text,
      scaleX: 1,
      scaleY: 1,
      duration: 150,
      ease: 'Back.easeOut',
    });
  }

  // Float up and fade
  scene.tweens.add({
    targets: text,
    y: y - 40,
    alpha: 0,
    duration: 800,
    ease: 'Power2',
    onComplete: () => text.destroy(),
  });
}
