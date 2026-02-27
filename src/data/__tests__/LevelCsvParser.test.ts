import { describe, it, expect, vi } from 'vitest';
import { parseLevelCsv } from '../LevelCsvParser';

const HEADER = 'id,name,zone,timeLimitSec,diagonalMode,goldReward,expReward,suggestedLevel,wave1,wave2,wave3,wave4';

describe('LevelCsvParser', () => {
  it('parses a single level row correctly', () => {
    const csv = `${HEADER}
1,Slime Forest,village,60,false,100,50,1,slime_green:2,slime_green:1|slime_blue:1,,`;
    const levels = parseLevelCsv(csv);

    expect(levels).toHaveLength(1);
    expect(levels[0].id).toBe(1);
    expect(levels[0].name).toBe('Slime Forest');
    expect(levels[0].zone).toBe('village');
    expect(levels[0].timeLimitSec).toBe(60);
    expect(levels[0].diagonalMode).toBeUndefined(); // false → undefined
    expect(levels[0].goldReward).toBe(100);
    expect(levels[0].expReward).toBe(50);
    expect(levels[0].suggestedLevel).toBe(1);
    expect(levels[0].waves).toHaveLength(2);
  });

  it('parses wave enemies with correct counts', () => {
    const csv = `${HEADER}
1,Test,village,60,false,100,50,1,slime_green:3,wolf_red:1|slime_blue:2,,`;
    const levels = parseLevelCsv(csv);
    const wave1 = levels[0].waves[0];
    const wave2 = levels[0].waves[1];

    expect(wave1.enemies).toHaveLength(3); // 3 green slimes
    expect(wave1.enemies[0].id).toBe('slime_green');
    expect(wave2.enemies).toHaveLength(3); // 1 wolf + 2 slimes
    expect(wave2.enemies[0].id).toBe('wolf_red');
    expect(wave2.enemies[1].id).toBe('slime_blue');
  });

  it('handles diagonalMode=true', () => {
    const csv = `${HEADER}
10,Temple,village,100,true,320,200,7,wolf_red:2,wolf_purple:1,,`;
    const levels = parseLevelCsv(csv);
    expect(levels[0].diagonalMode).toBe(true);
  });

  it('skips empty wave columns', () => {
    const csv = `${HEADER}
1,Test,village,60,false,100,50,1,slime_green:2,,,`;
    const levels = parseLevelCsv(csv);
    expect(levels[0].waves).toHaveLength(1);
  });

  it('parses 12 rows of CSV correctly', () => {
    const rows = [
      HEADER,
      '1,Slime Forest,village,60,false,100,50,1,slime_green:2,slime_green:1|slime_blue:1,,',
      '2,Mushroom Path,village,60,false,120,60,1,slime_green:2|slime_blue:1,slime_blue:2,,',
      '3,Riverside Camp,village,70,false,140,70,2,slime_blue:2,wolf_gray:1,,',
      '4,Old Bridge,village,70,false,160,80,2,wolf_gray:1|slime_green:1,wolf_gray:2,,',
      '5,Dark Hollow,village,80,false,180,100,3,wolf_gray:2,slime_blue:1|wolf_gray:1,bat_purple:2,',
      '6,Bandit Outpost,village,80,false,200,120,4,wolf_gray:2|slime_blue:1,bat_purple:2,wolf_red:1,',
      '7,Wolf Den,village,90,false,220,140,5,wolf_red:1|wolf_gray:1,wolf_purple:1|slime_blue:1,golem_yellow:1,',
      '8,Cursed Ruins,village,90,false,250,160,5,bat_purple:2|slime_blue:1,wolf_purple:1|wolf_red:1,golem_yellow:1,',
      '9,Haunted Grove,village,100,false,280,180,6,wolf_purple:2,bat_purple:2|wolf_gray:1,wolf_red:2,',
      '10,Ancient Temple,village,100,true,320,200,7,wolf_red:2|bat_purple:1,wolf_purple:2|slime_blue:2,golem_yellow:1,',
      '11,Volcanic Path,village,110,true,360,220,8,wolf_red:2|wolf_purple:1,bat_purple:2|wolf_red:1,golem_yellow:1,dragon_red:1',
      '12,Dragon Peak,village,120,true,400,250,9,wolf_red:2,wolf_purple:1|bat_purple:2,dragon_red:1,',
    ];
    const levels = parseLevelCsv(rows.join('\n'));
    expect(levels).toHaveLength(12);
    expect(levels[0].id).toBe(1);
    expect(levels[11].id).toBe(12);
    expect(levels[11].name).toBe('Dragon Peak');
    expect(levels[11].diagonalMode).toBe(true);
    expect(levels[11].goldReward).toBe(400);
  });

  it('warns about unknown enemy IDs', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const csv = `${HEADER}
1,Test,village,60,false,100,50,1,unknown_monster:1,,,`;
    const levels = parseLevelCsv(csv);
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('unknown_monster'));
    // Level still parsed but with empty waves → no level added
    expect(levels).toHaveLength(0);
    warnSpy.mockRestore();
  });

  it('returns empty array for empty CSV', () => {
    expect(parseLevelCsv('')).toHaveLength(0);
    expect(parseLevelCsv(HEADER)).toHaveLength(0);
  });
});
