import Phaser from 'phaser';
import { GEM_COLOR_HEX, GemColor } from '../constants';

// ── Color utilities ──

function darken(hex: number, amt: number): number {
  const r = Math.max(0, ((hex >> 16) & 0xff) - amt);
  const g = Math.max(0, ((hex >> 8) & 0xff) - amt);
  const b = Math.max(0, (hex & 0xff) - amt);
  return (r << 16) | (g << 8) | b;
}

function lighten(hex: number, amt: number): number {
  const r = Math.min(255, ((hex >> 16) & 0xff) + amt);
  const g = Math.min(255, ((hex >> 8) & 0xff) + amt);
  const b = Math.min(255, (hex & 0xff) + amt);
  return (r << 16) | (g << 8) | b;
}

const SKIN = 0xf5d6b8;
const EYES = 0x222222;
const OUTLINE = 0x1a1a2e;
const BOOT = 0x443322;
const BOOT_DARK = 0x332211;
const METAL = 0x888899;
const METAL_LIGHT = 0xaaaabb;
const METAL_DARK = 0x555566;
const WEAPON = 0xccccdd;

// ── Grid-based pixel drawing ──

/** Draw a pixel grid onto Graphics. Each char maps to a palette entry.
 *  '.' and ' ' are transparent. pixelSize controls scale (2 = 32x32 from 16x16 grid). */
function drawGrid(
  g: Phaser.GameObjects.Graphics,
  rows: string[],
  palette: Record<string, number>,
  px: number = 2,
): void {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch !== '.' && ch !== ' ' && palette[ch] !== undefined) {
        g.fillStyle(palette[ch], 1);
        g.fillRect(x * px, y * px, px, px);
      }
    }
  }
}

// ═══════════════════════════════════════
// HERO SPRITES (16x16 grid → 32x32 tex)
// ═══════════════════════════════════════

function heroWarrior(g: Phaser.GameObjects.Graphics, main: number): void {
  const dk = darken(main, 50);
  const lt = lighten(main, 40);
  const palette: Record<string, number> = {
    '1': main, '2': dk, '3': lt,
    's': SKIN, 'e': EYES, 'o': OUTLINE,
    'm': METAL, 'M': METAL_LIGHT, 'd': METAL_DARK,
    'b': BOOT, 'B': BOOT_DARK, 'w': WEAPON,
  };
  drawGrid(g, [
    '................',
    '......mmm.......',
    '.....mMmmm......',
    '.....mmmm.......',
    '.....ssss.......',
    '.....sees.......',
    '.....ssss.......',
    '....111111......',
    '...s113111sw....',
    '...s111111sw....',
    '....122221.w....',
    '....111111.w....',
    '.....11.11.w....',
    '.....11.11......',
    '.....bb.bb......',
    '.....BB.BB......',
  ], palette);
}

function heroTank(g: Phaser.GameObjects.Graphics, main: number): void {
  const dk = darken(main, 50);
  const lt = lighten(main, 40);
  const palette: Record<string, number> = {
    '1': main, '2': dk, '3': lt,
    's': SKIN, 'e': EYES, 'o': OUTLINE,
    'm': METAL, 'M': METAL_LIGHT, 'd': METAL_DARK,
    'b': BOOT, 'B': BOOT_DARK,
  };
  drawGrid(g, [
    '................',
    '.....ddddd......',
    '....dMmmmmd.....',
    '....ddddddd.....',
    '.....sssss......',
    '.....seess......',
    '.....sssss......',
    '...111111111....',
    '..d1111311111...',
    '..d1111111111...',
    '..d.12222211....',
    '....11111111....',
    '.....111.111....',
    '.....111.111....',
    '.....bbb.bbb....',
    '.....BBB.BBB....',
  ], palette);
}

function heroMage(g: Phaser.GameObjects.Graphics, main: number): void {
  const dk = darken(main, 50);
  const lt = lighten(main, 40);
  const palette: Record<string, number> = {
    '1': main, '2': dk, '3': lt,
    's': SKIN, 'e': EYES, 'o': OUTLINE,
    'w': 0xffdd44, // staff orb glow
    't': METAL_DARK, // staff
    'b': BOOT, 'B': BOOT_DARK,
  };
  drawGrid(g, [
    '.......3........',
    '......333.......',
    '.....11111......',
    '....1111111.....',
    '.....sssss......',
    '.....seess......',
    '.....sssss......',
    '....1111111.....',
    '...s1113111st...',
    '...s1111111st...',
    '....1222211tw...',
    '....1111111t....',
    '....111.111t....',
    '....111.111t....',
    '....bbb.bbbt....',
    '....BBB.BBB.....',
  ], palette);
}

function heroRanger(g: Phaser.GameObjects.Graphics, main: number): void {
  const dk = darken(main, 50);
  const lt = lighten(main, 40);
  const palette: Record<string, number> = {
    '1': main, '2': dk, '3': lt,
    's': SKIN, 'e': EYES, 'o': OUTLINE,
    'c': darken(main, 30), // cloak
    'w': 0x886644, // bow
    'b': BOOT, 'B': BOOT_DARK,
  };
  drawGrid(g, [
    '................',
    '....cccccc......',
    '....c1111c......',
    '....cccccc......',
    '.....ssss.......',
    '.....sees.......',
    '.....ssss.......',
    '....111111......',
    '..ws111311s.....',
    '..w.111111s.....',
    '..w..12221......',
    '..w..11111......',
    '.....11.11......',
    '.....11.11......',
    '.....bb.bb......',
    '.....BB.BB......',
  ], palette);
}

function heroHealer(g: Phaser.GameObjects.Graphics, main: number): void {
  const dk = darken(main, 50);
  const lt = lighten(main, 40);
  const palette: Record<string, number> = {
    '1': main, '2': dk, '3': lt,
    's': SKIN, 'e': EYES, 'o': OUTLINE,
    'w': 0xffffff, // cross
    't': 0xccaa77, // staff
    'b': BOOT, 'B': BOOT_DARK,
  };
  drawGrid(g, [
    '................',
    '..........tw....',
    '.....1111.twt...',
    '....111111.t....',
    '.....ssss..t....',
    '.....sees..t....',
    '.....ssss.......',
    '....111111......',
    '...s113w11s.....',
    '...s11www1s.....',
    '....1w3w21......',
    '....111111......',
    '...1111.1111....',
    '...1111.1111....',
    '....bbb.bbb.....',
    '....BBB.BBB.....',
  ], palette);
}

function heroAssassin(g: Phaser.GameObjects.Graphics, main: number): void {
  const dk = darken(main, 60);
  const lt = lighten(main, 30);
  const palette: Record<string, number> = {
    '1': main, '2': dk, '3': lt,
    's': SKIN, 'e': EYES, 'o': OUTLINE,
    'c': darken(main, 40), // hood
    'w': WEAPON, // daggers
    'b': BOOT, 'B': BOOT_DARK,
  };
  drawGrid(g, [
    '................',
    '.....ccccc......',
    '....cc111cc.....',
    '....ccccccc.....',
    '.....ssss.......',
    '.....sees.......',
    '.....ssss.......',
    '....111111......',
    '..ws11131114....',
    '..w.111111.w....',
    '.....12221.w....',
    '.....11111......',
    '.....11.11......',
    '.....11.11......',
    '.....bb.bb......',
    '.....BB.BB......',
  ], palette);
}

function heroFireMage(g: Phaser.GameObjects.Graphics, main: number): void {
  const dk = darken(main, 40);
  const lt = lighten(main, 60);
  const palette: Record<string, number> = {
    '1': main, '2': dk, '3': lt,
    's': SKIN, 'e': EYES, 'o': OUTLINE,
    'f': 0xff6600, // fire
    'F': 0xffaa00, // fire bright
    't': METAL_DARK, // staff
    'b': BOOT, 'B': BOOT_DARK,
  };
  drawGrid(g, [
    '......fFf.......',
    '.....fFFFf......',
    '....f11111f.....',
    '....1111111.....',
    '.....sssss......',
    '.....seess......',
    '.....sssss......',
    '....1111111.....',
    '...s1113111st...',
    '...s1111111st...',
    '....1222211tF...',
    '....1111111tf...',
    '....111.111t....',
    '....111.111.....',
    '....bbb.bbb.....',
    '....BBB.BBB.....',
  ], palette);
}

function heroIceTank(g: Phaser.GameObjects.Graphics, main: number): void {
  const dk = darken(main, 50);
  const lt = lighten(main, 50);
  const palette: Record<string, number> = {
    '1': main, '2': dk, '3': lt,
    's': SKIN, 'e': EYES, 'o': OUTLINE,
    'i': 0x88ddff, // ice crystal
    'I': 0xbbeeFF, // ice bright
    'd': METAL_DARK,
    'b': BOOT, 'B': BOOT_DARK,
  };
  drawGrid(g, [
    '................',
    '.....ddddd......',
    '....dIddIdd.....',
    '....ddddddd.....',
    '.....sssss......',
    '.....seess......',
    '.....sssss......',
    '...111111111....',
    '..i1111311111...',
    '..iI111111111...',
    '..i.12222211....',
    '....11111111....',
    '.....111.111....',
    '.....111.111....',
    '.....bbb.bbb....',
    '.....BBB.BBB....',
  ], palette);
}

// ═══════════════════════════════════════
// ENEMY SPRITES (16x16 grid → 32x32 tex)
// ═══════════════════════════════════════

function enemySlime(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 50);
  const lt = lighten(color, 50);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt,
    'e': 0xffffff, // eyes white
    'p': 0x222222, // pupils
    'h': lighten(color, 80), // highlight
  };
  drawGrid(g, [
    '................',
    '................',
    '................',
    '.......1........',
    '......111.......',
    '.....11h11......',
    '....111h111.....',
    '....1111111.....',
    '...111ep1e11....',
    '...111111p11....',
    '...111111111....',
    '...111221111....',
    '..11112221111...',
    '..11111111111...',
    '..22222222222...',
    '................',
  ], palette);
}

function enemyWolf(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 50);
  const lt = lighten(color, 40);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt,
    'e': 0xff4444, // red eyes
    'n': 0x333333, // nose
    't': darken(color, 30), // tail/ear tips
  };
  drawGrid(g, [
    '................',
    '..t..........t..',
    '..t1........1t..',
    '..11........11..',
    '..111111111111..',
    '..11e111111e11..',
    '..111111111111..',
    '...1111nn1111...',
    '...1111111111...',
    '....11111111....',
    '....11111111....',
    '...111111111....',
    '...11..11..1t...',
    '..211..11..12...',
    '..22...22..22...',
    '................',
  ], palette);
}

function enemyBat(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 50);
  const lt = lighten(color, 40);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt,
    'e': 0xff0000, // red eyes
    'w': darken(color, 20), // wing membrane
  };
  drawGrid(g, [
    '................',
    '..1.........1...',
    '..11.......11...',
    '.111..111..111..',
    '.1w1.11e11.1w1..',
    '.1ww111e111ww1..',
    '.1ww1111111ww1..',
    '..ww111n111ww...',
    '..w111111111w...',
    '...w1111111w....',
    '...w.11111.w....',
    '......111.......',
    '.......1........',
    '................',
    '................',
    '................',
  ], palette);
}

// ── Boss sprites (24x24 grid → 48x48 tex) ──

function bossGolem(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 60);
  const lt = lighten(color, 40);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt,
    'e': 0xffcc00, // glowing eyes
    'c': darken(color, 30), // cracks
    'r': 0x665544, // rock
  };
  drawGrid(g, [
    '........................',
    '........................',
    '........111111..........',
    '.......11111111.........',
    '......1111111111........',
    '......11e1111e11........',
    '......1111cc1111........',
    '......1111cc1111........',
    '.......11111111.........',
    '...1111111111111111.....',
    '..111111111111111111....',
    '..111111113311111111....',
    '..111111111111111111....',
    '..11111111cc11111111....',
    '...11111111111111111....',
    '....1111111111111111....',
    '.....111222222211.......',
    '.....111111111111.......',
    '......1111..1111........',
    '......1111..1111........',
    '......2222..2222........',
    '.....22222..22222.......',
    '........................',
    '........................',
  ], palette);
}

function bossDragon(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 50);
  const lt = lighten(color, 50);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt,
    'e': 0xffcc00, // eyes
    'h': 0xff6600, // horns
    'w': darken(color, 20), // wing membrane
    'f': 0xff4400, // fire breath hint
    't': darken(color, 40), // tail
  };
  drawGrid(g, [
    '..h...........h.........',
    '..h1.........1h.........',
    '..111.......111.........',
    '..1111111111111.........',
    '...111e1111e11..........',
    '...11111111111..........',
    '...1111ff11111..........',
    '....111111111...........',
    '.w..1111111111..........',
    '.ww.11111111111.........',
    '.www111131111111........',
    '.ww1111111111111........',
    '..w.1111111111111t......',
    '....11111111111111t.....',
    '.....111222111..11t.....',
    '.....111111111...tt.....',
    '......111..111..........',
    '......111..111..........',
    '......222..222..........',
    '.....2222..2222.........',
    '........................',
    '........................',
    '........................',
    '........................',
  ], palette);
}

// ═══════════════════════════════════════
// GEM TEXTURES (16x16 → 16x16 tex, 1px)
// ═══════════════════════════════════════

function gemDiamond(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 40);
  const lt = lighten(color, 60);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt, 'h': 0xffffff,
  };
  drawGrid(g, [
    '......1111......',
    '.....111111.....',
    '....11h11111....',
    '...111h111111...',
    '..1111h1111111..',
    '..1111h1111111..',
    '.11111h11111111.',
    '.111111111111111',
    '.111111111111111',
    '.11111111111112.',
    '..111111111122..',
    '..111111111122..',
    '...1111111122...',
    '....11111122....',
    '.....111122.....',
    '......1122......',
  ], palette, 1);
}

function gemHeart(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 40);
  const lt = lighten(color, 60);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt, 'h': 0xffffff,
  };
  drawGrid(g, [
    '................',
    '..1111..1111....',
    '.111111111111...',
    '.11h111111111...',
    '.11h111111111...',
    '.111111111111...',
    '..111111111111..',
    '..111111111112..',
    '...1111111112...',
    '...1111111112...',
    '....11111112....',
    '....11111122....',
    '.....111122.....',
    '......1122......',
    '.......12.......',
    '................',
  ], palette, 1);
}

// ═══════════════════════════════════════
// PUBLIC API
// ═══════════════════════════════════════

/** Generate all enhanced procedural sprite textures. */
export function generateAllSprites(scene: Phaser.Scene): void {
  generateHeroSprites(scene);
  generateEnemySprites(scene);
  generateEnhancedGemTextures(scene);
}

function generateHeroSprites(scene: Phaser.Scene): void {
  const heroSpecs: [string, (g: Phaser.GameObjects.Graphics, c: number) => void, number][] = [
    ['hero_0', heroWarrior, GEM_COLOR_HEX[GemColor.RED]],
    ['hero_1', heroTank, GEM_COLOR_HEX[GemColor.BLUE]],
    ['hero_2', heroRanger, GEM_COLOR_HEX[GemColor.GREEN]],
    ['hero_3', heroMage, GEM_COLOR_HEX[GemColor.YELLOW]],
    ['hero_4', heroAssassin, GEM_COLOR_HEX[GemColor.PURPLE]],
    ['hero_5', heroHealer, GEM_COLOR_HEX[GemColor.HEART]],
    ['hero_6', heroFireMage, 0xcc3300],
    ['hero_7', heroIceTank, 0x2288cc],
  ];

  for (const [key, drawFn, color] of heroSpecs) {
    const g = scene.add.graphics();
    drawFn(g, color);
    g.generateTexture(key, 32, 32);
    g.destroy();
  }
}

function generateEnemySprites(scene: Phaser.Scene): void {
  const enemySpecs: [string, (g: Phaser.GameObjects.Graphics, c: number) => void, number, number][] = [
    ['enemy_slime_green', enemySlime, GEM_COLOR_HEX[GemColor.GREEN], 32],
    ['enemy_slime_blue', enemySlime, GEM_COLOR_HEX[GemColor.BLUE], 32],
    ['enemy_wolf_red', enemyWolf, GEM_COLOR_HEX[GemColor.RED], 32],
    ['enemy_wolf_purple', enemyWolf, GEM_COLOR_HEX[GemColor.PURPLE], 32],
    ['enemy_wolf_gray', enemyWolf, 0x779977, 32],
    ['enemy_bat_purple', enemyBat, GEM_COLOR_HEX[GemColor.PURPLE], 32],
    ['enemy_golem_yellow', bossGolem, GEM_COLOR_HEX[GemColor.YELLOW], 48],
    ['enemy_dragon_red', bossDragon, GEM_COLOR_HEX[GemColor.RED], 48],
  ];

  for (const [key, drawFn, color, size] of enemySpecs) {
    const g = scene.add.graphics();
    drawFn(g, color);
    g.generateTexture(key, size, size);
    g.destroy();
  }

  // Also keep a generic fallback
  const g = scene.add.graphics();
  enemySlime(g, 0x888888);
  g.generateTexture('enemy_default', 32, 32);
  g.destroy();
}

function generateEnhancedGemTextures(scene: Phaser.Scene): void {
  const gemColors: [GemColor, string][] = [
    [GemColor.RED, 'gem_red'],
    [GemColor.BLUE, 'gem_blue'],
    [GemColor.GREEN, 'gem_green'],
    [GemColor.YELLOW, 'gem_yellow'],
    [GemColor.PURPLE, 'gem_purple'],
  ];

  for (const [colorEnum, key] of gemColors) {
    const g = scene.add.graphics();
    gemDiamond(g, GEM_COLOR_HEX[colorEnum]);
    g.generateTexture(key, 16, 16);
    g.destroy();
  }

  // Heart gem
  const g = scene.add.graphics();
  gemHeart(g, GEM_COLOR_HEX[GemColor.HEART]);
  g.generateTexture('gem_heart', 16, 16);
  g.destroy();
}
