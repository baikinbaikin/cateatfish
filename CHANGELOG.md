# Changelog

## [0.14.1] - 2026-03-01
### Added
- 已配對寶石持續視覺標記：chain timer 期間 matched 寶石半透明 (alpha 0.45) + 縮小脈衝動畫
- 棋盤邊框動態狀態指示：可操作(亮綠脈衝) / 連鎖中(跟隨計時條綠→黃→紅) / 不可操作(暗灰)

### Fixed
- 修復連鎖消除動畫衝突：配對脈衝 tween 與消除/高亮 tween 同時作用導致畫面抖動
- 消除前清除 sprite 所有既有 tween（含配對脈衝、炸彈脈衝），確保 scale→0 動畫平滑
- 高亮前重設 sprite alpha 為 1，修復配對寶石閃爍不可見問題
- 新填充寶石立即設 alpha=0，防止掉落動畫前的 1-frame 閃現

### Changed
- window 全域變數 (phaserGame、__audioManager) 限定 DEV 模式，production build 不暴露
- Vite production build 關閉 sourcemap，防止原始碼洩露

## [0.14.0] - 2026-03-01
### Added
- 新手教學系統：首次進入 Level 1 時自動觸發 3 步驟互動教學
- Step 1：引導玩家選取並滑動交換寶石（限定交換 + 高亮提示 + 箭頭動畫）
- Step 2：說明三顆同色消除配對機制（全屏說明 + 點擊繼續）
- Step 3：教學連鎖計時器機制（5 秒內繼續配對 = 連鎖加倍傷害）
- 跳過按鈕：全程可見，允許跳過教學
- 預設棋盤注入：確保教學步驟產生正確的消除結果
- `tutorialCompleted` 存檔欄位 + migration 支援
- TutorialBoard 單元測試（棋盤注入驗證）
- Tutorial E2E 測試 4 項（觸發/不觸發/跳過/完整流程）

## [0.13.0] - 2026-03-01
### Fixed
- E2E 測試 11 項修復（pause×5、star-rating×3、aoe×1、bomb×1、boss×1），全 37 項通過
- pause/star-rating 導航座標錯誤：START_BTN 改為底部導航 NAV_BATTLE + LEVEL_1_BTN 座標校正
- pause/star-rating 存檔格式過舊（v0.6.0）：更新為 v0.13.0 含 selectedPartyIds、heroInstances、musicVolume、sfxVolume
- aoe/bomb/boss 測試 BattleScene 就緒假陽性：getGamePhase() 加入 scene.isActive() 檢查，避免未啟動的 scene 返回預設 'PLAYER'
- 所有戰鬥測試新增 waitForBattleReady() 輪詢（isActive + battleManager 存在 + phase=PLAYER）
- bomb-gem 測試先將敵人 HP 設為 99999，防止 5-match 傷害殺死敵人導致 wave 推進/結束

## [0.13.0] - 2026-02-28
### Added
- E2E 全關卡自動通關測試系統（`e2e/full-playthrough.spec.ts`）
- Greedy Solver Bot：瀏覽器內掃描 7x7 棋盤所有合法交換，選配對數最多的執行，英雄顏色優先加分
- BattleLogger 戰鬥日誌：棋盤文字網格、交換記錄、英雄/敵人狀態、波次轉場、關卡結算
- 安全網機制：第 15 回合弱化敵人(HP=1)、每 10 回合英雄回滿血、每關上限 25 回合
- Chain Timer 加速（5000ms→500ms）縮短測試時間
- 導航工具：存檔注入（8 英雄 Lv.10 + 全關解鎖）、關卡選擇、結算處理、錯誤回復
- Playwright config 新增 `playthrough` project（15 分鐘 timeout，獨立於一般 E2E 測試）

### Changed
- 遊戲主題全面改造：從泛用奇幻 RPG 轉型為「喵咪配對樂」貓咪冒險風格
- 8 位英雄重新設定為貓咪品種：橘醬(橘貓)、小藍(俄藍)、虎斑(美短)、布丁(英短)、小黑(黑貓)、雪球(波斯)、三花(三花貓)、賓士(賓士貓)
- 8 種敵人改為可愛動物：搗蛋兔、泡泡兔、柴柴、哈哈(哈士奇)、臭臉狗(法鬥)、飛鼠(鼯鼠)、卡皮王(水豚Boss)、柯基王(柯基Boss)
- 全部像素圖重繪：貓咪英雄含品種特徵(耳型/花紋/眼色) + 動物敵人(兔/犬/水豚/鼯鼠)
- 寶石外觀改為毛線球：圓形 + 弧線紋路 + 線頭 + 高光；心形寶石加毛線紋路
- 貨幣顯示從「金幣」改為「魚乾」（全場景統一：TopBar/關卡選擇/結算/英雄詳情/升級）
- 遊戲標題：配對之地 → 喵咪配對樂，副標：像素三消 RPG → 貓咪冒險三消
- 主城導航列：英雄→夥伴、戰鬥→冒險、商城→商店、任務→每日
- 商店文案：中世紀商城 → 喵咪商店，即將在未來更新中推出 → 即將開放喵！
- 隊伍相關文案：我的隊伍→我的貓隊、編成隊伍→選擇夥伴、名單→貓咪名單
- 職業名稱可愛化：戰士→勇士貓、法師→魔法貓、坦克→守護貓、治療→治療貓、遊俠→獵手貓、遊牧→浪浪貓
- 關卡選擇：選擇關卡→選擇路線，通關提示加「喵」
- 12 關卡改名為貓咪冒險場景：後院草坪、街角花園、河邊步道、舊橋底下、暗巷探險、魚市場、狗狗公園、廢棄倉庫、月光森林、貓咪神社、山丘小徑、屋頂決戰
- 載入畫面：載入中... → 載入中喵...
- 戰鬥文案：狂暴化！→ 狂暴化喵！、有英雄陣亡 → 有夥伴陣亡
- 升級成功文案加「喵」：升級成功！→ 升級成功喵！
- SFX 可愛化：tile_swap 音調提高(1000→1500Hz)、tile_match 改純鈴聲(2500-3000Hz)、combo_hit 改 triangle 波(660Hz+)、hero_attack 改上升 sine(400→600Hz)、enemy_hit 更柔(150Hz/70ms)、enemy_defeat 改軟「噗」聲、button_click 雙音階(800+1000Hz)、timer_warning 改 triangle(1200Hz)
- BGM 可愛化：全面改用 triangle 波 + 五聲音階(C D E G A) + 更跳躍節奏
- 治療特效粉色化：綠色→粉色(0xff99cc) 治療粒子/光環
- 敵人死亡粒子新增十字(+)形狀
- 寶石消除粒子新增細長「線頭」形狀（模擬毛線散開）
- MainMenuScene 裝飾寶石從色塊改為毛線球 sprite

## [0.12.0] - 2026-02-28
### Added
- 程式化像素角色系統 (ProceduralSprites.ts)：8 英雄 + 8 敵人 + 6 寶石精緻像素圖
- 英雄像素圖：戰士/坦克/法師/遊俠/治療/刺客/火法/冰盾，各含武器/裝備特徵
- 敵人像素圖：史萊姆(2)、狼(3)、蝙蝠(1)、Boss 岩石魔像(48x48)、Boss 火龍(48x48)
- 寶石紋理：菱形切面寶石(5色) + 心形寶石，含高光與陰影
- 攻擊拋射物系統 (BattleVFX.ts)：彩色光球飛行 + 拖尾粒子 + 衝擊閃光
- AoE 拋射物分裂動畫：首個命中後分裂飛向其餘敵人
- 畫面震動：普通/暴擊/AoE/Boss 攻擊/敵人死亡各有不同震動強度
- 敵人受擊閃白 + 衝擊粒子爆散
- 敵人死亡增強：白閃 → 震動 → 膨脹消散 + 彩色粒子爆發(14顆)
- 治療特效：綠色粒子上飄 + 圓形光環擴散
- 英雄受擊紅閃覆蓋特效
- 敵人閒置浮動動畫 (y ±2px 往復)
- Boss 狂暴衝擊波 + 紅色粒子爆發動畫
- 波次轉場動畫：「第 X/Y 波」文字彈入 + 水平光帶掃過
- Combo 光帶 (≥3)、旋轉光點 (≥5)、彩虹文字 (≥7)
- 寶石消除增強：白色閃光 + 粒子數增至10 + 重力效果
- 炸彈爆炸衝擊波環 + 粒子加倍特效
- 暴擊傷害數字彈跳縮放效果

### Changed
- HeroBattleRenderer：Rectangle → Sprite，使用程式化英雄紋理
- EnemyRenderer：Rectangle → Sprite，使用程式化敵人紋理 (enemy_{defId})
- BattleEnemy 新增 `defId` 欄位，對應敵人定義 ID 的紋理 key
- BootScene：統一使用 generateAllSprites() 取代舊版紋理生成
- TeamSelectScene：隊伍槽 + 名單卡使用英雄 Sprite
- HeroDetailScene：角色頭像使用 Sprite 2x 放大 (64x64)
- MainCityScene：隊伍預覽使用英雄 Sprite，裝飾寶石使用寶石 Sprite
- DamageNumber：描邊加粗 (strokeThickness: 4)

## [0.11.0] - 2026-02-28
### Added
- L/T 型配對範圍攻擊 (AoE)：L 型或 T 型配對時，對應英雄攻擊命中所有存活敵人
- AttackResult 新增 `isAoE` 欄位，BattleScene 顯示 "AOE!" 橙色浮動文字
- 炸彈寶石系統：5 連配對消除後，在配對中心生成炸彈寶石（脈衝光暈視覺）
- 炸彈寶石引爆：炸彈被包含在配對中時，摧毀周圍 3×3 區域所有寶石
- 炸彈鏈爆：引爆範圍內的另一顆炸彈會連鎖引爆
- TileData 新增 `special?: 'bomb'` 欄位
- Boss 狂暴機制：Boss HP 低於 50% 時進入狂暴（攻擊力 ×1.5、倒數計時 -1）
- Boss 範圍攻擊：Boss 攻擊時，主目標 100% 傷害 + 隨機隊友 50% 傷害
- BattleEnemy 新增 `enraged` 欄位，EnemyRenderer 狂暴紅色 tint + 震動動畫
- BattleScene 監聽 `bossEnrage` 事件，顯示 "ENRAGED!" 紅色浮動文字
- 單元測試新增：BattleManager AoE(5)、BossMechanics(7)、BombGem(9)
- E2E 測試新增：aoe-attack.spec.ts、boss-mechanics.spec.ts、bomb-gem.spec.ts

### Changed
- Board.resolveChain() 新增 `initialMatches` 參數，支援炸彈生成邏輯
- BattleScene.animateHeroAttacks() 重構，AoE 攻擊同時命中所有敵人
- BattleScene.onChainTimerExpired() 傳遞 pendingMatches 至 resolveChain

## [0.10.0] - 2026-02-28
### Added
- 英雄升級系統：等級(1~10)、EXP 累積、金幣消耗升級
- HeroInstanceData 持久化資料結構 + scaledAttack/scaledHp 公式
- HeroRarity 列舉（Common/Uncommon/Rare/Epic/Legendary）+ HeroClass 列舉（Warrior/Mage/Tank/Healer/Ranger/Nomad）
- RARITY_MULTIPLIER 稀有度乘數（影響升級金幣消耗）
- GameState 新增方法：getHeroInstance、addExpToParty、levelUpHero、spendGold
- SaveManager migration：自動補充 heroInstances 預設值
- CSV 關卡資料管線：`data/levels.csv` + `LevelCsvParser.ts` 解析器
- 關卡從 3 關擴充至 12 關（起始村莊 zone）
- 新增敵人：wolf_gray（灰狼）、bat_purple（暗蝠）
- LevelDef 擴充：zone、goldReward、expReward、suggestedLevel 欄位
- HeroDetailScene 英雄詳情場景：等級/屬性/EXP 條/升級按鈕/稀有度/職業顯示
- BattleResultScene 新增 EXP 獎勵顯示（"+X EXP"）
- LevelSelectScene 12 關捲動支援（pointer drag 垂直捲動 + 遮罩）
- LevelSelectScene 顯示每關金幣獎勵、EXP 獎勵、建議等級
- MainCityScene 隊伍預覽新增 "Lv.X" 等級顯示
- TeamSelectScene 名單卡新增 "Lv.X" + 「詳情」按鈕導向 HeroDetailScene
- 戰鬥中使用 scaledAttack/scaledHp 計算實際英雄屬性
- 單元測試新增：HeroInstance(18)、LevelCsvParser(7)、GameState(11)、HeroDatabase(2)
- E2E 測試新增：hero-leveling.spec.ts（4 項）

### Changed
- HeroDef 欄位重新命名：`hp` → `baseHp`、`attack` → `baseAttack`
- 8 位英雄皆指派 rarity 與 heroClass
- BattleResultScene 金幣獎勵改讀 CSV goldReward（取代 levelId × 50）
- LevelDatabase 改為 CSV 匯入 + parseLevelCsv()
- MainCityScene 關卡進度改為摘要顯示（通關數/總星數 + 最近關卡）
- 既有單元測試更新 baseHp/baseAttack 欄位名

## [0.9.0] - 2026-02-28
### Added
- 主城場景 MainCityScene 取代 MainMenuScene，作為遊戲中央樞紐
- Zone A: 頂部狀態列（金幣顯示 + 音效切換按鈕）
- Zone B: 標題區（MATCH LAND + 裝飾寶石 sine-wave 動畫 + 版本號）
- Zone C1: 隊伍預覽（5 格英雄色塊 + 隊長技名稱 + 「編輯 >」連結）
- Zone C2: 關卡進度（星級 + 關名 + 鎖定狀態 + 總星數統計）
- Zone C3: Medieval Marketplace 佔位區（Coming in future updates）
- Zone D: 底部導航列（英雄 / 戰鬥 / 商城 / 任務 四按鈕）
- 「商城」「任務」按鈕 → Coming Soon toast（1500ms alpha tween）
- Playwright E2E 測試 4 項（啟動無錯誤、英雄→隊伍→返回、戰鬥→關卡→返回、商城/任務 toast）

### Changed
- BootScene 導向 MainCityScene（原 MainMenuScene）
- BattleResultScene CONTINUE → MainCityScene（原 LevelSelectScene）
- LevelSelectScene 返回 → MainCityScene（原 MainMenuScene），文字改為「< 返回」
- TeamSelectScene 預設 returnScene → MainCityScene（原 MainMenuScene）
- 場景註冊列表：MainCityScene 取代 MainMenuScene
- E2E 測試座標更新（team-select.spec.ts、audio.spec.ts 配合底部導航列位置）

## [0.8.0] - 2026-02-28
### Added
- 隊伍編成 UI：TeamSelectScene 完整場景（5 槽位 + 8 英雄名單 + 隊長徽章 + 確認/返回）
- 5 位新英雄：雷光(YELLOW)、夜影(PURPLE)、月華(HEART)、焱狂(RED)、冰盾(BLUE)，共 8 位
- 新增 LeaderSkill 類型：`healBoost`（治療量乘數）、`hpBoost`（開局 HP 乘數）
- `getHeroDef()` 英雄查詢 helper 函式
- GameState `selectedPartyIds` 欄位 + getter/setter（隊伍全域共用、持久保存）
- SaveManager migration：舊存檔自動從 heroIds 取前 5 位填充 selectedPartyIds
- MainMenuScene [TEAM] 按鈕（START 上方，進入隊伍編成）
- LevelSelectScene TEAM > 按鈕（header 右側）+ 隊伍預覽文字
- HeroBattleRenderer 動態間距：1~3 人 spacing=100、4~5 人 spacing=70
- BootScene 支援 8 位英雄佔位紋理生成
- BattleManager constructor 處理 hpBoost 隊長技（開局全隊 maxHp/hp 乘數加成）
- BattleManager resolveMatches 處理 healBoost 隊長技（治療量乘數加成）
- HeroDatabase 單元測試 6 項（8 筆資料、ID 唯一、getHeroDef 正確/不存在、所有英雄有隊長技）
- BattleManager 單元測試擴充 5 項（hpBoost、healBoost、5 人隊伍、類型不互影響）
- Playwright E2E 測試 4 項（MainMenu/LevelSelect 入口、英雄加入/移除持久化、戰鬥使用已選隊伍）

### Changed
- MAX_PARTY_SIZE 從 3 提升至 5
- 既有英雄更名：Blaze→赤炎、Aqua→碧浪、Thorn→蒼棘
- BattleScene 改用 GameState.selectedPartyIds 載入英雄（取代 HERO_DATABASE 全載）

### Fixed
- TeamSelectScene 場景重入黑屏：每次 create() 清空 slotDisplays/rosterCards 避免引用已銷毀物件

## [0.7.0] - 2026-02-27
### Added
- 音效/音樂系統：Web Audio API 程式合成（零外部素材檔案）
- AudioManager 全域單例：管理 BGM/SFX 播放、音量控制、靜音切換
- SynthEngine 合成引擎：playNote、scheduleMelody、8 種 SFX 合成函式
- 4 首 BGM 曲目：menu（C 大調民謠風）、battle（A 小調緊湊節奏）、victory（上行琶音）、defeat（下行小調）
- 8 種 SFX：tile_swap、tile_match、combo_hit、hero_attack、enemy_hit、enemy_defeat、button_click、timer_warning
- 全場景 BGM 整合：主選單/關卡選擇（menu）、戰鬥（battle）、結算（victory/defeat）
- BattleScene 完整 SFX 觸發：交換、配對、連擊、英雄攻擊、敵人受擊、敵人擊敗、計時器警告
- 暫停選單新增 Music [ON]/[OFF] 和 SFX [ON]/[OFF] 切換按鈕
- 主選單右上角音量切換按鈕（🔊/🔇）
- GameState 新增 musicVolume/sfxVolume 欄位 + 存檔 migration
- iOS AudioContext 首次觸控解鎖（pointerdown/touchstart）
- 暫停時 BGM 自動暫停、恢復時 BGM 繼續
- SynthEngine 單元測試 15 項 + AudioManager 單元測試 13 項
- Playwright E2E 測試 3 項（全場景無錯誤、AudioContext 解鎖、音量 toggle 持久化）

### Changed
- PauseOverlay 面板高度從 160 擴大至 240，容納音量控制按鈕
- RESUME/EXIT 按鈕位置下移配合新版面

## [0.6.5] - 2026-02-27
### Added
- 星級評分條件：依據通關時間與全員存活動態計算 1~3 星（取代硬編碼 3 星）
- `calculateStars()` 純函式（1★ = 通關、2★ = 限時內通關、3★ = 限時內全員存活通關）
- `LevelDef.timeLimitSec` 每關時間門檻（L1=60s、L2=90s、L3=120s）
- `BattleScene` 戰鬥用時追蹤（`battleElapsedMs`），暫停時不計時
- `BattleResultScene` 動態星級顯示 ★/☆ 混合字串 + 通關時間 `mm:ss` + 存活狀態文字
- 勝利時傳遞 `elapsedMs` + `allAlive` 指標至結算場景
- StarRating 單元測試 8 項（邊界條件、超時、全員存活、時間門檻 0s）
- Playwright E2E 測試 3 項（3★ 快速通關、英雄陣亡 ≤2★、結算畫面時間顯示）

## [0.6.4] - 2026-02-27
### Added
- 暫停功能：手動暫停按鈕（⏸）+ 自動暫停（App 進入背景時）
- PauseOverlay 暫停覆蓋層 UI（半透明遮罩 + PAUSED 標題 + RESUME/EXIT 按鈕）
- ChainTimer pause/resume 方法，暫停期間計時器凍結
- visibilitychange + blur 事件監聽，自動觸發暫停
- pendingPause 延遲暫停機制（RESOLVING/ENEMY 階段結束後才進入暫停）
- ChainTimer 單元測試 8 項（pause/resume 狀態轉換、計時凍結、邊界情況）
- Playwright E2E 測試 6 項（暫停按鈕、恢復、退出、計時器凍結、自動暫停、延遲暫停）

### Changed
- BattleScene 左上角按鈕從 `< EXIT` 改為 `⏸` 暫停按鈕（退出功能移至暫停選單）

## [0.6.3] - 2026-02-27
### Added
- Heart 寶石治療視覺回饋：消除 3+ 顆 HEART 寶石後顯示綠色 `+N` 治療數字
- "HEAL!" 粉色浮動文字（與 HEART 寶石同色 #ff69b4）
- 英雄 sprite 綠色 tint 閃爍動畫（治療時）
- HeroBattleRenderer.getHeroPosition() + animateHeal() 方法
- HealthBar.flash() 閃爍方法
- DamageNumber 新增 isHeal 選項（+ 前綴、綠色 #2ecc71、18px）

### Changed
- BattleManager.resolveMatches() 回傳型別從 `AttackResult[]` 改為 `ResolveResult { attacks, heal }`
- BattleScene 接收 ResolveResult 並在攻擊動畫後播放治療動畫

### Added (Tests)
- BattleManager 單元測試 3 項（HEART ≥3 治療、HEART <3 不治療、治療不超過 maxHp）
- Playwright E2E 測試：注入 HEART 棋盤 + 截圖驗證治療視覺效果

## [0.6.2] - 2026-02-27
### Added
- 暴擊機制：5% 基礎暴擊率、1.5x 暴擊傷害倍率
- 暴擊視覺效果：黃色 "CRITICAL!" 浮動文字 + 傷害數字加 "!" 後綴
- 隊長技能系統：隊伍第一位英雄的技能自動生效
- 隊長技能資料：Blaze 火焰之怒 (RED +20%)、Aqua 水流護佑 (全隊 +10%)、Thorn 自然共鳴 (GREEN +25%)
- 戰鬥開始時顯示隊長技能名稱（1.5 秒淡出）
- HeroDef 擴充 critRate / critMultiplier / LeaderSkill 介面
- BattleManager.getLeaderBonus() 隊長加成計算
- DamageCalculator 單元測試 4 項（暴擊倍率、隊長加成、複合計算、無暴擊判定）
- BattleManager 單元測試 4 項（Math.random mock 暴擊觸發/不觸發、Blaze/Aqua 隊長加成）
- Playwright E2E 測試：隊長技能顯示 + 注入棋盤觸發攻擊動畫驗證
- window.phaserGame 暴露遊戲實例供 E2E 測試存取

## [0.6.1] - 2026-02-27
### Added
- 對角線模式（Diagonal Mode）：部分關卡支援 8 方向交換寶石
- SwapValidator / Board 支援 `diagonal` 參數，允許斜向鄰接與交換
- BattleScene 8 方向滑動偵測（atan2 角度切分 8 扇區）
- 對角線模式啟用時敵人 HP/ATK ×1.2 維持平衡
- Level 3 (Dragon Peak) 設為 diagonalMode
- 對角線鄰接單元測試 3 項
- 對角線模式邏輯層整合測試 6 項（swap→match→chain 完整流程 + 敵人加乘驗證）
- Playwright E2E 測試 5 項（Level 3 斜向滑動、Level 1 四方向限制、多方向連續操作）
- Playwright 截圖走訪測試 2 項（含 localStorage 預注入解鎖全關卡）
- TODO_Features.md 功能待辦清單（規格書 vs 實作比對）

### Fixed
- E2E 測試 Phaser canvas 點擊改用 `page.mouse.click()` 修正座標對應問題
- 連鎖計時器期間 L/T 形跨 matched/unmatched 邊界的配對偵測
- MatchDetector 新增 `includeMatched` 選項，正確偵測擴展配對

## [0.6.0] - 2026-02-27
### Added
- ObjectPool 物件池避免 GC 卡頓
- 寶石消除粒子效果（顏色化碎片散射）
- 屬性克制視覺提示（"SUPER EFFECTIVE!" 文字動畫）
- 場景轉場淡入淡出動畫（300ms）

### Changed
- 版本號更新至 0.6.0

## [0.5.0] - 2026-02-27
### Added
- BootScene 載入進度條 + 存檔讀取 + 淡入淡出
- MainMenuScene 標題動畫 + 裝飾寶石動效
- LevelSelectScene 關卡鎖定/星級/波次 + 金幣顯示
- BattleResultScene 勝利/失敗結算 + 星級 + 金幣獎勵 + 重試
- GameState 全域狀態管理 (金幣、解鎖進度、星級)
- SaveManager localStorage 讀寫
- 場景流程: Boot → Menu → LevelSelect → Battle → Result → LevelSelect
- 關卡解鎖邏輯

## [0.4.0] - 2026-02-27
### Added
- ElementSystem 紅>綠>藍>紅 + 黃↔紫 屬性克制
- DamageCalculator 完整傷害公式
- BattleManager 回合狀態機 (INIT→PLAYER→RESOLVE→ATTACK→ENEMY→CHECK)
- EnemyAI 倒數攻擊邏輯
- WaveManager 波次管理
- EnemyRenderer + HeroBattleRenderer 戰鬥渲染器
- HealthBar, CountdownBadge, DamageNumber, PixelButton UI 元件
- 3 英雄 + 6 敵人 + 3 測試關卡

## [0.3.0] - 2026-02-27
### Added
- BoardRenderer 棋盤渲染 (Board → Phaser Sprite)
- GemAnimator swap/highlight/destroy/drop/fill 動畫
- 觸控輸入: 點擊選取 + 滑動交換
- ChainTimer 5 秒限時連鎖整合
- TimerBar 底部計時條 (綠→黃→紅)
- ComboDisplay Combo 文字彈出

## [0.2.0] - 2026-02-27
### Added
- Tile 寶石資料結構
- Board 7x7 棋盤（無預存配對初始化、交換、洗牌）
- MatchDetector 3+ 配對偵測 + L/T 分類
- BoardFiller 重力掉落 + 新寶石填充
- SwapValidator 4 方向鄰接驗證
- ComboTracker Combo 倍率計算
- ChainTimer 限時連鎖控制器
- Vitest 單元測試 40 項

## [0.1.0] - 2026-02-27
### Added
- 初始化 Phaser 3 + Vite + TypeScript 專案骨架
- 像素完美渲染設定 (360x640 內部解析度, pixelArt + roundPixels)
- 基礎目錄結構 (scenes/, match3/, battle/, rendering/, ui/, utils/, data/)
- Stub 場景
- 全域常數定義 + EventBus + MathUtils
- 佔位圖素生成
- 版本號顯示於遊戲畫面左下角
