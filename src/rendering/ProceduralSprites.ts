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

// ── Cat / Animal palette constants ──

const NOSE_PINK = 0xff9999;
const EYES_CAT = 0x222222;
const WHISKER = 0xcccccc;
const COLLAR = 0xcc4444;
const BELL = 0xffdd44;
const WHITE = 0xffffff;
// (PAWS reserved for future use)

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

// hero_0: 橘醬 Orange Tabby Warrior
function catOrange(g: Phaser.GameObjects.Graphics, _main: number): void {
  const fur = 0xe8a040;
  const stripe = darken(fur, 60);
  const belly = WHITE;
  const palette: Record<string, number> = {
    '1': fur, '2': stripe, 'w': belly,
    'e': EYES_CAT, 'n': NOSE_PINK, 'k': WHISKER,
    'c': COLLAR, 'b': BELL,
    's': 0xbbbbcc, // sword blade
    'h': 0x665544, // sword hilt
    't': darken(fur, 30), // tail
  };
  drawGrid(g, [
    '....1...........',
    '...121....1.....',
    '..1121...121....',
    '..111111111.....',
    '..1e1111e11.....',
    '..111n1111k.....',
    '..11www11.k.....',
    '...cccccc.......',
    '...cbwwbc.......',
    '..h1w1ww1.......',
    '..h.1ww11.......',
    '..s.111111......',
    '..s..11.11t.....',
    '.....11.11tt....',
    '.....11.11......',
    '................',
  ], palette);
}

// hero_1: 小藍 Russian Blue Tank
function catBlue(g: Phaser.GameObjects.Graphics, _main: number): void {
  const fur = 0x8899aa;
  const dk = darken(fur, 40);
  const palette: Record<string, number> = {
    '1': fur, '2': dk, 'w': lighten(fur, 50),
    'e': 0x44cc44, // bright green eyes
    'n': NOSE_PINK, 'k': WHISKER,
    'd': 0x5566aa, // shield face
    'D': 0x3344aa, // shield rim
    'c': COLLAR,
  };
  drawGrid(g, [
    '....1.....1.....',
    '...11.....11....',
    '..1111111111....',
    '..1111111111....',
    '..1e11111e11....',
    '..1111n1111k....',
    '..11wwww11.k....',
    '..cccccccc......',
    '.D111ww1111.....',
    '.Dd11ww1111.....',
    '.Dd1111111......',
    '.D.11111111.....',
    '....111.111.....',
    '....111.111.....',
    '....111.111.....',
    '................',
  ], palette);
}

// hero_2: 虎斑 American Shorthair Ranger
function catTabby(g: Phaser.GameObjects.Graphics, _main: number): void {
  const fur = 0x887766;
  const stripe = 0x332222;
  const palette: Record<string, number> = {
    '1': fur, '2': stripe, '3': lighten(fur, 30),
    'e': EYES_CAT, 'n': NOSE_PINK, 'k': WHISKER,
    'M': stripe, // M marking on forehead
    'w': 0x886644, // bow wood
    'a': 0xcccccc, // arrow/string
    't': darken(fur, 30),
  };
  drawGrid(g, [
    '....1.....1.....',
    '...121...121....',
    '..12M2121M21....',
    '..111111111.....',
    '..1e11111e11....',
    '..1111n1111k....',
    '..11133311.k....',
    '...1111111......',
    '.aw11131111.....',
    '.a.11111111.....',
    '.w.111111.......',
    '....1111111.....',
    '.....11.11t.....',
    '.....11.11tt....',
    '.....11.11......',
    '................',
  ], palette);
}

// hero_3: 布丁 Cream British Shorthair Mage
function catCream(g: Phaser.GameObjects.Graphics, _main: number): void {
  const fur = 0xf5e0a0;
  const dk = darken(fur, 40);
  const palette: Record<string, number> = {
    '1': fur, '2': dk, 'w': WHITE,
    'e': 0xcc8800, // amber eyes
    'n': NOSE_PINK, 'k': WHISKER,
    't': 0x886644, // staff wood
    'y': 0xff4488, // yarn ball orb
    'Y': 0xff88aa, // yarn highlight
  };
  drawGrid(g, [
    '....1.....1..yY.',
    '...111...111.Yy.',
    '..11111111111t..',
    '..11111111111t..',
    '..1e11111e11.t..',
    '..1111n1111k.t..',
    '..11www111.k.t..',
    '...11111111.t...',
    '..1111w1111t....',
    '...111w1111.....',
    '....111111......',
    '....1111111.....',
    '.....11.11......',
    '.....11.11......',
    '.....11.11......',
    '................',
  ], palette);
}

// hero_4: 小黑 Black Cat Assassin
function catBlack(g: Phaser.GameObjects.Graphics, _main: number): void {
  const fur = 0x332244;
  const hood = darken(fur, 30);
  const palette: Record<string, number> = {
    '1': fur, '2': hood, '3': lighten(fur, 30),
    'e': 0xffcc00, // golden yellow eyes
    'n': NOSE_PINK,
    'd': 0xccccdd, // dagger blade
    'h': 0x665555, // dagger hilt
    't': darken(fur, 20),
  };
  drawGrid(g, [
    '...21.....12....',
    '..221.....122...',
    '..211111111122..',
    '..2111111111....',
    '..1e11111e11....',
    '..1111n11111....',
    '..111111111.....',
    '...1111111......',
    '.h111131111h....',
    '.d.11111111d....',
    '.d.111111.d.....',
    '....1111111.....',
    '.....11.11t.....',
    '.....11.11tt....',
    '.....11.11......',
    '................',
  ], palette);
}

// hero_5: 雪球 White Persian Healer
function catWhite(g: Phaser.GameObjects.Graphics, _main: number): void {
  const fur = WHITE;
  const fluff = 0xeeeeff;
  const palette: Record<string, number> = {
    '1': fur, '2': fluff, 'f': 0xddddee,
    'e': 0x6699ff, // blue eyes
    'n': NOSE_PINK, 'k': WHISKER,
    't': 0xccaa77, // staff wood
    'x': 0xff4444, // healing cross
    'X': 0xff6666, // cross bright
  };
  drawGrid(g, [
    '...f1f...f1f.tX.',
    '..f1112.2111tXx.',
    '..f111111111.t..',
    '..21111111112t..',
    '..1e11111e11.t..',
    '..1111n1111k.t..',
    '..f11111f1.k.t..',
    '..f1111111f.t...',
    '...f111111ft....',
    '...f111111f.....',
    '....111111......',
    '....1111111.....',
    '.....11.11......',
    '.....11.11......',
    '.....11.11......',
    '................',
  ], palette);
}

// hero_6: 三花 Calico Mage
function catCalico(g: Phaser.GameObjects.Graphics, _main: number): void {
  const white = WHITE;
  const orange = 0xe89040;
  const black = 0x333333;
  const palette: Record<string, number> = {
    '1': white, 'o': orange, 'b': black,
    'e': EYES_CAT, 'n': NOSE_PINK, 'k': WHISKER,
    't': 0x884422, // fire staff
    'f': 0xff6600, // fire
    'F': 0xffaa00, // fire bright
  };
  drawGrid(g, [
    '...o1.....1..fF.',
    '..oo1b...b11Ff..',
    '..o11b1b1b11.t..',
    '..o1111111b1.t..',
    '..1e11111eb1.t..',
    '..1111n1111k.t..',
    '..11111111.k.t..',
    '...111o1111.t...',
    '...11o1o111t....',
    '...111o1111.....',
    '....111b11......',
    '....111b111.....',
    '.....11.11......',
    '.....11.11......',
    '.....11.11......',
    '................',
  ], palette);
}

// hero_7: 賓士 Tuxedo Tank
function catTuxedo(g: Phaser.GameObjects.Graphics, _main: number): void {
  const black = 0x222233;
  const white = WHITE;
  const palette: Record<string, number> = {
    '1': black, '2': darken(black, 20), 'w': white,
    'e': 0x44cc44, // green eyes
    'n': NOSE_PINK, 'k': WHISKER,
    'i': 0x88ddff, // ice shield face
    'I': 0xbbeeFF, // ice shield rim
  };
  drawGrid(g, [
    '....1.....1.....',
    '...11.....11....',
    '..1111w11111....',
    '..111www1111....',
    '..1ew111we11....',
    '..11w1n1w11k....',
    '..11www111.k....',
    '..1111w11111....',
    '.I111ww11111....',
    '.Ii11ww11111....',
    '.Ii111w111......',
    '.I.11111111.....',
    '....1w1.1w1.....',
    '....1w1.1w1.....',
    '....111.111.....',
    '................',
  ], palette);
}

// ═══════════════════════════════════════
// ENEMY SPRITES (16x16 grid → 32x32 tex)
// ═══════════════════════════════════════

// enemy_slime_green → 搗蛋兔 Green Rabbit
function enemyRabbit(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 50);
  const lt = lighten(color, 50);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt,
    'e': 0x222222, // dot eyes
    'n': NOSE_PINK,
    'w': WHITE, // belly
    'i': lighten(color, 80), // ear inner
  };
  drawGrid(g, [
    '....1i..1i......',
    '....1i..1i......',
    '....1i..1i......',
    '....1i..1i......',
    '....11..11......',
    '...1111111......',
    '..111111111.....',
    '..111e11e11.....',
    '..1111n1111.....',
    '..11wwwww11.....',
    '..111www111.....',
    '...1111111......',
    '...1111111.w....',
    '....11.11.......',
    '....22.22.......',
    '................',
  ], palette);
}

// enemy_slime_blue → 泡泡兔 Blue Lop-Eared Rabbit
function enemyLopRabbit(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 50);
  const lt = lighten(color, 50);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt,
    'e': 0x222222,
    'n': NOSE_PINK,
    'w': WHITE,
    'i': lighten(color, 80),
  };
  drawGrid(g, [
    '................',
    '................',
    '...1111111......',
    '..111111111.....',
    '..111e11e11.....',
    '..1111n1111.....',
    '..11wwwww11.....',
    '.i1.1www1.1i....',
    '.i1.11111.1i....',
    '.i1..111..1i....',
    '.11.......11....',
    '..1.......1.....',
    '....11.11.......',
    '....11.11..w....',
    '....22.22.......',
    '................',
  ], palette);
}

// enemy_wolf_red → 柴柴 Shiba Inu
function enemyShiba(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 50);
  const lt = lighten(color, 40);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt,
    'e': 0x222222,
    'n': 0x333333, // nose
    'w': WHITE, // face markings / cheeks
    't': darken(color, 30), // curled tail
  };
  drawGrid(g, [
    '................',
    '..1..........t..',
    '..11.......1tt..',
    '..111.....111...',
    '..1111www1111...',
    '..11ew111we1....',
    '..11w1n1w111....',
    '...1wwwww11.....',
    '...11111111.....',
    '...11111111.....',
    '....111111......',
    '....111111......',
    '...111..111.....',
    '...11....11.....',
    '...22....22.....',
    '................',
  ], palette);
}

// enemy_wolf_purple → 哈哈 Husky
function enemyHusky(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 50);
  const lt = lighten(color, 40);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt,
    'e': 0x6699ff, // blue eyes
    'n': 0x333333,
    'w': WHITE, // face mask bottom
    't': darken(color, 30),
  };
  drawGrid(g, [
    '................',
    '..1...........1.',
    '..11.........11.',
    '..111.......111.',
    '..111111111111..',
    '..11e11111e11...',
    '..1111n11111....',
    '...1wwwww111....',
    '...wwwwwww11....',
    '...11111111.....',
    '....111111......',
    '....111111......',
    '...111..111.t...',
    '...11....11.tt..',
    '...22....22.....',
    '................',
  ], palette);
}

// enemy_wolf_gray → 臭臉狗 French Bulldog
function enemyFrenchie(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 50);
  const lt = lighten(color, 40);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt,
    'e': 0x222222,
    'n': 0x333333,
    'w': WHITE,
    'r': darken(color, 20), // wrinkle lines
  };
  drawGrid(g, [
    '................',
    '................',
    '.11..........11.',
    '.111........111.',
    '.1111111111111..',
    '.11r111111r11...',
    '.11e111111e11...',
    '.111111111111...',
    '..1111nn1111....',
    '..111wwww111....',
    '..1111ww1111....',
    '...1111111......',
    '...1111111......',
    '....11..11......',
    '....22..22......',
    '................',
  ], palette);
}

// enemy_bat_purple → 飛鼠 Flying Squirrel
function enemyFlyingSquirrel(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 50);
  const lt = lighten(color, 40);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt,
    'e': 0x222222, // large cute eyes
    'E': WHITE, // eye highlight
    'n': NOSE_PINK,
    'w': darken(color, 20), // wing membrane
    't': darken(color, 10), // tail
  };
  drawGrid(g, [
    '................',
    '....11...11.....',
    '...1111.1111....',
    '...1111111111...',
    '...1eE111Ee1....',
    '...11111n111....',
    '...1111111111...',
    '..w111111111w...',
    '.ww.1111111.ww..',
    '.w..1111111..w..',
    '....1111111.....',
    '.....11111......',
    '.....11.11......',
    '.....11.11ttt...',
    '.........ttt....',
    '................',
  ], palette);
}

// ── Boss sprites (24x24 grid → 48x48 tex) ──

// enemy_golem_yellow → 卡皮王 Giant Capybara
function bossCapybara(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 60);
  const lt = lighten(color, 40);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt,
    'e': 0x222222, // eyes
    'n': 0x443333, // nose
    'g': 0xffdd00, // gold crown
    'G': 0xffaa00, // crown gem
    'w': WHITE,
    'r': darken(color, 30), // ears
  };
  drawGrid(g, [
    '........................',
    '........ggggg...........',
    '.......gGgGgGg..........',
    '.......ggggggg..........',
    '......r11111111r........',
    '.....11111111111........',
    '....1111111111111.......',
    '....111e11111e111.......',
    '....111111111111........',
    '....1111nnn11111........',
    '....111111111111........',
    '.....111www11111........',
    '.....1111111111.........',
    '....111111111111........',
    '...1111111111111........',
    '...1111111111111........',
    '...11111111111111.......',
    '...11111111111111.......',
    '....1111111111111.......',
    '.....111..111..11.......',
    '.....111..111..11.......',
    '.....222..222..22.......',
    '........................',
    '........................',
  ], palette);
}

// enemy_dragon_red → 柯基王 Giant Corgi
function bossCorgi(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 50);
  const lt = lighten(color, 50);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt,
    'e': 0x222222,
    'n': 0x333333,
    'w': WHITE,
    'p': 0xff8899, // tongue
    'c': 0xcc2222, // cape
    'C': 0xaa1111, // cape dark
  };
  drawGrid(g, [
    '........................',
    '....1.............1.....',
    '...111...........111....',
    '...1111.........1111....',
    '...111111111111111c.....',
    '...11w111111w1111cc.....',
    '...11we1111ew111ccc.....',
    '...111111n1111..Ccc.....',
    '....11111p111...Cc......',
    '....11wwwww11...Cc......',
    '.....111111111..C.......',
    '....1111111111111.......',
    '...111111111111111......',
    '...111111111111111......',
    '...1111111111111111.....',
    '...1111111111111111.....',
    '....21.21..21.21........',
    '....21.21..21.21........',
    '....ww.ww..ww.ww........',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
  ], palette);
}

// ═══════════════════════════════════════
// GEM TEXTURES (16x16 → 16x16 tex, 1px)
// ═══════════════════════════════════════

// Yarn ball shape: round with thread lines and a dangling strand
function gemYarnBall(g: Phaser.GameObjects.Graphics, color: number): void {
  const dk = darken(color, 40);
  const lt = lighten(color, 60);
  const palette: Record<string, number> = {
    '1': color, '2': dk, '3': lt, 'h': 0xffffff,
  };
  drawGrid(g, [
    '.......3........',
    '......31........',
    '.....111111.....',
    '....11h1111.....',
    '...111h11111....',
    '..1111h111111...',
    '..111111111111..',
    '..11111h111111..',
    '..1111h1h11111..',
    '..111h111h1112..',
    '..11h11111h112..',
    '...111111112....',
    '...1111111122...',
    '....11111122....',
    '.....111122.....',
    '......1122......',
  ], palette, 1);
}

// Heart gem with subtle thread line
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
    '.11h1111h1111...',
    '.11111h111111...',
    '..111111111111..',
    '..11111h111112..',
    '...11111h1112...',
    '...111111h112...',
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
    ['hero_0', catOrange, GEM_COLOR_HEX[GemColor.RED]],
    ['hero_1', catBlue, GEM_COLOR_HEX[GemColor.BLUE]],
    ['hero_2', catTabby, GEM_COLOR_HEX[GemColor.GREEN]],
    ['hero_3', catCream, GEM_COLOR_HEX[GemColor.YELLOW]],
    ['hero_4', catBlack, GEM_COLOR_HEX[GemColor.PURPLE]],
    ['hero_5', catWhite, GEM_COLOR_HEX[GemColor.HEART]],
    ['hero_6', catCalico, 0xcc3300],
    ['hero_7', catTuxedo, 0x2288cc],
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
    ['enemy_slime_green', enemyRabbit, GEM_COLOR_HEX[GemColor.GREEN], 32],
    ['enemy_slime_blue', enemyLopRabbit, GEM_COLOR_HEX[GemColor.BLUE], 32],
    ['enemy_wolf_red', enemyShiba, GEM_COLOR_HEX[GemColor.RED], 32],
    ['enemy_wolf_purple', enemyHusky, GEM_COLOR_HEX[GemColor.PURPLE], 32],
    ['enemy_wolf_gray', enemyFrenchie, 0x779977, 32],
    ['enemy_bat_purple', enemyFlyingSquirrel, GEM_COLOR_HEX[GemColor.PURPLE], 32],
    ['enemy_golem_yellow', bossCapybara, GEM_COLOR_HEX[GemColor.YELLOW], 48],
    ['enemy_dragon_red', bossCorgi, GEM_COLOR_HEX[GemColor.RED], 48],
  ];

  for (const [key, drawFn, color, size] of enemySpecs) {
    const g = scene.add.graphics();
    drawFn(g, color);
    g.generateTexture(key, size, size);
    g.destroy();
  }

  // Also keep a generic fallback
  const g = scene.add.graphics();
  enemyRabbit(g, 0x888888);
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
    gemYarnBall(g, GEM_COLOR_HEX[colorEnum]);
    g.generateTexture(key, 16, 16);
    g.destroy();
  }

  // Heart gem
  const g = scene.add.graphics();
  gemHeart(g, GEM_COLOR_HEX[GemColor.HEART]);
  g.generateTexture('gem_heart', 16, 16);
  g.destroy();
}
