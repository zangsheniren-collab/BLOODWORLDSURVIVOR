
(()=>{"use strict";
const $=id=>document.getElementById(id);
const canvas=$("game");let ctx=canvas.getContext("2d",{alpha:false});
const summonSpriteAtlas=new Image();summonSpriteAtlas.src="summon-sprites.png";
const storySpriteImages={
 maruti:new Image(),marutiHurt:new Image(),nitro:new Image(),nitroConcerned:new Image(),
 marutiPortrait:new Image(),marutiHurtPortrait:new Image(),nitroPortrait:new Image(),nitroConcernedPortrait:new Image()
};
storySpriteImages.maruti.src="story-maruti-sprite.png";
storySpriteImages.nitro.src="story-nitro-sprite.png";
storySpriteImages.marutiPortrait.src="story-maruti-portrait.png";
storySpriteImages.marutiHurtPortrait.src="story-maruti-hurt.png";
storySpriteImages.nitroPortrait.src="story-nitro-portrait.png";
storySpriteImages.nitroConcernedPortrait.src="story-nitro-concerned.png";
const summonEvolvedSpriteAtlas=new Image();summonEvolvedSpriteAtlas.src="summon-evolved-sprites.png";
const ui={stageSelect:$("stageSelect"),stageShop:$("stageShop"),menu:$("menu"),level:$("levelup"),bossReward:$("bossReward"),pause:$("pause"),result:$("result"),book:$("book"),enemyBook:$("enemyBook"),help:$("help"),settings:$("settings"),hud:$("hud"),joystick:$("joystick"),skill:$("skillBtn"),skillLabel:$("skillLabel"),mobileTip:$("mobileTip"),toast:$("toast"),peek:$("abilityPeek"),combo:$("comboHud")};
const BGM_PREFERENCE_KEY="bw_bgm_preference_v1";
const VALID_BGM_PREFERENCES=new Set(["auto","theme","menu","garden","ruins","industrial","battle","boss","bossFinal","nightmare","sanctuary","arcade","victory","defeat","storyMaruti","storyNitro"]);
let preferredBgm="auto";
try{const saved=localStorage.getItem(BGM_PREFERENCE_KEY);if(VALID_BGM_PREFERENCES.has(saved))preferredBgm=saved}catch(e){}
function syncBgmPreferenceControls(){["soundBgmPreviewSelect","collectionBgmSelect"].forEach(id=>{const el=$(id);if(el)el.value=preferredBgm})}
function applyBgmPreference(value){
 const next=VALID_BGM_PREFERENCES.has(value)?value:"auto";preferredBgm=next;
 try{localStorage.setItem(BGM_PREFERENCE_KEY,next)}catch(e){console.warn("BGM preference could not be saved",e)}
 syncBgmPreferenceControls();
 if(next==="auto"){if(state==="playing")updateAdaptiveBgm();else window.BWSound?.playBgm?.("menu",{fade:850})}
 else window.BWSound?.playBgm?.(next,{fade:850});
 sfx("ui");toast(next==="auto"?"BGMをエリア連動に設定しました":"BGMを設定しました");
}

// ============================================================
 // MODULE 01 / CHARACTER DATA
 // キャラクター設定はこのブロックだけを編集すれば調整可能。
const CHARACTERS=window.BW_GAME_DATA.characters;
let selected="suzune",mode="survival",state="menu",W=540,H=960,dpr=1;
const STAGE_MAX=10,STAGE_BOSS_AT=600,STAGE_SAVE_KEY="bw_stage_campaign_v1";
const STAGE_SHOP_ITEMS=[
 {id:"blood_forge",name:"血晶破城兵装",icon:"⚔",cost:1,desc:"次ステージ限定。攻撃力を5倍にする。",hint:"火力を極限まで引き上げる。"},
 {id:"aegis_core",name:"血盟の守護核",icon:"⬡",cost:1,desc:"次ステージ開始時にシールドを3枚獲得。",hint:"3回分の被弾を無効化する。"},
 {id:"vitality_ampoule",name:"生命濃縮アンプル",icon:"✚",cost:2,desc:"次ステージ開始時、最大HPを50%増加しHPを全回復。",hint:"一度きりの緊急補給。"},
 {id:"overdrive_cell",name:"過負荷セル",icon:"⚡",cost:2,desc:"次ステージ限定。攻撃間隔を35%短縮。",hint:"連射速度を大きく高める。"},
 {id:"blood_reservoir",name:"血液貯蔵槽",icon:"♜",cost:1,desc:"次ステージ開始時、最大血液量を50%増やし全回復。",hint:"固有スキルを多く発動できる。"},
 {id:"ability_seed",name:"異能の種子",icon:"✧",cost:2,desc:"次ステージ開始時、選択キャラが使える能力を1つランダム獲得。",hint:"新たな能力を最初から所持する。"},
 {id:"predator_mark",name:"捕食者の標",icon:"☠",cost:2,desc:"次ステージ限定。攻撃力を30%上昇させる。",hint:"狩るための血印を刻む。"},
 {id:"swift_greaves",name:"疾風の脚甲",icon:"➤",cost:2,desc:"次ステージ限定。移動速度を22%上昇させる。",hint:"敵の包囲を抜けやすくする。"},
 {id:"red_vitality",name:"紅血の心臓片",icon:"♥",cost:2,desc:"次ステージ開始時、最大HPを30%増加して全回復。",hint:"生存力を底上げする。"},
 {id:"xp_lens",name:"経験結晶レンズ",icon:"◇",cost:3,desc:"次ステージ限定。敵撃破で得る経験値を35%増加させる。",hint:"成長速度を引き上げる。"},
 {id:"magnet_beacon",name:"血晶誘導灯",icon:"◎",cost:2,desc:"次ステージ限定。経験値・血液結晶の吸引範囲を大きく広げる。",hint:"回収の手間を減らす。"},
 {id:"summon_contract",name:"眷属召喚契約",icon:"✥",cost:4,desc:"次ステージ開始時、召喚能力を1つ確定で獲得する。",hint:"召喚の力を確実に呼び寄せる。"},
 {id:"blood_surge",name:"血脈加速器",icon:"ϟ",cost:3,desc:"次ステージ限定。攻撃間隔をさらに15%短縮し、血液最大量を20%増加。",hint:"攻勢とスキル運用を両立する。"}
];
let stageCampaign={stage:1,cleared:0,unlockedStage:1,points:0,inventory:[],bought:[],shopOpen:false,carry:null,character:null,completed:false};
function readStageCampaign(){try{const d=JSON.parse(localStorage.getItem(STAGE_SAVE_KEY)||"null");if(d&&typeof d==="object"){const cleared=Math.max(0,Math.min(STAGE_MAX,Number(d.cleared)||0));return {...stageCampaign,...d,stage:Math.max(1,Math.min(STAGE_MAX,Number(d.stage)||1)),cleared,unlockedStage:Math.max(1,Math.min(STAGE_MAX,Number(d.unlockedStage)||Math.min(STAGE_MAX,cleared+1))),points:Math.max(0,Number(d.points)||0),inventory:Array.isArray(d.inventory)?d.inventory:[],bought:Array.isArray(d.bought)?d.bought:[]}}}catch(e){}return {...stageCampaign,inventory:[],bought:[]}}
stageCampaign=readStageCampaign();if(stageCampaign.character)selected=stageCampaign.character;
window.currentDifficulty="standard";
const DIFFICULTY_PRESETS={
 easy:{label:"EASY",enemyHp:.78,enemyDamage:.76,enemySpeed:.92,bossHp:.82,bossDamage:.80,bossCooldown:1.16,spawnInterval:1.16,xp:1.05},
 standard:{label:"STANDARD",enemyHp:1,enemyDamage:1,enemySpeed:1,bossHp:1,bossDamage:1,bossCooldown:1,spawnInterval:1,xp:1},
 hard:{label:"HARD",enemyHp:1.28,enemyDamage:1.22,enemySpeed:1.08,bossHp:1.28,bossDamage:1.22,bossCooldown:.92,spawnInterval:.92,xp:1.12},
 nightmare:{label:"NIGHTMARE",enemyHp:1.68,enemyDamage:1.52,enemySpeed:1.16,bossHp:1.72,bossDamage:1.52,bossCooldown:.82,spawnInterval:.82,xp:1.28}
};
function getDifficultyConfig(){return DIFFICULTY_PRESETS[window.currentDifficulty]||DIFFICULTY_PRESETS.standard}
let player=null,enemies=[],bullets=[],enemyShots=[],particles=[],vfx=[],gems=[],stageItems=[],fields=[],floats=[],decor=[];
const STORY_PROGRESS_KEY="bw_story_progress_v1";
let storyProgress={chapter1Complete:false,arkBackEntranceUnlocked:false,nitroRewardClaimed:false};
try{const savedStory=JSON.parse(localStorage.getItem(STORY_PROGRESS_KEY)||"null");if(savedStory&&typeof savedStory==="object")storyProgress={...storyProgress,...savedStory}}catch(e){}
let storyRun=null,storyDialogueLines=[],storyDialogueIndex=0,storyDialogueDone=null;
function saveStoryProgress(){try{localStorage.setItem(STORY_PROGRESS_KEY,JSON.stringify(storyProgress))}catch(e){console.warn("Story progress could not be saved",e)}}
// Static pixel-terrain cache. The map is drawn once per camera patch and reused,
// keeping the classic tile-art look without loading large background images.
let terrainCache=null,terrainCacheKey="";
let last=0,elapsed=0,spawnTimer=0,killCount=0,bossKillCount=0,level=1,xp=0,xpNeed=18,skillTimer=0,attackTimer=0;
let bossNextAt=600,bossSpawnCount=0,bossHazards=[],bossRewardOwned={},bossRewardLock=false;
let pulseTimer=2,orbitTimer=.6,droneTimer=1,stormTimer=1.8,shake=0,flash=0,stage=1,pendingLevels=0,loopToken=0,levelChoiceLock=false,itemSpawnTimer=8,attackBuffTimer=0,pendingAbilityChoices=0,stageBossSpawned=false;
let cameraX=0,cameraY=0,WORLD_W=1620,WORLD_H=2880,biomeName="OLD TOWN";

let joy={x:0,y:0},joyActive=false,keys={},pointerId=null;
let inputLastActive=0,attackSequence=0,lastAimTarget=null,targetLockStacks=0,diagnosticFrames=0,diagnosticErrors=0;
let enemyGraceTimer=0,settingsReturnTo="menu",layoutEditActive=false,layoutDrag=null;
let specialTimers={meteor:3.5,stormFan:4.5,seekerSwarm:5.5,arcCannon:3.0,pulseMissile:4.0,seismicWave:2.8};
let advancedAbilityTimers={},summonOrbitAngles={},summonEntities=[],fusionTimers={},rareLevelItemSpawned=false,elementalProcTimers={},elementalGlobalProcTimer=0,fusionGlobalTimer=0;
const SUMMON_ABILITY_IDS=["summonWisp","summonHound","summonGolem","summonCrow","summonKnight","summonMimic"];
let fusionSummonCinematicPlayed=false;
let consumedAbilityIdsThisRun=new Set(),projectileStyleCursor=0;
let beamEffects=[],lightningEffects=[];
let upgrades={},abilityLevels={},activeCombos={},abilityAcquisitionOrder=[],soundMuted=false,audioCtx=null,sfxLast={};
let bookTab="all",bookSearchText="",bookElementFilter="all",bookTypeFilter="all",bookRarityFilter="all",bookPage=0,enemyBookTab="all",bestRecords={},discoveredEnemyIds={};
let deckElementFilter="all",deckTypeFilter="all",deckRarityFilter="all",deckPage=0;
const BOOK_PAGE_SIZE=60,DECK_PAGE_SIZE=72;
const ENEMY_CODEX_KEY="bw_enemy_codex_v1";
try{const saved=JSON.parse(localStorage.getItem(ENEMY_CODEX_KEY)||"{}");if(saved&&typeof saved==="object"&&!Array.isArray(saved))discoveredEnemyIds=saved}catch(e){discoveredEnemyIds={}}
let abilityFxLast={},abilityFxCursor={attack:0,onHit:0,periodic:0,skill:0,defense:0,movement:0,pickup:0,kill:0},comboFxLast={},movementFxTimer=0,passiveFxTimer=0;
try{bestRecords=JSON.parse(localStorage.getItem("bw_survival_records_v09")||"{}")}catch(e){bestRecords={}}
const TITLE_TIER_DEFS=[
 {id:"all",label:"すべて"},{id:"beginner",label:"初級"},{id:"intermediate",label:"中級"},{id:"advanced",label:"上級"},{id:"expert",label:"超級"},{id:"extreme",label:"極級"}
];
let titleTierTab="all";
const TITLE_DEFS=[
 {id:"first_run",tier:"beginner",name:"血戦の幕開け",desc:"初めての出撃を終えた証。",hint:"まずは一度、戦場から帰還しよう。",test:m=>m.runs>=1},
 {id:"crystal_hunter",tier:"beginner",name:"血晶の狩人",desc:"数多の敵を倒した者に贈られる称号。",hint:"累計100体の敵を撃破する。",test:m=>m.kills>=100},
 {id:"survivor",tier:"beginner",name:"夜を越える者",desc:"長い夜を生き抜いた生存者の称号。",hint:"1回の出撃で5分以上生存する。",test:m=>m.bestSurvival>=300},
 {id:"first_blood",tier:"beginner",name:"初血の証",desc:"戦場で最初の50体を仕留めた証。",hint:"累計50体の敵を撃破する。",test:m=>m.kills>=50},
 {id:"field_regular",tier:"beginner",name:"戦場の常連",desc:"何度も戦場へ戻った者の証。",hint:"累計5回出撃する。",test:m=>m.runs>=5},
 {id:"supply_user",tier:"beginner",name:"補給市場の客",desc:"補給品の価値を知る者の称号。",hint:"ショップで補給品を1回購入する。",test:m=>m.shopPurchases>=1},
 {id:"defender",tier:"intermediate",name:"祈京の守り手",desc:"祈京の10分間を守り抜いた証。",hint:"TIME SURVIVALをクリアする。",test:m=>m.survivalClears>=1},
 {id:"boss_hunter",tier:"intermediate",name:"大物喰らい",desc:"初めてボスを討伐した者の称号。",hint:"ボスを1体討伐する。",test:m=>m.bosses>=1},
 {id:"massacre",tier:"intermediate",name:"百鬼殺し",desc:"圧倒的な撃破数を記録した証。",hint:"累計500体の敵を撃破する。",test:m=>m.kills>=500},
 {id:"blood_runner",tier:"intermediate",name:"血路を拓く者",desc:"幾度も包囲を突破した生存者。",hint:"累計10分以上生存する。",test:m=>m.bestSurvival>=600},
 {id:"summon_apprentice",tier:"intermediate",name:"新米召喚士",desc:"初めて眷属を従えた者の称号。",hint:"召喚能力を所持して出撃を終える。",test:m=>m.summonRuns>=1},
 {id:"level_25",tier:"intermediate",name:"血脈の成長者",desc:"異能を育て上げた者の証。",hint:"累計最高到達レベル25に到達する。",test:m=>m.highestLevel>=25},
 {id:"awakener",tier:"advanced",name:"異能の覚醒者",desc:"能力の限界を突破した証。",hint:"能力を1つRANK 5まで進化させる。",test:m=>m.evolutions>=1},
 {id:"resonator",tier:"advanced",name:"共鳴する才能",desc:"能力同士の真価を引き出した者の称号。",hint:"特殊コンボを1回発動する。",test:m=>m.combos>=1},
 {id:"boss_slayer",tier:"advanced",name:"狩猟王",desc:"幾度もの死闘を制した熟練者の称号。",hint:"累計5体のボスを討伐する。",test:m=>m.bosses>=5},
 {id:"limit_breaker",tier:"advanced",name:"限界のその先へ",desc:"複数の能力を極限まで進化させた証。",hint:"能力を累計5回RANK 5まで進化させる。",test:m=>m.evolutions>=5},
 {id:"hard_survivor",tier:"advanced",name:"修羅場の生還者",desc:"強敵がひしめく戦場を制した者。",hint:"HARD以上で1回勝利する。",test:m=>m.hardClears>=1},
 {id:"summon_commander",tier:"advanced",name:"眷属軍の指揮官",desc:"召喚の力を何度も戦場へ連れ出した証。",hint:"召喚能力を所持して5回出撃を終える。",test:m=>m.summonRuns>=5},
 {id:"fusion_bearer",tier:"advanced",name:"五重契約の担い手",desc:"最上位の召喚合成を成立させた証。",hint:"万魔統皇を所持して出撃を終える。",test:m=>m.fusionRuns>=1},
 {id:"thousand_hunt",tier:"expert",name:"千骸の掃討者",desc:"戦場の大群を圧倒した者の称号。",hint:"累計2,000体の敵を撃破する。",test:m=>m.kills>=2000},
 {id:"boss_breaker",tier:"expert",name:"王殺し",desc:"幾多の支配者を打ち倒した証。",hint:"累計15体のボスを討伐する。",test:m=>m.bosses>=15},
 {id:"nightmare_clear",tier:"expert",name:"悪夢を越えし者",desc:"最悪の脅威を退けた生存者。",hint:"NIGHTMAREで1回勝利する。",test:m=>m.nightmareClears>=1},
 {id:"endless_veteran",tier:"expert",name:"終わらぬ夜の熟練者",desc:"終わりのない戦場で長く生き残った証。",hint:"ENDLESSで30分以上生存する。",test:m=>m.endlessBest>=1800},
 {id:"evolution_master",tier:"expert",name:"進化の求道者",desc:"能力を幾度も限界まで育てた者。",hint:"能力を累計10回RANK 5まで進化させる。",test:m=>m.evolutions>=10},
 {id:"bloodworld_reaper",tier:"extreme",name:"血界の死神",desc:"膨大な敵を刈り取った伝説の称号。",hint:"累計5,000体の敵を撃破する。",test:m=>m.kills>=5000},
 {id:"calamity_slayer",tier:"extreme",name:"災厄を喰らう者",desc:"数十体のボスを討伐した怪物。",hint:"累計40体のボスを討伐する。",test:m=>m.bosses>=40},
 {id:"nightmare_conqueror",tier:"extreme",name:"悪夢の征服者",desc:"悪夢の戦場を幾度も制覇した証。",hint:"NIGHTMAREで5回勝利する。",test:m=>m.nightmareClears>=5},
 {id:"summon_ascendant",tier:"extreme",name:"万魔を統べる者",desc:"五体合成の力を幾度も顕現させた証。",hint:"万魔統皇を所持して5回出撃を終える。",test:m=>m.fusionRuns>=5},
 {id:"level_75",tier:"extreme",name:"限界災域の到達者",desc:"常識外れの成長を遂げた存在。",hint:"累計最高到達レベル75に到達する。",test:m=>m.highestLevel>=75}
];
let lifetimeStats={runs:0,kills:0,bosses:0,bestSurvival:0,survivalClears:0,evolutions:0,combos:0,hardClears:0,nightmareClears:0,endlessBest:0,highestLevel:1,summonRuns:0,fusionRuns:0,shopPurchases:0};
let unlockedTitles={},equippedTitleId="first_run",newTitlesThisRun=[];
try{const stored=JSON.parse(localStorage.getItem("bw_survival_lifetime_v1")||"{}");if(stored&&typeof stored==="object"&&!Array.isArray(stored))lifetimeStats={...lifetimeStats,...stored}}catch(e){}
try{const stored=JSON.parse(localStorage.getItem("bw_survival_titles_v1")||"{}");if(stored&&typeof stored==="object"&&!Array.isArray(stored))unlockedTitles=stored}catch(e){unlockedTitles={}}
try{equippedTitleId=localStorage.getItem("bw_survival_equipped_title_v1")||"first_run"}catch(e){}
function persistMeta(){
 try{
  localStorage.setItem("bw_survival_lifetime_v1",JSON.stringify(lifetimeStats));
  localStorage.setItem("bw_survival_titles_v1",JSON.stringify(unlockedTitles));
  localStorage.setItem("bw_survival_equipped_title_v1",equippedTitleId);
 }catch(e){console.warn("Unable to save title collection",e)}
}
function equippedTitle(){return TITLE_DEFS.find(t=>t.id===equippedTitleId&&unlockedTitles[t.id])||TITLE_DEFS.find(t=>unlockedTitles[t.id])||null}
function renderTitleCollection(){
 const list=$("titleList");if(!list)return;
 const count=TITLE_DEFS.filter(t=>unlockedTitles[t.id]).length;
 const tier=TITLE_TIER_DEFS.find(t=>t.id===titleTierTab)||TITLE_TIER_DEFS[0];
 const filtered=titleTierTab==="all"?TITLE_DEFS:TITLE_DEFS.filter(t=>t.tier===titleTierTab);
 $("titleSummary").textContent=`獲得済み ${count} / ${TITLE_DEFS.length}　｜　${tier.label}：${filtered.filter(t=>unlockedTitles[t.id]).length} / ${filtered.length}　｜　端末内に保存`;
 const equipped=equippedTitle();
 $("equippedTitleSummary").textContent=equipped?`装備中：${equipped.name} ／ ${TITLE_TIER_DEFS.find(t=>t.id===equipped.tier)?.label||""}`:"装備中：なし（称号を獲得すると装備できる）";
 document.querySelectorAll("[data-title-tier]").forEach(b=>b.classList.toggle("active",b.dataset.titleTier===titleTierTab));
 list.innerHTML=filtered.map(t=>{
  const got=!!unlockedTitles[t.id],isEquipped=got&&equippedTitleId===t.id,tierLabel=TITLE_TIER_DEFS.find(x=>x.id===t.tier)?.label||"称号";
  return `<div class="title-card ${got?"unlocked":"locked"}" data-tier="${t.tier}"><span class="title-rank">${tierLabel}</span><b>${got?t.name:"？？？"}</b><small>${got?t.desc:t.hint}</small><span class="title-status">${isEquipped?"EQUIPPED":got?"UNLOCKED":"LOCKED"}</span><button class="title-equip" data-title-id="${t.id}" ${!got||isEquipped?"disabled":""}>${isEquipped?"装備中":got?"この称号を装備":"未獲得"}</button></div>`;
 }).join("");
 $("titleCountMenu").textContent=`${count} / ${TITLE_DEFS.length}`;
}
function evaluateTitleUnlocks(){
 const fresh=[];
 for(const title of TITLE_DEFS){if(!unlockedTitles[title.id]&&title.test(lifetimeStats)){unlockedTitles[title.id]=true;fresh.push(title)}}
 if(!equippedTitleId||!unlockedTitles[equippedTitleId]){const first=TITLE_DEFS.find(t=>unlockedTitles[t.id]);equippedTitleId=first?first.id:"first_run"}
 if(fresh.length)persistMeta();
 return fresh;
}
$("titleTierTabs").addEventListener("click",e=>{const b=e.target.closest("[data-title-tier]");if(!b)return;titleTierTab=b.dataset.titleTier;renderTitleCollection();sfx("ui")});
function returnToNavigationScreen(target){
 show(ui.book,false);show(ui.enemyBook,false);show(ui.help,false);show(ui.settings,false);show($("titles"),false);show($("gacha"),false);show($("deckScreen"),false);show($("equipmentScreen"),false);
 if(target==="pause"){show($("homeCategoryScreen"),false);show(ui.pause,true);show($("pauseBtn"),false)}
 else if(target==="menu"){show($("homeCategoryScreen"),false);show(ui.menu,true)}
 else if(target==="homeCategory"){show(ui.menu,true);show($("homeCategoryScreen"),true)}
 else if(target==="settings"){show(ui.menu,false);show($("homeCategoryScreen"),false);show(ui.settings,true)}
 else if(target==="resume"){show($("homeCategoryScreen"),false);resumeGame()}
 // stageSelect / stageShop remain visible underneath collection screens and are restored as-is.
}
function openTitleCollection(fromPause=false){
 let back=fromPause?"pause":getHomeReturnTarget();
 if(state==="playing"){pauseGame();back="pause"}
 else if(state==="paused")back="pause";
 titleTierTab="all";renderTitleCollection();$("titles").dataset.return=back;
 if(back==="pause")show(ui.pause,false);
 show($("titles"),true);
}
$("titlesBtn").onclick=()=>{sfx("ui");openTitleCollection(false)};
$("pauseTitlesBtn").onclick=()=>{sfx("ui");openTitleCollection(true)};
$("titlesClose").onclick=()=>{const back=$("titles").dataset.return||"menu";returnToNavigationScreen(back);sfx("ui")};
$("titleList").addEventListener("click",e=>{
  const btn=e.target.closest("[data-title-id]");if(!btn)return;
  const id=btn.dataset.titleId;if(!unlockedTitles[id])return;
  equippedTitleId=id;persistMeta();renderTitleCollection();updateProfile();sfx("upgrade");toast(`称号装備：${TITLE_DEFS.find(t=>t.id===id).name}`);
});
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function syncGameplayControlsVisibility(){
 const overlayOpen=[...document.querySelectorAll(".overlay")].some(el=>!el.classList.contains("hidden"));
 const visible=state==="playing"&&!overlayOpen;
 ["joystick","skillBtn","skillLabel","abilityPeek","pauseBtn","mobileTip"].forEach(id=>{const el=$(id);if(el)el.classList.toggle("hidden",!visible&&!layoutEditActive)})
}
function show(el,on=true){if(el)el.classList.toggle("hidden",!on);if(el&&el.classList.contains("overlay"))syncGameplayControlsVisibility()}
const CONTROL_SETTINGS_KEY="bw_control_settings_v1";
const CONTROL_DEFAULTS=Object.freeze({joystickSize:116,positions:{}});
let controlSettings={joystickSize:116,positions:{}};
try{
 const saved=JSON.parse(localStorage.getItem(CONTROL_SETTINGS_KEY)||"null");
 if(saved&&typeof saved==="object")controlSettings={joystickSize:Math.max(80,Math.min(190,Number(saved.joystickSize)||116)),positions:saved.positions&&typeof saved.positions==="object"?saved.positions:{}};
}catch(e){controlSettings={joystickSize:116,positions:{}}}
function saveControlSettings(){
 try{localStorage.setItem(CONTROL_SETTINGS_KEY,JSON.stringify(controlSettings))}catch(e){console.warn("Control settings could not be saved",e)}
}
function controlElementMap(){return {joystick:$("joystick"),skillBtn:$("skillBtn"),abilityPeek:$("abilityPeek"),pauseBtn:$("pauseBtn")}}
function applyControlSettings(){
 const joyEl=$("joystick"),stickEl=$("stick");
 if(joyEl){joyEl.style.width=`${controlSettings.joystickSize}px`;joyEl.style.height=`${controlSettings.joystickSize}px`}
 if(stickEl){const knob=Math.round(controlSettings.joystickSize*.38);stickEl.style.width=`${knob}px`;stickEl.style.height=`${knob}px`}
 const els=controlElementMap();
 for(const [id,el] of Object.entries(els)){
  if(!el)continue;
  const pos=controlSettings.positions?.[id];
  if(pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.y)){
   el.classList.add("custom-layout-position");el.style.left=`${clamp(pos.x,0,100)}%`;el.style.top=`${clamp(pos.y,0,100)}%`;
  }else{
   el.classList.remove("custom-layout-position");
   for(const key of ["position","left","top","right","bottom"])el.style.removeProperty(key);
  }
 }
 syncSkillLabelPosition();
 const range=$("joystickSizeRange"),value=$("joystickSizeValue");
 if(range)range.value=String(controlSettings.joystickSize);
 if(value)value.textContent=`${controlSettings.joystickSize} px`;
}
function syncSkillLabelPosition(){
 const skill=$("skillBtn"),label=$("skillLabel");if(!skill||!label)return;
 const pos=controlSettings.positions?.skillBtn;
 if(pos&&skill.classList.contains("custom-layout-position")){
  const r=skill.getBoundingClientRect();label.style.position="fixed";label.style.left=`${r.left+(r.width-label.offsetWidth)/2}px`;label.style.top=`${Math.max(4,r.top-21)}px`;label.style.right="auto";label.style.bottom="auto";
 }else{for(const key of ["position","left","top","right","bottom"])label.style.removeProperty(key)}
}
const GAMEPLAY_SETTINGS_KEY="bw_gameplay_settings_v1";
let gameplaySettings={autoSkill:false,autoLevelChoice:false};
try{const saved=JSON.parse(localStorage.getItem(GAMEPLAY_SETTINGS_KEY)||"null");if(saved&&typeof saved==="object")gameplaySettings={autoSkill:!!saved.autoSkill,autoLevelChoice:!!saved.autoLevelChoice}}catch(e){gameplaySettings={autoSkill:false,autoLevelChoice:false}}
let levelAutoTimeout=null,levelAutoInterval=null;
function saveGameplaySettings(){try{localStorage.setItem(GAMEPLAY_SETTINGS_KEY,JSON.stringify(gameplaySettings))}catch(e){console.warn("Gameplay settings could not be saved",e)}applyGameplaySettings()}
function applyGameplaySettings(){const skill=$("autoSkillToggle"),autoLevel=$("autoLevelToggle");if(skill)skill.checked=!!gameplaySettings.autoSkill;if(autoLevel)autoLevel.checked=!!gameplaySettings.autoLevelChoice}
function clearLevelAutoTimer(){if(levelAutoTimeout!==null)clearTimeout(levelAutoTimeout);if(levelAutoInterval!==null)clearInterval(levelAutoInterval);levelAutoTimeout=null;levelAutoInterval=null;const el=$("levelAutoCountdown");if(el)el.textContent=""}
function startLevelAutoTimer(){clearLevelAutoTimer();if(!gameplaySettings.autoLevelChoice||state!=="level")return;const label=$("levelAutoCountdown"),deadline=Date.now()+10000;const update=()=>{const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));if(label)label.textContent=`${left}秒後に先頭の能力を自動選択します`};update();levelAutoInterval=setInterval(update,250);levelAutoTimeout=setTimeout(()=>{clearLevelAutoTimer();if(state!=="level"||!levelChoiceLock)return;const first=$("upgradeChoices")?.querySelector(".upgrade-card");if(first&&!first.disabled)first.click()},10000)}
function toast(message){ui.toast.textContent=message;ui.toast.classList.add("show");clearTimeout(toast._t);toast._t=setTimeout(()=>ui.toast.classList.remove("show"),1350)}
function mmss(seconds){return `${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(Math.floor(seconds%60)).padStart(2,"0")}`}
function resize(){
 const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
 const oldWorldW=WORLD_W,oldWorldH=WORLD_H;
 const portrait=r.height>r.width*1.02;W=portrait?540:960;H=portrait?960:640;
 WORLD_W=W*WORLD_CONFIG.columns;WORLD_H=H*WORLD_CONFIG.rows;
 terrainCache=null;terrainCacheKey="";
 dpr=Math.min(window.innerWidth<700?1.0:1.35,window.devicePixelRatio||1);
 canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);
 ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);

 if(player&&oldWorldW&&oldWorldH){
  player.x=clamp(player.x/oldWorldW*WORLD_W,player.r,WORLD_W-player.r);
  player.y=clamp(player.y/oldWorldH*WORLD_H,player.r,WORLD_H-player.r);
  cameraX=clamp(player.x-W/2,0,WORLD_W-W);
  cameraY=clamp(player.y-H/2,0,WORLD_H-H);
 }
 syncSkillLabelPosition();draw();
}
window.addEventListener("resize",resize,{passive:true});
window.addEventListener("orientationchange",()=>setTimeout(resize,180));
function initAudio(){
 try{
  if(window.BWSound){audioCtx=window.BWSound.init();window.BWSound.unlock();soundMuted=window.BWSound.getMuted();return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!audioCtx)audioCtx=new AC();
  if(audioCtx.state==="suspended")audioCtx.resume().catch(()=>{});
 }catch(err){console.warn("Audio unavailable; gameplay continues without sound",err);audioCtx=null}
}
function tone(freq,duration=.09,wave="sine",volume=.035,offset=0,endFreq=null){
 if(!audioCtx||soundMuted)return;
 const t=audioCtx.currentTime+offset,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=wave;o.frequency.setValueAtTime(Math.max(30,freq),t);
 if(endFreq)o.frequency.exponentialRampToValueAtTime(Math.max(30,endFreq),t+duration);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(window.BWSound?.getSfxDestination?.()||audioCtx.destination);o.start(t);o.stop(t+duration+.02)
}
function sfx(type){
 if(!audioCtx||soundMuted)return;
 const now=audioCtx.currentTime,cd={shot:.24,hit:.28,kill:.22,xp:.28,damage:.42};if(cd[type]&&now-(sfxLast[type]||0)<cd[type])return;sfxLast[type]=now;
 const soundMap={ui:"ui",start:"start",shot:"shot",hit:"hit",kill:"kill",xp:"xp",level:"level",upgrade:"upgrade",item:"item",final:"final",combo:"combo",skillLeaf:"skillLeaf",skillLightning:"skillLightning",damage:"damage",wave:"wave",pause:"pause",resume:"resume"};
 if(window.BWSound?.play){window.BWSound.play(soundMap[type]||type,{volume:type==="shot"?.42:type==="hit"?.34:type==="xp"?.46:1});return;}
 const seq=(notes,wave="sine",vol=.03,step=.06)=>notes.forEach((n,i)=>tone(n,.12,wave,vol,i*step,n*1.05));
 switch(type){
  case "ui":tone(520,.05,"triangle",.022,0,760);break;
  case "start":seq([392,523,659,784],"triangle",.035,.075);break;
  case "shot":if(selected==="suzune")tone(720,.06,"triangle",.012,0,470);else{tone(1150,.045,"sawtooth",.014,0,420);tone(1600,.035,"sine",.009,.015,780)}break;
  case "hit":tone(180,.035,"square",.009,0,120);break;
  case "kill":tone(430,.065,"triangle",.018,0,690);break;
  case "xp":tone(780,.07,"sine",.022,0,1060);break;
  case "level":seq([523,659,784,1046],"triangle",.035,.09);break;
  case "upgrade":seq([480,660,820],"sine",.025,.055);break;
  case "item":seq([660,880,1175],"triangle",.04,.055);break;
  case "final":seq([440,554,659,880,1108],"triangle",.04,.065);break;
  case "combo":seq([523,659,784,1046,1318],"sine",.04,.07);break;
  case "skillLeaf":seq([392,494,587,784,988,1175],"triangle",.036,.075);break;
  case "skillLightning":seq([180,310,520,820,1240,1680],"sawtooth",.036,.038);tone(92,.18,"sine",.032,.02,46);break;
  case "damage":tone(135,.17,"sawtooth",.04,0,55);break;
  case "wave":seq([392,494,587],"triangle",.026,.11);break;
  case "pause":tone(420,.07,"triangle",.018,0,300);break;
  case "resume":tone(300,.07,"triangle",.018,0,520);break;
 }
}
function updateProfile(){
 const c=CHARACTERS[selected];updateCoinDisplays();
 $("profile").innerHTML=`<div class="profile-top"><span class="profile-name">${c.name}</span><span class="profile-tag">${c.rank} / ${c.group}</span></div><div class="profile-skill">固有スキル：${c.skill}　｜　HP ${c.hp}　｜　移動 ${c.speed}</div><div class="profile-desc">${c.desc}</div><div class="profile-desc" id="equippedTitleLabel">装備称号：${equippedTitle()?equippedTitle().name:"なし"}</div>`;
 document.querySelectorAll(".char-card").forEach(b=>{b.classList.toggle("selected",b.dataset.char===selected);const m=b.querySelector(".selected-mark");if(m)m.remove();if(b.dataset.char===selected){const tag=document.createElement("span");tag.className="selected-mark";tag.textContent="SELECTED";b.append(tag)}});
 const record=bestRecords[mode+"_"+selected];
 if(mode==="stage"){$("menuRecordText").textContent=`STAGE SELECT　｜　解放 ${stageCampaign.unlockedStage}/${STAGE_MAX}　｜　最高クリア ${stageCampaign.cleared}　｜　所持 ${stageCampaign.points} PT`;
 }else if(mode==="story"){$("menuRecordText").textContent=storyProgress.chapter1Complete?"STORY 01 CLEAR　｜　ARK BACK ENTRANCE UNLOCKED":"STORY 01　｜　モンスター大量発生・Arkへの道";
 }else $("menuRecordText").textContent=record?`${mode==="endless"?"ENDLESS":"TIME SURVIVAL"} ／ ${mmss(record.time)} ／ ${record.kills} KILLS`:"まだ記録がありません。";
 $("startBtn").textContent=mode==="stage"&&stageCampaign.shopOpen?"補給市場を開く":mode==="stage"?"ステージセレクト":mode==="story"?"第1道中を開始":"出撃開始";
 const storyStatus=$("storyModeStatus");if(storyStatus)storyStatus.textContent=storyProgress.chapter1Complete?"CLEAR / ARK BACK ENTRANCE UNLOCKED":"NEW STORY · STORY 01";
 const title=equippedTitle();
 const label=$("equippedTitleLabel");if(label)label.textContent=title?`装備称号：${title.name}`:"装備称号：なし";
 renderTitleCollection();
}
document.querySelectorAll(".char-card").forEach(b=>b.addEventListener("click",()=>{const next=b.dataset.char;if(mode==="stage"&&stageCampaign.character&&stageCampaign.character!==next){stageCampaign.carry=null;stageCampaign.inventory=[];stageCampaign.bought=[];stageCampaign.shopOpen=false}selected=next;initAudio();sfx("ui");updateProfile()}));
document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.mode;document.querySelectorAll("[data-mode]").forEach(x=>x.classList.toggle("selected",x===b));updateProfile();sfx("ui")}));
$("stageShopEnter").onclick=openStageSelect;
$("stageSelectBack").onclick=()=>{show(ui.stageSelect,false);if(stageSelectReturnTo==="homeCategory"){show(ui.menu,true);show($("homeCategoryScreen"),true)}else show(ui.menu,true);state="menu";updateProfile();sfx("ui")};
document.querySelectorAll("[data-difficulty]").forEach(b=>b.addEventListener("click",()=>{window.currentDifficulty=b.dataset.difficulty;document.querySelectorAll("[data-difficulty]").forEach(x=>x.classList.toggle("selected",x===b));sfx("ui")}));

// Full-screen home categories. Source nodes are moved rather than cloned so
// existing IDs and event listeners remain unique and fully functional.
let activeHomeCategory=null,homeCategoryAnchor=null,stageSelectReturnTo="menu";
const HOME_CATEGORY_META={game:{title:"ゲーム",eyebrow:"GAME MODE / STAGE SELECT",index:"MENU / 01"},items:{title:"アイテム",eyebrow:"EQUIPMENT / DECK / GACHA",index:"MENU / 02"},collection:{title:"コレクション",eyebrow:"ARCHIVE / MUSIC / TITLES",index:"MENU / 03"}};
function homeCategoryIsOpen(){const screen=$("homeCategoryScreen");return !!screen&&!screen.classList.contains("hidden")}
function getHomeReturnTarget(){return homeCategoryIsOpen()?"homeCategory":"menu"}
function closeHomeCategory(restoreMenu=true){
 const mount=$("homeCategoryContent"),source=mount?.firstElementChild;
 if(source&&homeCategoryAnchor?.parentNode){source.classList.add("hidden");homeCategoryAnchor.parentNode.insertBefore(source,homeCategoryAnchor.nextSibling)}
 if(homeCategoryAnchor?.parentNode)homeCategoryAnchor.remove();homeCategoryAnchor=null;activeHomeCategory=null;
 show($("homeCategoryScreen"),false);if(restoreMenu)show(ui.menu,true);
}
function openHomeCategory(key){
 sfx("ui");if(key==="settings"){show(ui.menu,false);openSettings(false);return}
 const source=document.querySelector(`[data-home-content="${key}"]`),mount=$("homeCategoryContent"),meta=HOME_CATEGORY_META[key];if(!source||!mount||!meta)return;
 if(activeHomeCategory)closeHomeCategory(false);
 homeCategoryAnchor=document.createComment(`home-category-${key}`);source.parentNode.insertBefore(homeCategoryAnchor,source);source.classList.remove("hidden");mount.replaceChildren(source);activeHomeCategory=key;
 $("homeCategoryTitle").textContent=meta.title;$("homeCategoryEyebrow").textContent=meta.eyebrow;$("homeCategoryIndex").textContent=meta.index;
 if(key==="collection")syncBgmPreferenceControls();if(key==="items")updateCoinDisplays();
 show(ui.menu,false);show($("homeCategoryScreen"),true);
}
document.querySelectorAll("[data-home-screen]").forEach(button=>button.addEventListener("click",()=>openHomeCategory(button.dataset.homeScreen)));
$("homeCategoryBack")?.addEventListener("click",()=>{closeHomeCategory(true);sfx("ui")});

// ============================================================
 // MODULE 02 / ABILITY DATA
 // 共通能力・キャラクター専用能力・コンボは独立したデータ群。
const ABILITIES=window.BW_GAME_DATA.abilities;
const COMBOS=window.BW_GAME_DATA.combos;
const STARTER_COMMON_ABILITIES=[
 {id:"starter_blood",name:"血脈の雫",desc:"攻撃時に血液を少量回収する。",icon:"🩸",owner:"all",stat:"bloodOnHit",value:.16},
 {id:"starter_guard",name:"薄明の護り",desc:"受けるダメージをわずかに軽減する。",icon:"🛡",owner:"all",stat:"armor",value:.035},
 {id:"starter_focus",name:"狩人の集中",desc:"会心率を高める。",icon:"✦",owner:"all",stat:"critChance",value:.025},
 {id:"starter_regen",name:"微弱再生",desc:"時間経過でHPを回復する。",icon:"✚",owner:"all",stat:"regen",value:.075}
];
ABILITIES.push(...STARTER_COMMON_ABILITIES,...(window.BW_GACHA_DATA?.elementalAbilities||[]),...(window.BW_FUSION_DATA?.abilities||[]));
if(Array.isArray(window.BW_FUSION_DATA?.combos))COMBOS.push(...window.BW_FUSION_DATA.combos);

// ============================================================
 // MODULE 03 / WORLD & ENEMY DATA
const WORLD_CONFIG=window.BW_GAME_DATA.world;
const ENEMY_TYPES=window.BW_GAME_DATA.enemies;
const BOSS_TYPES=window.BW_GAME_DATA.bosses;
const BOSS_REWARDS=window.BW_GAME_DATA.bossRewards;
const GAME_DATA=Object.freeze({characters:CHARACTERS,abilities:ABILITIES,combos:COMBOS,enemies:ENEMY_TYPES,bosses:BOSS_TYPES,bossRewards:BOSS_REWARDS,world:WORLD_CONFIG});
// GACHA / DECK / EQUIPMENT META: persistent collection shared between runs.
const GACHA_META_KEY="bw_gacha_meta_v1";
const GACHA_SINGLE_COST=500,GACHA_TEN_COST=5000,EQUIPMENT_DROP_RATE=.0025;
const GACHA_RARITIES=[
 {id:"N",label:"NORMAL",weight:72,refund:30,color:"#b8c4d6"},
 {id:"R",label:"RARE",weight:20,refund:80,color:"#65b9ff"},
 {id:"SR",label:"SUPER RARE",weight:6.7,refund:250,color:"#c18aff"},
 {id:"SSR",label:"ULTRA RARE",weight:1.2,refund:800,color:"#ffca70"},
 {id:"UR",label:"ULTIMATE RARE",weight:.1,refund:2500,color:"#ff76d8"}
];
const EQUIP_RARITY_WEIGHTS=[{id:"R",weight:65},{id:"SR",weight:25},{id:"SSR",weight:8.5},{id:"UR",weight:1.5}];
const EQUIP_DUPLICATE_COINS={R:300,SR:1000,SSR:3000,UR:10000};
const EQUIPMENT_CATALOG=[
 {id:"blue_pendant",name:"蒼晶の首飾り",rarity:"R",icon:0,effects:{hp:.07,regen:.018},desc:"最大HP+7%、自然回復を強化。"},
 {id:"blood_charm",name:"紅血の護符",rarity:"R",icon:1,effects:{damage:.06,blood:.07},desc:"攻撃力+6%、最大血液量+7%。"},
 {id:"blue_ring",name:"蒼刃の指輪",rarity:"R",icon:2,effects:{damage:.09},desc:"攻撃力+9%。"},
 {id:"violet_earwing",name:"紫羽の耳飾り",rarity:"R",icon:3,effects:{speed:.08},desc:"移動速度+8%。"},
 {id:"sky_emblem",name:"天翼の紋章",rarity:"SR",icon:4,effects:{armor:.08,hp:.06},desc:"防御力+8%、最大HP+6%。"},
 {id:"golden_chest",name:"黄金の宝匣",rarity:"SR",icon:5,effects:{magnet:55,regen:.012},desc:"吸引範囲+55、自然回復を強化。"},
 {id:"void_crown",name:"虚空の冠",rarity:"UR",icon:6,effects:{damage:.18,range:.14},desc:"攻撃力+18%、攻撃範囲+14%。"},
 {id:"rose_circlet",name:"薔薇の花冠",rarity:"R",icon:7,effects:{regen:.03,hp:.04},desc:"自然回復+3%、最大HP+4%。"},
 {id:"leaf_band",name:"若葉の環",rarity:"R",icon:8,effects:{speed:.06,regen:.015},desc:"移動速度+6%、自然回復を強化。"},
 {id:"thunder_pendant",name:"雷紋のペンダント",rarity:"SR",icon:9,effects:{rate:.06,crit:.035},desc:"攻撃間隔を短縮、会心率+3.5%。"},
 {id:"sun_star",name:"陽光の星章",rarity:"SSR",icon:10,effects:{damage:.13,hp:.10},desc:"攻撃力+13%、最大HP+10%。"},
 {id:"hourglass",name:"時砂の砂時計",rarity:"SSR",icon:11,effects:{rate:.11,speed:.04},desc:"攻撃間隔を短縮、移動速度+4%。"},
 {id:"celestial_clock",name:"星辰の懐中時計",rarity:"SSR",icon:12,effects:{range:.16,crit:.055},desc:"攻撃範囲+16%、会心率+5.5%。"},
 {id:"galaxy_ring",name:"銀河の指輪",rarity:"SSR",icon:13,effects:{damage:.12,speed:.08},desc:"攻撃力+12%、移動速度+8%。"},
 {id:"singularity_loop",name:"特異点の環",rarity:"SSR",icon:14,effects:{range:.12,armor:.12},desc:"攻撃範囲+12%、防御力+12%。"},
 {id:"moon_necklace",name:"月影の首飾り",rarity:"SR",icon:15,effects:{evasion:.04,speed:.04},desc:"回避率+4%、移動速度+4%。"},
 {id:"ice_flower",name:"氷晶の花飾り",rarity:"SR",icon:16,effects:{armor:.07,blood:.08},desc:"防御力+7%、最大血液量+8%。"},
 {id:"flame_talisman",name:"炎核の護符",rarity:"SR",icon:17,effects:{damage:.09,crit:.03},desc:"攻撃力+9%、会心率+3%。"},
 {id:"violet_butterfly",name:"紫蝶の髪飾り",rarity:"R",icon:18,effects:{evasion:.035,speed:.05},desc:"回避率+3.5%、移動速度+5%。"},
 {id:"blue_flower",name:"蒼晶花の徽章",rarity:"SR",icon:19,effects:{hp:.07,blood:.07},desc:"最大HP・最大血液量+7%。"},
 {id:"white_lotus",name:"白蓮の聖花",rarity:"SSR",icon:20,effects:{regen:.045,hp:.12},desc:"自然回復+4.5%、最大HP+12%。"},
 {id:"dusk_bloom",name:"宵紫の花章",rarity:"SR",icon:21,effects:{crit:.045,damage:.07},desc:"会心率+4.5%、攻撃力+7%。"},
 {id:"sky_ring",name:"天穹の星環",rarity:"SSR",icon:22,effects:{range:.12,speed:.07,damage:.06},desc:"攻撃範囲+12%、速度+7%、攻撃力+6%。"},
 {id:"blue_orb_ring",name:"蒼天の宝珠輪",rarity:"UR",icon:23,effects:{hp:.16,damage:.16,armor:.13},desc:"最大HP+16%、攻撃力+16%、防御力+13%。"}
];
const BASE_COMMON_ABILITY_IDS=ABILITIES.filter(a=>a.owner==="all"&&!a.id.startsWith("fusion_")&&!a.gachaLocked).map(a=>a.id);
function readGachaMeta(){try{const v=JSON.parse(localStorage.getItem(GACHA_META_KEY)||"null");return v&&typeof v==="object"?v:{}}catch(e){return {}}}
const gachaMetaSaved=readGachaMeta();
let coinBalance=Math.max(0,Math.floor(Number(gachaMetaSaved.coins)||0));
let casinoTicketBalance=Math.max(0,Math.floor(Number(gachaMetaSaved.casinoTickets)||0));
const MINI_ROULETTE_STAKE_KEY="bw_minigame_roulette_stake_v1";
function readMiniRouletteStake(){try{return Math.max(1,Math.min(999999,Math.floor(Number(localStorage.getItem(MINI_ROULETTE_STAKE_KEY))||1)))}catch(e){return 1}}
function saveMiniRouletteStake(value){const stake=Math.max(1,Math.min(999999,Math.floor(Number(value)||1)));try{localStorage.setItem(MINI_ROULETTE_STAKE_KEY,String(stake))}catch(e){console.warn("Mini-game stake setting could not be saved",e)}const input=$("casinoMiniStake");if(input&&input.value!==String(stake))input.value=String(stake);const help=$("casinoMiniStakeHelp");if(help)help.textContent=`ルーレット用／所持 ${casinoTicketBalance.toLocaleString()} 枚` ;const mount=$("miniGameMount");if(mount&&miniGameTab==="roulette"&&$("miniGames")&&!$("miniGames").classList.contains("hidden"))renderMiniRoulette();return stake}

let casinoCoinBalance=Math.max(0,Math.floor(Number(gachaMetaSaved.casinoCoins)||0));
let equipmentTickets=Math.max(0,Math.floor(Number(gachaMetaSaved.equipmentTickets)||0));
let gachaPityCount=Math.max(0,Math.min(999,Math.floor(Number(gachaMetaSaved.pityCount)||0)));
let equipmentLevels=gachaMetaSaved.equipmentLevels&&typeof gachaMetaSaved.equipmentLevels==="object"?{...gachaMetaSaved.equipmentLevels}:{};
let coinBoost=gachaMetaSaved.coinBoost&&typeof gachaMetaSaved.coinBoost==="object"?{multiplier:Math.max(1,Math.min(100,Number(gachaMetaSaved.coinBoost.multiplier)||1)),expiresAt:Math.max(0,Number(gachaMetaSaved.coinBoost.expiresAt)||0)}:{multiplier:1,expiresAt:0};
let ownedCommonAbilityIds=new Set([...BASE_COMMON_ABILITY_IDS,...(Array.isArray(gachaMetaSaved.ownedAbilities)?gachaMetaSaved.ownedAbilities:[])]);
const VALID_COMMON_ABILITY_IDS=new Set(ABILITIES.filter(a=>a.owner==="all"&&!a.id.startsWith("fusion_")).map(a=>a.id));
function normalizeDeckTo100(candidate){
 const out=[],seen=new Set();
 const add=id=>{if(out.length>=100||seen.has(id)||!VALID_COMMON_ABILITY_IDS.has(id)||!ownedCommonAbilityIds.has(id))return;seen.add(id);out.push(id)};
 if(Array.isArray(candidate))candidate.forEach(add);
 // Preserve the player's saved choices, then fill any legacy/missing slots from the original starter pool.
 BASE_COMMON_ABILITY_IDS.forEach(add);
 [...ownedCommonAbilityIds].forEach(add);
 return out.slice(0,100);
}
let deckAbilityIds=normalizeDeckTo100(gachaMetaSaved.deck);
let equipmentInventory=Array.isArray(gachaMetaSaved.equipment)?gachaMetaSaved.equipment.filter(id=>EQUIPMENT_CATALOG.some(x=>x.id===id)):[];
function normalizeEquipmentSlots(value){return [0,1,2].map(i=>EQUIPMENT_CATALOG.some(x=>x.id===value?.[i])&&equipmentInventory.includes(value[i])?value[i]:null)}
const savedEquipmentByCharacter=gachaMetaSaved.equippedByCharacter&&typeof gachaMetaSaved.equippedByCharacter==="object"?gachaMetaSaved.equippedByCharacter:{};
let equippedEquipmentByCharacter={suzune:normalizeEquipmentSlots(savedEquipmentByCharacter.suzune),soka:normalizeEquipmentSlots(savedEquipmentByCharacter.soka)};
if(!gachaMetaSaved.equippedByCharacter&&Array.isArray(gachaMetaSaved.equipped))equippedEquipmentByCharacter[selected]=normalizeEquipmentSlots(gachaMetaSaved.equipped);
let equipmentEditingCharacter=selected,equipmentTargetSlot=0,gachaBusy=false,deckSearchText="",gachaLastResults=[];
function persistGachaMeta(){try{localStorage.setItem(GACHA_META_KEY,JSON.stringify({coins:coinBalance,casinoTickets:casinoTicketBalance,casinoCoins:casinoCoinBalance,ownedAbilities:[...ownedCommonAbilityIds].filter(id=>!BASE_COMMON_ABILITY_IDS.includes(id)),deck:deckAbilityIds,equipment:equipmentInventory,equipmentLevels,equipmentTickets,pityCount:gachaPityCount,coinBoost,equipped:equippedEquipmentByCharacter[selected],equippedByCharacter:equippedEquipmentByCharacter}))}catch(e){console.warn("Gacha data save failed",e)}}
function getActiveCoinBoost(){if(!coinBoost||coinBoost.expiresAt<=Date.now())return {multiplier:1,expiresAt:0};return coinBoost}
function formatRemainingTime(ms){const total=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(total/3600),m=Math.floor((total%3600)/60),sec=total%60;return h?`${h}時間${m}分`:m?`${m}分${sec}秒`:`${sec}秒`}
function updateCoinDisplays(){["menuCoinValue","hudCoinValue","gachaCoinValue","equipmentCoinValue","commandCoinValue","miniGamesCoinValue","casinoNormalCoinValue"].forEach(id=>{const el=$(id);if(el)el.textContent=coinBalance.toLocaleString()});const casinoTickets=$("casinoTicketValue");if(casinoTickets)casinoTickets.textContent=casinoTicketBalance.toLocaleString();const casinoCoins=$("casinoCoinValue");if(casinoCoins)casinoCoins.textContent=casinoCoinBalance.toLocaleString();const equipmentTicketDisplay=$("commandTicketValue");if(equipmentTicketDisplay)equipmentTicketDisplay.textContent=equipmentTickets.toLocaleString();const ticketCount=$("gachaTicketCount");if(ticketCount)ticketCount.textContent=equipmentTickets.toLocaleString();const ticketBtn=$("gachaTicketBtn");if(ticketBtn)ticketBtn.disabled=gachaBusy||equipmentTickets<=0;const stakeInput=$("casinoMiniStake");if(stakeInput){stakeInput.max="999999";if(document.activeElement!==stakeInput)stakeInput.value=String(readMiniRouletteStake())}const stakeHelp=$("casinoMiniStakeHelp");if(stakeHelp)stakeHelp.textContent=`ルーレット用／設定 ${readMiniRouletteStake().toLocaleString()} 枚・所持 ${casinoTicketBalance.toLocaleString()} 枚`;[["casinoBuyTicketCount",Math.floor(coinBalance/100)],["casinoTicketToCoinCount",casinoTicketBalance],["casinoCoinToNormalCount",casinoCoinBalance]].forEach(([id,max])=>{const el=$(id);if(el)el.max=String(Math.max(0,max))});["highLowStartBtn","slotSpinBtn","dailyRouletteBtn"].forEach(id=>{const el=$(id);if(el&&id==="highLowStartBtn"&&miniHighLow?.done)el.disabled=false; if(el&&id==="slotSpinBtn")el.disabled=miniSlotBusy; if(el&&id==="dailyRouletteBtn"&&!miniDailyBusy&&readMiniDaily().day!==localDayKey())el.disabled=casinoTicketBalance<readMiniRouletteStake()})}
function grantCoins(amount){const n=Math.max(0,Math.floor(amount||0));if(!n)return;coinBalance+=n*getActiveCoinBoost().multiplier;persistGachaMeta();updateCoinDisplays();}
const CASINO_COIN_TO_TICKET_RATE=100,CASINO_TICKET_TO_COIN_RATE=90;
function casinoAmount(value){const n=Number(value);return Number.isFinite(n)?Math.max(0,Math.floor(n)):0}
function grantCasinoTickets(amount){const n=casinoAmount(amount);if(!n)return 0;casinoTicketBalance+=n;persistGachaMeta();updateCoinDisplays();return n}
function spendCasinoTickets(amount){const n=casinoAmount(amount);if(n<1||casinoTicketBalance<n)return false;casinoTicketBalance-=n;persistGachaMeta();updateCoinDisplays();return true}
function exchangeCoinsForCasinoTickets(count){const n=casinoAmount(count),cost=n*CASINO_COIN_TO_TICKET_RATE;if(n<1||coinBalance<cost)return false;coinBalance-=cost;casinoTicketBalance+=n;persistGachaMeta();updateCoinDisplays();return true}
function exchangeCasinoTicketsForCoins(count){const n=casinoAmount(count);if(n<1||casinoTicketBalance<n)return false;casinoTicketBalance-=n;casinoCoinBalance+=n*CASINO_TICKET_TO_COIN_RATE;persistGachaMeta();updateCoinDisplays();return true}
function exchangeCasinoCoinsForNormalCoins(count){const n=casinoAmount(count);if(n<1||casinoCoinBalance<n)return false;casinoCoinBalance-=n;coinBalance+=n;persistGachaMeta();updateCoinDisplays();return true}
function casinoPayout(stake,multiplier){const n=casinoAmount(stake),m=Math.max(0,Number(multiplier)||0);return Math.max(0,Math.floor(n*m))}
function miniCasinoReward(amount,label){const n=casinoAmount(amount);if(n)grantCasinoTickets(n);updateCoinDisplays();return `${label}：${n.toLocaleString()} カジノチケット獲得`; }
function defaultDeck(){return normalizeDeckTo100(BASE_COMMON_ABILITY_IDS)}
function validateDeckBeforeStart(){
 if(deckAbilityIds.length===100)return true;
 const missing=Math.max(0,100-deckAbilityIds.length);
 toast(`出撃には能力100種類が必須です（あと${missing}種類）`);
 openCollectionScreen("deckScreen");return false;
}
function weightedPick(items){if(!items.length)return null;const total=items.reduce((n,x)=>n+x.weight,0);let r=Math.random()*total;for(const x of items){r-=x.weight;if(r<=0)return x}return items[items.length-1]}
function getRarity(id){return GACHA_RARITIES.find(r=>r.id===id)||GACHA_RARITIES[0]}
function rarityRoll(){return weightedPick(GACHA_RARITIES.map(r=>({id:r.id,weight:r.weight})))?.id||"N"}
function getEquipmentLevel(id){return Math.max(1,Math.min(99,Math.floor(Number(equipmentLevels[id])||1)))}
function equipmentLevelMultiplier(id){return 1+(getEquipmentLevel(id)-1)*.15}
function grantEquipmentItem(item,guaranteed=false){if(!item)return {type:"error",kind:"equipment",rarity:"R"};let type="new";if(equipmentInventory.includes(item.id)){const current=getEquipmentLevel(item.id);if(current>=99)type="max";else{type="duplicate";equipmentLevels[item.id]=current+1}}else{equipmentInventory.push(item.id);equipmentLevels[item.id]=Math.max(1,getEquipmentLevel(item.id))}return {type,kind:"equipment",rarity:item.rarity,item,coins:0,level:getEquipmentLevel(item.id),guaranteed}}
function getRandomEquipment(rarity){const pool=EQUIPMENT_CATALOG.filter(x=>!rarity||x.rarity===rarity);return pool.length?pool[Math.floor(Math.random()*pool.length)]:null}
function getRandomGachaAbility(rarity){const pool=ABILITIES.filter(a=>a.gachaLocked&&(!rarity||a.rarity===rarity));return pool.length?pool[Math.floor(Math.random()*pool.length)]:null}
function gearEffects(characterId=selected){const out={damage:0,hp:0,speed:0,rate:0,range:0,blood:0,armor:0,evasion:0,crit:0,magnet:0,regen:0};for(const id of (equippedEquipmentByCharacter[characterId]||[null,null,null])){const item=EQUIPMENT_CATALOG.find(x=>x.id===id);if(item){const scale=equipmentLevelMultiplier(id);for(const [k,v] of Object.entries(item.effects))out[k]=(out[k]||0)+v*scale}}return out}
function applyEquippedGearToPlayer(){if(!player)return;const e=gearEffects(selected);player.damage*=1+e.damage;player.maxHp*=1+e.hp;player.hp=player.maxHp;player.speed*=1+e.speed;player.rate=Math.max(.075,player.rate*(1-e.rate));player.range*=1+e.range;player.maxBlood*=1+e.blood;player.blood=player.maxBlood;upgrades.armor=(upgrades.armor||0)+e.armor*10;upgrades.evasion=Math.min(.42,(upgrades.evasion||0)+e.evasion);upgrades.critChance=Math.min(.5,(upgrades.critChance||0)+e.crit);upgrades.magnet=(upgrades.magnet||0)+e.magnet;upgrades.regen=(upgrades.regen||0)+e.regen}
function pullGachaOne(forceHigh=false){
 const guaranteed=!!forceHigh||gachaPityCount>=999;let result;
 if(guaranteed){if(Math.random()<.2){const rarity=weightedPick([{id:"SSR",weight:8.5},{id:"UR",weight:1.5}]).id;result=grantEquipmentItem(getRandomEquipment(rarity),true)}else{const rarity=Math.random()<.11?"UR":"SSR",a=getRandomGachaAbility(rarity)||getRandomGachaAbility("SSR")||getRandomGachaAbility("UR");if(!a)result=grantEquipmentItem(getRandomEquipment("SSR"),true);else if(ownedCommonAbilityIds.has(a.id)){const coins=getRarity(a.rarity).refund*getActiveCoinBoost().multiplier;coinBalance+=coins;result={type:"duplicate",kind:"ability",rarity:a.rarity,item:a,coins,guaranteed:true}}else{ownedCommonAbilityIds.add(a.id);result={type:"new",kind:"ability",rarity:a.rarity,item:a,coins:0,guaranteed:true}}}}
 else if(Math.random()<EQUIPMENT_DROP_RATE){const rarity=weightedPick(EQUIP_RARITY_WEIGHTS).id;result=grantEquipmentItem(getRandomEquipment(rarity),false)}
 else{const rarity=rarityRoll(),a=getRandomGachaAbility(rarity);if(!a)result={type:"error",kind:"ability",rarity};else if(ownedCommonAbilityIds.has(a.id)){const coins=getRarity(rarity).refund*getActiveCoinBoost().multiplier;coinBalance+=coins;result={type:"duplicate",kind:"ability",rarity,item:a,coins}}else{ownedCommonAbilityIds.add(a.id);result={type:"new",kind:"ability",rarity,item:a,coins:0}}}
 const rank={N:0,R:1,SR:2,SSR:3,UR:4};if((rank[result.rarity]||0)>=3)gachaPityCount=0;else gachaPityCount=Math.min(999,gachaPityCount+1);if(guaranteed)result.guaranteed=true;return result;
}
let gachaZoomTimer=null,gachaZoomFinish=null;
function closeGachaZoomReveal(){
 if(gachaZoomTimer!==null){clearTimeout(gachaZoomTimer);gachaZoomTimer=null}
 show($("gachaZoomReveal"),false);const finish=gachaZoomFinish;gachaZoomFinish=null;if(finish)finish();
}
function showGachaZoomReveal(result,onDone){
 const overlay=$("gachaZoomReveal"),rarity=result?.rarity||"SSR",item=result?.item||{},gear=result?.kind==="equipment";
 if(!overlay){onDone?.();return}
 $("gachaZoomRarity").textContent=`${rarity}${result?.guaranteed?" · GUARANTEED":""}`;
 $("gachaZoomName").textContent=item.name||"高位血晶";
 $("gachaZoomDesc").textContent=gear?(result.type==="duplicate"?`装備重複！ Lv.${result.level} へ強化`:(item.desc||"新たな装備を獲得")):(result.type==="duplicate"?"能力重複：コイン還元":"新たな異能を獲得");
 const icon=$("gachaZoomIcon");if(icon){if(gear)icon.innerHTML=`<span class="equipment-art" style="--icon-x-pos:${(item.icon||0)%6*20}%;--icon-y-pos:${Math.floor((item.icon||0)/6)*33.333333}%"></span>`;else icon.textContent=item.icon||"✦"}
 overlay.classList.remove("reveal-ssr","reveal-ur","zoom-in");void overlay.offsetWidth;overlay.classList.add(rarity==="UR"?"reveal-ur":"reveal-ssr","zoom-in");show(overlay,true);
 gachaZoomFinish=onDone||null;gachaZoomTimer=setTimeout(closeGachaZoomReveal,rarity==="UR"?2600:2050);
}
function runGacha(count){
 if(gachaBusy)return;const costs={1:GACHA_SINGLE_COST,10:GACHA_TEN_COST,1000:GACHA_SINGLE_COST*1000},cost=costs[count];
 if(!cost){toast("召喚回数が不正です");return}if(coinBalance<cost){toast("コインが足りません");sfx("damage");return}
 coinBalance-=cost;gachaBusy=true;gachaLastResults=[];persistGachaMeta();updateCoinDisplays();sfx("final");renderGachaStage(true);
 gachaLastResults=Array.from({length:count},()=>pullGachaOne());persistGachaMeta();
 const order={N:0,R:1,SR:2,SSR:3,UR:4},best=gachaLastResults.reduce((v,x)=>Math.max(v,order[x.rarity]||0),0);
 const rare=[...gachaLastResults].filter(x=>(order[x.rarity]||0)>=3).sort((a,b)=>(order[b.rarity]||0)-(order[a.rarity]||0))[0];
 const finish=()=>{gachaBusy=false;renderGachaStage(false);sfx(best>=4?"final":best>=3?"combo":best>=2?"upgrade":"item")};
 if(rare){setTimeout(()=>{renderGachaStage(false);showGachaZoomReveal(rare,finish)},count>=1000?1500:540)}else setTimeout(finish,count>=1000?1800:860);
}
function useEquipmentTicket(){if(gachaBusy||equipmentTickets<=0)return;equipmentTickets--;const rarity=weightedPick(EQUIP_RARITY_WEIGHTS).id,result=grantEquipmentItem(getRandomEquipment(rarity),false);result.ticket=true;gachaLastResults=[result];persistGachaMeta();updateCoinDisplays();renderGachaStage(false);sfx(result.rarity==="UR"?"final":result.rarity==="SSR"?"combo":"upgrade");toast(result.type==="duplicate"?`${result.item.name} が Lv.${result.level} に強化！`:result.type==="max"?`${result.item.name} は最大Lv.99です`:"装備を確定獲得！")}
function rarityClass(r){return "rarity-"+String(r||"N").toLowerCase()}
function renderGachaStage(playing=false){
 const altar=$("gachaStage"),results=$("gachaResults"),summary=$("gachaResultSummary"),pityStatus=$("gachaPityStatus");if(!altar||!results)return;if(pityStatus)pityStatus.textContent=gachaPityCount>0?`SSR以上確定まであと ${1000-gachaPityCount} 回（${gachaPityCount}/999）`:"SSR以上確定まで最大1000回";const single=$("gachaSingleBtn"),ten=$("gachaTenBtn"),thousand=$("gachaThousandBtn");if(single)single.disabled=playing||gachaBusy||coinBalance<GACHA_SINGLE_COST;if(ten)ten.disabled=playing||gachaBusy||coinBalance<GACHA_TEN_COST;if(thousand)thousand.disabled=playing||gachaBusy||coinBalance<GACHA_SINGLE_COST*1000;
 altar.classList.toggle("summoning",playing);const rarityOrder={N:0,R:1,SR:2,SSR:3,UR:4},bestRarity=gachaLastResults.reduce((v,x)=>rarityOrder[x.rarity]>rarityOrder[v]?x.rarity:v,"N");["r","sr","ssr","ur"].forEach(r=>altar.classList.toggle("reveal-"+r,!playing&&bestRarity.toLowerCase()===r));const hasGuarantee=gachaLastResults.some(x=>x.guaranteed);altar.innerHTML=playing?`<div class="gacha-flare"></div><div class="gacha-circle"></div><div class="gacha-orb">✦</div><b>SUMMONING</b><small>魔力を集束しています……</small>`:`<div class="gacha-flare"></div><div class="gacha-circle"></div><div class="gacha-orb">✧</div><b>${hasGuarantee?"GUARANTEED / SSR+":"血晶召喚機関"}</b><small>${hasGuarantee?"千回目の召喚で高位血晶が共鳴した":"コインを捧げ、力を呼び起こす"}</small>`;
 if(playing){summary.textContent="召喚中……";results.innerHTML="";return}const fresh=gachaLastResults.filter(x=>x.type==="new").length,dupes=gachaLastResults.filter(x=>x.type==="duplicate"||x.type==="max").length,refund=gachaLastResults.reduce((n,x)=>n+(x.coins||0),0),highCount=gachaLastResults.filter(x=>(rarityOrder[x.rarity]||0)>=3).length;summary.textContent=gachaLastResults.length?`獲得 ${fresh} ／ 重複 ${dupes} ／ SSR以上 ${highCount} ／ コイン還元 +${refund.toLocaleString()}${hasGuarantee?" ／ SSR以上確定達成":""}`:"ガチャ結果はここに表示されます。";
 const grouped=new Map();for(const r of gachaLastResults){const item=r.item||{},key=[r.kind,r.type,r.rarity,item.id||item.name||"none",!!r.guaranteed].join("|");if(!grouped.has(key))grouped.set(key,{...r,count:0});grouped.get(key).count++}results.innerHTML=[...grouped.values()].map(r=>{const item=r.item||{},isGear=r.kind==="equipment",icon=isGear?`<span class="equipment-art" style="--icon-x-pos:${item.icon%6*20}%;--icon-y-pos:${Math.floor(item.icon/6)*33.333333}%"></span>`:`<span class="gacha-result-icon">${item.icon||"✦"}</span>`,extra=isGear?(r.type==="duplicate"?`重複強化！ Lv.${r.level}（性能+${Math.round((r.level-1)*15)}%）`:r.type==="max"?`最大レベル到達済み（Lv.${r.level}）`:item.desc):r.type==="duplicate"?`重複：+${(r.coins||0).toLocaleString()} COIN`:item.desc;return `<article class="gacha-result-card ${rarityClass(r.rarity)} ${r.type} ${r.guaranteed?"guaranteed":""}"><div class="gacha-result-rarity">${r.rarity||"?"} · ${isGear?"装備":"能力"}${r.guaranteed?" · 確定枠":""}</div>${icon}<b>${item.name||"召喚失敗"}</b><small>${extra||""}</small>${r.count>1?`<strong class="gacha-quantity">×${r.count}</strong>`:""}</article>`}).join("");updateCoinDisplays();
}
const ABILITY_ELEMENT_LABELS={
 fire:"炎",ice:"氷",water:"水",lightning:"雷",wind:"風",earth:"地",light:"光",dark:"闇",plant:"植物",metal:"金属",sound:"音",space:"空間",time:"時間",blood:"紅血",gravity:"重力",dream:"夢",chaos:"混沌",prism:"虹晶",luck:"幸運",gag:"ネタ",common:"共通",suzune:"鈴音専用",soka:"走過専用",fusion:"合成"
};
const ABILITY_TYPE_LABELS={attack:"攻撃",element:"属性攻撃",defense:"防御・回復",control:"妨害・制圧",summon:"召喚・自動兵器",support:"支援・探索",special:"特殊・ネタ",area:"範囲・爆発",chain:"連鎖",projectile:"弾幕・射撃",fusion:"合成能力"};
function abilityElementKey(a){
 if(a.element)return a.element;
 if(String(a.id||"").startsWith("fusion_"))return "fusion";
 if(a.owner==="suzune")return "suzune";if(a.owner==="soka")return "soka";
 return "common";
}
function abilityTypeKey(a){
 if(String(a.id||"").startsWith("fusion_"))return "fusion";
 if(SUMMON_ABILITY_IDS.includes(a.id)||/summon|drone|orbit/i.test(String(a.stat||"")))return "summon";
 if(a.element){if(["gag","luck","chaos"].includes(a.element))return "special";return "element"}
 const st=String(a.stat||"");
 if(/armor|shield|evasion|regen|heal|Hp|blood|resist|barrier|life|vital/i.test(st))return "defense";
 if(/slow|poison|burn|knockback|gravity|time|dream|marking|weaken|freeze|snare/i.test(st))return "control";
 if(/magnet|drop|skillCost|skillCooldown|skillPower|bloodGain|loot|xp|salvage/i.test(st))return "support";
 if(/gag|luck|chaos|prism|random|joke/i.test(st))return "special";
 if(/damage|rate|multishot|pierce|crit|projectile|explosion|chain|storm|snipe|beam|meteor|volley|shot|arc|surge|fire/i.test(st))return "attack";
 return "support";
}
function abilityRarityKey(a){return a.rarity||"BASE"}
function fillAbilityFilterOptions(elementId,typeId,rarityId,records){
 const el=$(elementId),ty=$(typeId),ra=$(rarityId);if(!el||!ty||!ra)return;
 const selectedValues=[el.value||"all",ty.value||"all",ra.value||"all"];
 const elements=[...new Set(records.map(abilityElementKey))].sort((a,b)=>(ABILITY_ELEMENT_LABELS[a]||a).localeCompare(ABILITY_ELEMENT_LABELS[b]||b,"ja"));
 const types=[...new Set(records.map(abilityTypeKey))].sort((a,b)=>(ABILITY_TYPE_LABELS[a]||a).localeCompare(ABILITY_TYPE_LABELS[b]||b,"ja"));
 const rarities=[...new Set(records.map(abilityRarityKey))].sort((a,b)=>({UR:0,SSR:1,SR:2,R:3,N:4,BASE:5,FUSION:6}[a]??7)-({UR:0,SSR:1,SR:2,R:3,N:4,BASE:5,FUSION:6}[b]??7));
 el.innerHTML='<option value="all">すべての属性</option>'+elements.map(k=>`<option value="${k}">${ABILITY_ELEMENT_LABELS[k]||k}</option>`).join("");
 ty.innerHTML='<option value="all">すべてのタイプ</option>'+types.map(k=>`<option value="${k}">${ABILITY_TYPE_LABELS[k]||k}</option>`).join("");
 ra.innerHTML='<option value="all">すべてのレア度</option>'+rarities.map(k=>`<option value="${k}">${k==="BASE"?"初期能力":k==="FUSION"?"合成":k}</option>`).join("");
 el.value=elements.includes(selectedValues[0])?selectedValues[0]:"all";ty.value=types.includes(selectedValues[1])?selectedValues[1]:"all";ra.value=rarities.includes(selectedValues[2])?selectedValues[2]:"all";
}
function abilityMatchesFilters(a,search,element,type,rarity){
 const hay=`${a.name||""} ${a.desc||""} ${a.stat||""} ${a.element||""} ${a.id||""}`.toLocaleLowerCase();
 return (!search||hay.includes(search.toLocaleLowerCase()))&&(element==="all"||abilityElementKey(a)===element)&&(type==="all"||abilityTypeKey(a)===type)&&(rarity==="all"||abilityRarityKey(a)===rarity);
}
function paged(items,page,size){const pages=Math.max(1,Math.ceil(items.length/size));page=clamp(page,0,pages-1);return {items:items.slice(page*size,(page+1)*size),page,pages,total:items.length}}
function renderPager(id,total,page,size){const el=$(id);if(!el)return;const pages=Math.max(1,Math.ceil(total/size));el.innerHTML=total>size?`<button type="button" data-page-step="-1" ${page<=0?"disabled":""}>前へ</button><span>${page+1} / ${pages} ページ　・　全 ${total} 件</span><button type="button" data-page-step="1" ${page>=pages-1?"disabled":""}>次へ</button>`:`<span>${total} 件${total?"を表示中":""}</span>`}
function renderDeck(){
 const list=$("deckList");if(!list)return;
 const records=ABILITIES.filter(a=>a.owner==="all"&&!a.id.startsWith("fusion_")&&ownedCommonAbilityIds.has(a.id));
 fillAbilityFilterOptions("deckElementFilter","deckTypeFilter","deckRarityFilter",records);
 const owned=records.filter(a=>abilityMatchesFilters(a,deckSearchText,deckElementFilter,deckTypeFilter,deckRarityFilter));
 const count=$("deckCount"),ownedLabel=$("deckOwnedCount"),status=$("deckStatus");
 if(count)count.textContent=`${deckAbilityIds.length} / 100`;
 if(ownedLabel)ownedLabel.textContent=`所持 ${ownedCommonAbilityIds.size} 種`;
 if(status){status.textContent=deckAbilityIds.length===100?"出撃可能：能力デッキ100種類を編成済みです。":`出撃不可：あと${100-deckAbilityIds.length}種類を選択してください。`;status.classList.toggle("deck-invalid",deckAbilityIds.length!==100);status.classList.toggle("deck-valid",deckAbilityIds.length===100)}
 const page=paged(owned,deckPage,DECK_PAGE_SIZE);deckPage=page.page;
 const summary=$("deckFilterSummary");if(summary)summary.textContent=`表示 ${owned.length} 種のうち ${page.items.length} 件　｜　所持 ${records.length}　｜　登録中 ${deckAbilityIds.length}/100`;
 list.innerHTML=page.items.map(a=>{const selected=deckAbilityIds.includes(a.id),element=ABILITY_ELEMENT_LABELS[abilityElementKey(a)]||"共通",type=ABILITY_TYPE_LABELS[abilityTypeKey(a)]||"支援";return `<button class="deck-ability-card ${selected?"selected":""} ${rarityClass(a.rarity||"N")}" data-deck-id="${a.id}"><span>${a.icon||"✦"}</span><b>${a.name}</b><small>${a.desc}</small><em>${selected?"デッキ登録中":"タップして登録"} · ${a.rarity||"BASE"}</em><small class="ability-meta"><em>${element}</em><em>${type}</em></small></button>`}).join("")||`<div class="collection-empty">該当する所持能力がありません。</div>`;
 renderPager("deckPager",page.total,page.page,DECK_PAGE_SIZE);
}
function renderEquipment(){const slots=$("equipmentSlots"),list=$("equipmentCollection");if(!slots||!list)return;const activeSlots=equippedEquipmentByCharacter[equipmentEditingCharacter]||[null,null,null];const charSelect=$("equipmentCharacterSelect");if(charSelect)charSelect.value=equipmentEditingCharacter;$("equipmentCharacterLabel").textContent=`${CHARACTERS[equipmentEditingCharacter].name} の装備`;
 slots.innerHTML=activeSlots.map((id,i)=>{const it=EQUIPMENT_CATALOG.find(x=>x.id===id);return `<button class="equipment-slot ${equipmentTargetSlot===i?"target":""}" data-equip-slot="${i}"><small>SLOT ${i+1}</small>${it?`<span class="equipment-art" style="--icon-x-pos:${it.icon%6*20}%;--icon-y-pos:${Math.floor(it.icon/6)*33.333333}%"></span><b>${it.name}</b><em>${it.rarity} · Lv.${getEquipmentLevel(id)}</em>`:`<span class="empty-equipment">＋</span><b>未装備</b>`}</button>`}).join("");$("equipmentTargetLabel").textContent=`装備先：SLOT ${equipmentTargetSlot+1} ／ 3`;
 list.innerHTML=equipmentInventory.map(id=>{const it=EQUIPMENT_CATALOG.find(x=>x.id===id);if(!it)return"";const wornHere=activeSlots.includes(id),wornBy=Object.keys(equippedEquipmentByCharacter).find(char=>equippedEquipmentByCharacter[char]?.includes(id));const wornElsewhere=!wornHere&&!!wornBy;const scale=equipmentLevelMultiplier(id),e=Object.entries(it.effects).map(([k,v])=>{const value=v*scale;return `${({damage:"攻撃",hp:"最大HP",speed:"移動",rate:"攻撃速度",range:"射程",blood:"血液",armor:"防御",evasion:"回避",crit:"会心",magnet:"吸引",regen:"回復"})[k]||k} +${k==="magnet"?Math.round(value):Math.round(value*100)+"%"}`}).join(" ／ ");const status=wornHere?"装備中":wornElsewhere?`他キャラ装備中：${CHARACTERS[wornBy].name}`:"";return `<button class="equipment-card ${rarityClass(it.rarity)} ${(wornHere||wornElsewhere)?"worn":""}" data-equipment-id="${id}"><span class="equipment-art" style="--icon-x-pos:${it.icon%6*20}%;--icon-y-pos:${Math.floor(it.icon/6)*33.333333}%"></span><b>${it.name}</b><em>${it.rarity} · Lv.${getEquipmentLevel(id)}${status?" · "+status:""}</em><small>装備効果倍率 ×${scale.toFixed(2)}</small><small class="equipment-effects">${e}</small></button>`}).join("")||`<div class="collection-empty">装備アイテムはまだありません。ガチャから極めて低確率で排出されます。</div>`;updateCoinDisplays()}
function openCollectionScreen(which,fromPause=false){let back=state==="stageSelect"?"stageSelect":state==="stageShop"?"stageShop":(fromPause?"pause":getHomeReturnTarget());if(state==="playing"){pauseGame();back="pause"}else if(state==="paused")back="pause";const target=$(which);if(!target)return;if(back==="pause")show(ui.pause,false);["gacha","deckScreen","equipmentScreen"].forEach(id=>show($(id),false));target.dataset.return=back;if(which==="deckScreen")renderDeck();if(which==="equipmentScreen")renderEquipment();if(which==="gacha")renderGachaStage(false);updateCoinDisplays();show(target,true)}
function closeCollectionScreen(which){const target=$(which);const back=target?.dataset.return||"menu";returnToNavigationScreen(back);}
function bindCollectionUI(){
 const openers=[["gachaBtn","gacha",false],["pauseGachaBtn","gacha",true],["deckBtn","deckScreen",false],["pauseDeckBtn","deckScreen",true],["equipmentBtn","equipmentScreen",false],["pauseEquipmentBtn","equipmentScreen",true]];
 for(const [id,which,pause] of openers){const el=$(id);if(el)el.addEventListener("click",()=>{sfx("ui");openCollectionScreen(which,pause)})}
 $("gachaSingleBtn")?.addEventListener("click",()=>runGacha(1));$("gachaTenBtn")?.addEventListener("click",()=>runGacha(10));$("gachaThousandBtn")?.addEventListener("click",()=>runGacha(1000));$("gachaTicketBtn")?.addEventListener("click",useEquipmentTicket);
$("gachaZoomContinue")?.addEventListener("click",closeGachaZoomReveal);
 $("gachaClose")?.addEventListener("click",()=>closeCollectionScreen("gacha"));$("deckClose")?.addEventListener("click",()=>closeCollectionScreen("deckScreen"));$("equipmentClose")?.addEventListener("click",()=>closeCollectionScreen("equipmentScreen"));
 $("deckSearch")?.addEventListener("input",e=>{deckSearchText=e.target.value;deckPage=0;renderDeck()});
 for(const [id,key] of [["deckElementFilter","element"],["deckTypeFilter","type"],["deckRarityFilter","rarity"]])$(id)?.addEventListener("change",e=>{if(key==="element")deckElementFilter=e.target.value;else if(key==="type")deckTypeFilter=e.target.value;else deckRarityFilter=e.target.value;deckPage=0;renderDeck()});
 $("deckPager")?.addEventListener("click",e=>{const b=e.target.closest("[data-page-step]");if(!b||b.disabled)return;deckPage=Math.max(0,deckPage+Number(b.dataset.pageStep||0));renderDeck()});
 $("deckResetBtn")?.addEventListener("click",()=>{deckAbilityIds=defaultDeck();persistGachaMeta();renderDeck();toast("デッキを初期編成へ戻しました")});
 $("deckList")?.addEventListener("click",e=>{const b=e.target.closest("[data-deck-id]");if(!b)return;const id=b.dataset.deckId;if(deckAbilityIds.includes(id))deckAbilityIds=deckAbilityIds.filter(x=>x!==id);else if(deckAbilityIds.length<100)deckAbilityIds.push(id);else{toast("デッキは100種類までです");return}persistGachaMeta();renderDeck()});
 $("equipmentCharacterSelect")?.addEventListener("change",e=>{if(CHARACTERS[e.target.value])equipmentEditingCharacter=e.target.value;equipmentTargetSlot=0;renderEquipment()});
 $("equipmentSlots")?.addEventListener("click",e=>{const b=e.target.closest("[data-equip-slot]");if(!b)return;equipmentTargetSlot=Number(b.dataset.equipSlot)||0;renderEquipment()});
 $("equipmentCollection")?.addEventListener("click",e=>{const b=e.target.closest("[data-equipment-id]");if(!b)return;const id=b.dataset.equipmentId;const active=equippedEquipmentByCharacter[equipmentEditingCharacter];if(active.includes(id)){equippedEquipmentByCharacter[equipmentEditingCharacter]=active.map(x=>x===id?null:x)}else{for(const char of Object.keys(equippedEquipmentByCharacter))equippedEquipmentByCharacter[char]=equippedEquipmentByCharacter[char].map(x=>x===id?null:x);equippedEquipmentByCharacter[equipmentEditingCharacter][equipmentTargetSlot]=id}persistGachaMeta();renderEquipment();toast("キャラクター別の装備構成を保存しました（次回出撃から反映）")});
}
bindCollectionUI();

// ENEMY CODEX: entries are persisted only after the corresponding enemy is defeated.
const ENEMY_VISUAL_INFO={
 shade:"黒赤い影のような小型の人型。頭部の左右に短い突起があり、輪郭が煙のように揺らぐ。",
 runner:"細長い四肢と前傾した胴体を持つ獣型。脚部が大きく、走行時に残像を引く。",
 stalker:"低く構えた四足寄りの異形。頭部の突起と左右に開いた腕が特徴。",
 brute:"幅広い肩と太い腕を持つ大型個体。頭部と胴体が厚く、重い体格をしている。",
 armor:"全身を血晶質の装甲板で覆った個体。肩と胸に硬い結晶の隆起がある。",
 leaper:"後脚が発達した跳躍型。湾曲した爪と反り返った背中を持つ。",
 spitter:"喉元に発射器官が膨らんだ砲手型。頭上に小さな発光器官がある。",
 medic:"頭部に十字状の発光器官を持つ司祭型。両腕の先端にも淡い光が灯る。",
 reaper:"片腕が長い鎌状に変形した細身の死神型。頭部から後方へ伸びる刃が特徴。",
 aberrant:"左右非対称の突起と複数の発光点を持つ異形。体表の輪郭が不安定に揺れる。",
 needle:"針のような細い角を頭部から何本も伸ばした細身の個体。身体の前面にも縫合針が並ぶ。",
 choir:"骨笛を思わせる枝角が頭部に広がり、口元に縦長の発声器官を持つ。",
 membrane:"薄い紅色の膜が胴体から触手状に垂れ下がる。膜の縁が脈打つように動く。",
 glass:"透明な六角形の結晶顎と硬質な外殻を持つ。光を反射する鋭い輪郭が特徴。",
 script:"身体の周囲に古い文字片のような板が浮かぶ。頭部にも記号状の突起がある。",
 serpent:"蛇のように長い胴体を持ち、背中が反り返った鱗状の異形。",
 ashwing:"左右に大きく広がる煤色の翼を持つ鳥型。羽の先端だけが淡く発光する。",
 furnace:"胸部に炉心のような四角い発光核を抱える重量型。肩と背中に排熱口がある。",
 molten:"溶けた蝋や金属を思わせる胴体と、砲口状に開いた胸部を持つ。",
 warden:"枯れ枝の冠を頭部に戴く樹木型。身体の周囲に半円状の枝輪が形成される。",
 vine:"細い蔓が腕や背中から複数伸びる植物型。蔓の先端は鉤爪のように尖る。",
 carrion:"花弁状の器官が胴体を取り囲む捕食植物型。花弁の内側に鋭い歯が並ぶ。",
 mirror:"鏡枠のような二重の輪郭を持つ人型。表面が青白く反射し、姿が二重に見える。",
 echo:"頭部を中心に複数の音波状リングが浮かぶ。輪が脈動するたび輪郭が震える。",
 horse:"馬の頭部と騎兵の胴体が融合したような異形。頭部の左右に硬い角が伸びる。",
 drowned:"水底から引き上げられたような青緑色の体躯。濡れた膜と鰓状の器官を持つ。",
 bubble:"半透明の泡を複数まとった軟体型。胴体の周囲で泡が絶えず浮き沈みする。",
 trench:"厚い甲殻と左右に張り出した装甲腕を持つ海溝の重装兵。頭部には棘状の角が並ぶ。",
 pilgrim:"頭部を覆う大きな月輪状の冠を持つ巡礼者型。中心に小さな光点が浮かぶ。",
 judge:"全身を囲む白い円環と、上下に突き出す審問印のような装飾を持つ。",
 jaw:"巨大な顎と複数の牙が目立つ獣型。頭部の左右にも湾曲した角がある。",
 oracle:"額に大きな観測眼を持ち、身体の周囲に四つの小さな光点が巡る。",
 comet:"彗星の尾のような長い光跡を背負う細身の亡霊。頭部が鋭い刃の形をしている。",
 gravity:"複数の楕円軌道が胴体を取り囲む棺型の重装個体。中心部は暗く沈んで見える。",
 mimic:"血晶の枠で囲われた人型。左右非対称の結晶板が鏡のように光を返す。",
 stitch:"身体を横切る縫合線と、縫い合わせたような棘が全身に走る獣型。",
 executioner:"黒曜石の大鉈を片腕に備えた処刑人型。武器の刃だけが鈍く光る。",
 endguard:"頭部に複数の角を持つ終末の重装兵。胸部には閉じた門のような紋章がある。",
 afterimage:"左右にずれた二つの残像が重なったような人型。身体の外側に薄い輪郭が残る。",
 final:"頭部に大きな双角、胴体に円形の終章紋を持つ大型の番兵。"
};
const ENEMY_BEHAVIOR_INFO={
 chase:"プレイヤーへまっすぐ接近し、接触すると身体で攻撃する。",
 runner:"通常より速い速度で追いかけ、距離を一気に詰める。",
 stalker:"距離に応じて接近速度を変え、逃げ道を塞ぐように追跡する。",
 guard:"装甲を備えた接近型。通常より被ダメージを抑えながら近づく。",
 leaper:"一定距離が開くと跳躍突進を行い、短時間だけ移動速度が大きく上がる。",
 ranged:"プレイヤーとの距離を保ち、射程内に入ると遠距離弾を発射する。",
 medic:"周囲の敵が傷つくと、近くの味方をまとめて回復する。",
 reaper:"接近して攻撃する。体力が減るほど移動速度が上昇する。",
 aberrant:"接近しながら左右へ不規則に揺れ、軌道を読みづらくする。",
 brute:"重量級の接近型。大きな体格と高い耐久力で進路を塞ぐ。",
 armor:"厚い装甲で攻撃を軽減する低速の接近型。"
};
const ENEMY_SPECIAL_INFO={
 shade:"特別な遠距離攻撃は持たず、影のように接近して接触攻撃を行う。",
 runner:"脚力を活かした高速追跡が特徴。",
 stalker:"プレイヤーとの距離に応じて追跡速度を切り替える。",
 brute:"高い耐久力を持つ重い近接個体。",
 armor:"装甲によって受けるダメージを軽減する。",
 leaper:"クールダウンごとに短い跳躍突進を行う。",
 spitter:"距離を取って血液弾を発射する。",
 medic:"近くにいる敵の体力を一定割合回復させる。",
 reaper:"傷つくほど追跡速度が上昇する。",
 aberrant:"左右に蛇行しながら接近する。",
 needle_sewer:"細い針状の角を振りかざす高速の追跡個体。",
 bone_caller:"骨笛を鳴らし、距離を保ちながら遠距離弾を放つ。",
 red_membrane:"膜状の触手を揺らしながら接近し、追跡の角度を変える。",
 glass_jaw:"結晶装甲で攻撃を軽減しながら接近する。",
 chapter_eater:"弱った状態になるほど素早く追いすがる。",
 reverse_scale:"短い跳躍突進を繰り返す蛇型の追跡個体。",
 ashwing:"高い移動速度で滑空するように接近する。",
 core_bearer:"高い耐久力を持つ重量級。接触を避けにくい。",
 molten_cannon:"溶蝋の砲口から遠距離弾を発射する。",
 dead_garden_warden:"周囲の敵を回復させる枯木の守護者。",
 vine_hunter:"距離を調整しながら蔓を伸ばすように追跡する。",
 flower_carrion:"跳躍突進で距離を詰め、花弁状の顎で接近戦を行う。",
 mirror_twin:"不規則な動きで接近し、結晶の外殻で攻撃を軽減する。",
 echo_throat:"離れた位置を保ち、反響する遠距離弾を発射する。",
 hollow_cavalier:"体力が減るほど突進速度が上がる騎兵型。",
 drowned_sewer:"水底から這い出すように高速で接近する。",
 abyss_bubble:"泡脈を震わせ、近くの敵を回復させる。",
 trench_guard:"厚い甲殻で大きくダメージを軽減する重装型。",
 moon_pilgrim:"距離に応じて追跡速度を変える。",
 white_ring_judge:"白環の光を集めて遠距離攻撃を放つ。",
 waning_jaw:"重量級の顎を使う近接型。高い装甲を持つ。",
 star_oracle:"観測眼を輝かせ、周囲の敵を回復させる。",
 comet_wraith:"彗星の尾を引く高速の追跡個体。",
 gravity_coffin:"高い装甲を持つ低速の棺型。",
 blood_mimic:"不規則に揺れながら接近する血晶の模倣体。",
 severed_stitchbeast:"耐久力と装甲に優れた重量級の獣。",
 obsidian_executioner:"体力が減るほど速く接近する処刑人。",
 end_frontguard:"高い耐久力と装甲を備えた前衛。",
 twin_afterimage:"残像を伴う不規則な追跡で距離を詰める。",
 final_gatekeeper:"極めて高い耐久力と装甲を持つ終章の守衛。"
};
const BOSS_VISUAL_INFO={
 crown:"血色の王冠を戴き、赤黒い外殻と広い肩を持つ巨大な王。",thorn:"頭部と肩から棘を伸ばした植物の女王。周囲には枝輪が広がる。",thunder:"青白い稲妻を角と両肩にまとった雷の裁定者。",colossus:"石造建築のような巨大な腕と胴体を持つ廃都の巨人。",void:"暗い星雲のような中心核と、周囲に揺れる虚空の輪を持つ。",glass:"透明な多角形の結晶輪と鋭い鏡片で全身を囲む予言者。",abyss:"深海生物の触腕を複数持つ大型の海溝主。",clock:"歯車状の巨大な時輪と針を背負った機械仕掛けの処刑者。",choir:"白い翼状の器官と後光を持つ骸骨の聖歌隊長。",mirror:"鏡面の多角形紋章を背負う対抗者。",rival_suzune:"花森鈴音の姿を基に、巨大な花弁冠と花園の光輪をまとった最終対抗者。",rival_soka:"飛雷走過の姿を基に、鋭い雷角と青白い稲妻紋をまとった最終対抗者。"
};
const BOSS_ACTION_NAMES={
 fan:"扇状弾幕",blood_rain:"血雨",dash:"血冠突進",summon:"眷属召集",radial:"全周血輪",
 thorn_ring:"荊棘輪",root_mark:"根脈標定",regrowth:"再生",vine_lance:"蔓槍突き",seed_burst:"種子爆砕",
 lightning_mark:"落雷標定",chain_bolts:"連鎖雷弾",overcharge_dash:"過電流突進",cross_strike:"十字雷撃",thunderstorm:"雷嵐",
 stomp:"崩落踏砕",colossus_charge:"巨躯突進",rubble_burst:"瓦礫弾幕",seismic_line:"地割れ連鎖",armor_burst:"装甲反撃",
 gravity_pull:"重力牽引",phase_shift:"位相転移",void_volley:"虚空弾幕",singularity:"特異点",rift_burst:"裂界衝撃",
 shard_fan:"結晶扇",mirror_split:"鏡像分裂",prism_lance:"プリズム光槍",crystal_mine:"結晶地雷",mirror_burst:"鏡片爆発",
 tidal_wave:"深海潮流",abyss_mine:"深淵機雷",tentacle_slam:"触腕叩き",ink_burst:"墨潮爆散",undertow:"深海引き込み",
 gear_volley:"歯車弾幕",pendulum_sweep:"振り子薙ぎ",gear_swarm:"歯車群",clock_mine:"時限歯車",piston_charge:"ピストン突撃",
 choir_blast:"聖歌衝撃波",wailing_mark:"慟哭標定",chorus_echo:"残響召喚",halo_sweep:"後光薙ぎ",requiem_rain:"鎮魂雨",
 petal_lance:"花弁槍",flower_cage:"花園檻",storm_pillars:"雷柱群"
};
const BOSS_ACTION_INFO={
 fan:"前方へ扇状の弾幕を放つ。",blood_rain:"複数地点に予兆を出し、時間差で血弾を降らせる。",dash:"プレイヤーへ高速突進する。",summon:"配下の敵を複数召喚する。",radial:"全周囲へ放射状の弾幕を放つ。",
 thorn_ring:"周囲に棘の弾幕と複数の危険領域を展開する。",root_mark:"プレイヤー位置を狙う根の攻撃予兆を発生させる。",regrowth:"自分の体力を最大体力の12%回復する。",vine_lance:"プレイヤー位置へ蔓槍を突き出す。",seed_burst:"プレイヤー周囲へ複数の種子爆弾を設置する。",
 lightning_mark:"プレイヤー位置へ強い落雷予兆を置く。",chain_bolts:"連鎖する高速の雷弾を扇状に放つ。",overcharge_dash:"電力を溜めて高速突進する。",cross_strike:"進路上に複数の直線攻撃と着弾領域を作る。",thunderstorm:"周囲に複数の落雷領域を設置する。",
 stomp:"足元に広い衝撃領域を作り、周囲へ衝撃波を放つ。",colossus_charge:"巨体で一直線に突進する。",rubble_burst:"瓦礫のような弾を全周囲へ放つ。",seismic_line:"プレイヤー方向へ連続する地割れ領域を作る。",armor_burst:"自身の装甲を強化し、同時に周囲へ弾幕を放つ。",
 gravity_pull:"重力場を発生させ、プレイヤー位置に危険領域を置く。",phase_shift:"位置を瞬間移動させ、移動先から放射攻撃を行う。",void_volley:"虚空弾を扇状に連射する。",singularity:"強い重力場と大きな危険領域を発生させる。",rift_burst:"空間を転移し、転移先から放射攻撃を行う。",
 shard_fan:"鋭い結晶片を広い扇状に発射する。",mirror_split:"鏡像の配下を複数召喚する。",prism_lance:"プレイヤーへ向けて太い光線状の攻撃予兆を伸ばす。",crystal_mine:"複数の結晶地雷を設置する。",mirror_burst:"鏡片の弾幕を全周囲へ放つ。",
 tidal_wave:"水流のような弾幕を扇状に放つ。",abyss_mine:"海溝の地雷を複数設置する。",tentacle_slam:"プレイヤー位置と周囲へ触腕の叩きつけを行う。",ink_burst:"暗い弾を全周囲へ放つ。",undertow:"引き込みを伴う重力場と危険領域を発生させる。",
 gear_volley:"歯車状の弾を扇状に発射する。",pendulum_sweep:"振り子のような二段の広範囲弾幕を振るう。",gear_swarm:"小型の歯車弾を全周囲へばらまく。",clock_mine:"複数の時限地雷を設置する。",piston_charge:"機械的な高速突進を行う。",
 choir_blast:"聖歌の衝撃波を扇状に放つ。",wailing_mark:"プレイヤー位置に狙いを定めた攻撃領域を作る。",chorus_echo:"配下の残響体を呼び出す。",halo_sweep:"後光のような大きな扇状弾幕を放つ。",requiem_rain:"複数地点に時間差の攻撃領域を降らせる。",
 mirror_split:"鏡像の配下を複数召喚する。",phase_shift:"姿を消すように位置を変え、放射攻撃を行う。",cross_strike:"十字状の直線攻撃と着弾領域を重ねる。",petal_lance:"花弁を束ねた槍状攻撃をプレイヤー位置へ放つ。",flower_cage:"複数の花園危険領域でプレイヤーを囲む。",storm_pillars:"雷柱の危険領域を複数立て、周囲へ衝撃波を放つ。",lightning_mark:"プレイヤーを狙う落雷領域を設置する。",chain_bolts:"複数の雷弾を連鎖的に発射する。",overcharge_dash:"雷光をまとって一気に突進する。",radial:"周囲へ放射状の攻撃を展開する。"
};
function persistEnemyCodex(){try{localStorage.setItem(ENEMY_CODEX_KEY,JSON.stringify(discoveredEnemyIds))}catch(e){console.warn("Enemy codex save failed",e)}}
function unlockEnemyCodex(id){if(!id||discoveredEnemyIds[id])return false;discoveredEnemyIds[id]=true;persistEnemyCodex();const record=getEnemyCodexRecord(id);if(record)toast(`敵図鑑に登録：${record.name}`);return true}
function getEnemyCodexRecord(id){
 const enemy=ENEMY_TYPES[id];
 if(enemy)return {id,name:enemy.name,kind:"通常敵",color:enemy.color,light:enemy.light,appearance:ENEMY_VISUAL_INFO[enemy.visual]||"異形の輪郭を持つ魔物。",ability:ENEMY_BEHAVIOR_INFO[enemy.behavior]||"接近して攻撃する。",special:ENEMY_SPECIAL_INFO[id]||"固有の追加特性を持つ。",stats:`脅威度 ${enemy.threat} ／ 移動 ${enemy.speed} ／ 攻撃 ${enemy.damage} ／ 装甲 ${Math.round((enemy.armor||0)*100)}%`};
 const boss=BOSS_TYPES.find(b=>b.id===id);
 if(boss)return {id,name:boss.name,kind:"ボス",color:boss.color,light:boss.light,appearance:BOSS_VISUAL_INFO[boss.art]||"巨大な異形のボス。",ability:"5種類の専用攻撃を状況に応じて使い分ける。",actions:boss.actions.map(a=>({name:a.id,desc:BOSS_ACTION_INFO[a.id]||"固有の攻撃パターンを行う。"})),stats:`基礎耐久 ${boss.hp} ／ 移動 ${boss.speed} ／ 攻撃 ${boss.damage}`};
 if(id==="rival_suzune"||id==="rival_soka"){
  const charId=id.slice(6),ch=CHARACTERS[charId],acts=charId==="suzune"?["thorn_ring","root_mark","regrowth","petal_lance","flower_cage"]:["lightning_mark","chain_bolts","overcharge_dash","cross_strike","storm_pillars"];
  return {id,name:ch.name+"／最終対抗者",kind:"STAGE 10 FINAL RIVAL",color:ch.color,light:ch.accent,appearance:BOSS_VISUAL_INFO[charId==="suzune"?"rival_suzune":"rival_soka"],ability:"プレイヤーが選ばなかったキャラクターの固有能力を基にした5種類の攻撃を使う。",actions:acts.map(a=>({name:a,desc:BOSS_ACTION_INFO[a]||"相手の固有能力を応用した攻撃。"})),stats:`最終ボス ／ 基礎HP ${ch.hp*18} ／ 移動 ${Math.round(ch.speed*.78)} ／ 攻撃 ${Math.round(ch.damage*1.35)}`};
 }
 return null;
}
function getAllEnemyCodexRecords(){return [...Object.keys(ENEMY_TYPES),...BOSS_TYPES.map(b=>b.id),"rival_suzune","rival_soka"].map(getEnemyCodexRecord).filter(Boolean)}
// Render the very same pixel-art enemy used during gameplay into a small portrait for the codex.
function renderEnemyCodexSprite(record){
 const def=ENEMY_TYPES[record.id]||null,boss=BOSS_TYPES.find(b=>b.id===record.id)||null;
 let visual=def?.visual||"shade",behavior=def?.behavior||"chase",scale=def?.scale||1.25;
 let bossArt=boss?.art||null,color=def?.color||boss?.color||record.color,light=def?.light||boss?.light||record.light,dark=def?.dark||boss?.dark||"#211a2b";
 let isBoss=!!boss,threat=def?.threat||10,radius=def?.radius||boss?.radius||22;
 if(record.id==="rival_suzune"||record.id==="rival_soka"){
  const rival=record.id.endsWith("suzune")?"suzune":"soka",ch=CHARACTERS[rival];
  isBoss=true;bossArt=rival==="suzune"?"rival_suzune":"rival_soka";color=ch.color;light=ch.accent;dark=rival==="suzune"?"#3b2638":"#142b43";scale=1.18;radius=34;behavior="boss";
 }
 const sprite=document.createElement("canvas");sprite.width=160;sprite.height=144;
 const previousCtx=ctx;ctx=sprite.getContext("2d");
 try{
  ctx.clearRect(0,0,sprite.width,sprite.height);
  const bg=ctx.createLinearGradient(0,0,0,sprite.height);bg.addColorStop(0,"#101b2d");bg.addColorStop(1,"#070d18");ctx.fillStyle=bg;ctx.fillRect(0,0,sprite.width,sprite.height);
  ctx.globalAlpha=.16;ctx.strokeStyle=light;ctx.lineWidth=1;ctx.beginPath();ctx.arc(80,73,55,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(80,73,43,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  drawEnemy({x:80,y:86,r:radius,hp:1,maxHp:1,speed:0,damage:0,hit:0,type:record.id,behavior,color,light,dark,visual,scale:isBoss?1.22:2.05,threat,phase:0,anim:0,boss:isBoss,bossArt});
 }finally{ctx=previousCtx}
 return sprite.toDataURL("image/png");
}
function buildEnemyCodex(){
 const all=getAllEnemyCodexRecords(),found=all.filter(r=>!!discoveredEnemyIds[r.id]);
 const filtered=found.filter(r=>enemyBookTab==="all"?true:enemyBookTab==="enemy"?r.kind==="通常敵":r.kind!=="通常敵");
 const summary=$("enemyBookSummary");if(summary)summary.textContent=`発見済み ${found.length} 体　｜　撃破した敵だけが記録されます。`;
 const list=$("enemyBookList");if(!list)return;
 if(!filtered.length){list.innerHTML=`<div class="enemy-codex-empty"><b>NO DATA / 未登録</b><span>${found.length?"この分類の敵はまだ発見していません。":"敵を倒すと、実際のドット絵・外見・能力・攻撃特性がここに記録されます。"}</span></div>`}
 else list.innerHTML=filtered.map(r=>{const sprite=renderEnemyCodexSprite(r);return `<article class="enemy-codex-card" style="--codex-color:${r.color||"#8da0bf"};--codex-light:${r.light||"#e5efff"}"><div class="enemy-codex-head"><span class="enemy-codex-emblem">${r.kind==="ボス"||r.kind.includes("RIVAL")?"♛":"◆"}</span><div><b>${r.name}</b><small>${r.kind}</small></div></div><div class="enemy-codex-portrait"><img src="${sprite}" alt="${r.name}のゲーム内ドット絵" width="160" height="144"></div><div class="enemy-codex-detail"><p><strong>外見</strong>${r.appearance}</p><p><strong>能力</strong>${r.ability}</p>${r.special?`<p><strong>固有特性</strong>${r.special}</p>`:""}${r.actions?`<div class="enemy-codex-actions"><strong>攻撃パターン / ${r.actions.length}</strong><ol>${r.actions.map(a=>`<li><b>${BOSS_ACTION_NAMES[a.name]||a.name.replaceAll("_"," ")}</b>：${a.desc}</li>`).join("")}</ol></div>`:""}<p class="enemy-codex-stats">${r.stats}</p></div></article>`}).join("");
 document.querySelectorAll(".enemy-codex-tab").forEach(b=>b.classList.toggle("active",b.dataset.enemyTab===enemyBookTab));
}
function openEnemyCodex(fromPause=false){
 let back=fromPause?"pause":getHomeReturnTarget();
 if(state==="playing"){pauseGame();back="pause"}
 else if(state==="paused")back="pause";
 buildEnemyCodex();ui.enemyBook.dataset.return=back;
 if(back==="pause")show(ui.pause,false);
 show(ui.enemyBook,true);
}
document.querySelectorAll(".enemy-codex-tab").forEach(b=>b.addEventListener("click",()=>{enemyBookTab=b.dataset.enemyTab;buildEnemyCodex();sfx("ui")}));
$("enemyBookBtn").onclick=()=>openEnemyCodex(false);$("pauseEnemyBookBtn").onclick=()=>openEnemyCodex(true);
$("enemyBookClose").onclick=()=>{const back=ui.enemyBook.dataset.return||"menu";returnToNavigationScreen(back);sfx("ui")};


function rankOf(id){return abilityLevels[id]||0}
function getUpgrade(id){return upgrades[id]||0}
function xpRequirementForLevel(nextLevel){
 const lv=Math.max(2,Math.floor(nextLevel));
 const baseForLevel=n=>Math.floor(12+n*2.6+Math.pow(n,1.55)*.55);
 // Level 1-25 keeps the familiar curve; after 25, each level becomes a much larger milestone.
 if(lv<=25)return Math.max(18,baseForLevel(lv));
 const at25=baseForLevel(25),beyond=lv-25;
 return Math.max(18,Math.floor(at25+beyond*7+Math.pow(beyond,1.5)*1.8));
}
function eligibleAbilities(){return ABILITIES.filter(a=>(a.owner==="all"?(ownedCommonAbilityIds.has(a.id)&&deckAbilityIds.includes(a.id)):a.owner===selected)&&!a.id.startsWith("fusion_")&&!consumedAbilityIdsThisRun.has(a.id)&&rankOf(a.id)<5)}
function abilityChoiceWeight(a,hasSummon=SUMMON_ABILITY_IDS.some(id=>rankOf(id)>0)){
 const isSummon=SUMMON_ABILITY_IDS.includes(a.id),owned=rankOf(a.id)>0;
 // First summon is ultra-rare: each unowned summon weighs exactly 1/100 of a normal ability.
 // After the first summon, new summon species become high-priority choices.
 if(isSummon&&!owned)return hasSummon?2.6:.01;
 let w=owned?1.48:1;
 if(!isSummon&&COMBOS.some(c=>(c.owner==="all"||c.owner===selected)&&c.needs.includes(a.id)&&c.needs.some(id=>rankOf(id)>0)))w+=.22;
 return w;
}
function weightedAbilityChoices(){
 const list=eligibleAbilities(),hasSummon=SUMMON_ABILITY_IDS.some(id=>rankOf(id)>0),weights=list.map(a=>abilityChoiceWeight(a,hasSummon));
 const picks=[];
 while(picks.length<3&&list.length){
  let total=weights.reduce((s,v)=>s+v,0),roll=Math.random()*total,index=0;
  for(;index<weights.length-1;index++){roll-=weights[index];if(roll<=0)break}
  picks.push(list.splice(index,1)[0]);weights.splice(index,1);
 }
 return picks;
}
const EVOLUTION_NAMES={
 damage:"崩壊兵装",rate:"超速連射",maxHp:"不滅血核",speed:"瞬影機動",range:"極限照準",armor:"絶対装甲",magnet:"星喰い磁場",blood:"血脈炉心",maxBlood:"血脈炉心",regen:"再生障壁",healOnKill:"捕食障壁",levelHeal:"成長障壁",emergencyHeal:"緊急障壁",garden:"常春結界",rose:"血花結界",herb:"薬草結界",multishot:"無限斉射",pierce:"万象貫通",critChance:"必中の眼",critDamage:"致命の煌めき",projectileSpeed:"光速弾道",projectileSize:"巨弾機構",explosion:"超新星爆裂",shield:"多重防壁",skillPower:"神域出力",skillCooldown:"連続神技",fieldRadius:"領域支配",fieldDuration:"永続領域",storm:"雷帝顕現",chain:"無限連鎖",surge:"臨界蓄電"
};
function evolutionInfo(a){
 const title=EVOLUTION_NAMES[a.stat]||"限界突破";
 const desc=(/regen|healOnKill|levelHeal|emergencyHeal|garden/.test(a.stat))?"回復能力を防護エネルギーへ変換。最大HPと防壁を獲得する。":"能力の制御限界を解除し、固有効果を大幅に増幅する。";
 return {title,name:`${a.name}・${title}`,desc};
}
function showEvolutionBanner(a){
 const info=evolutionInfo(a),el=$("evolutionBanner");
 $("evolutionName").textContent=info.name;$("evolutionDesc").textContent=info.desc;
 el.classList.remove("show");void el.offsetWidth;el.classList.add("show");
 clearTimeout(showEvolutionBanner._timer);showEvolutionBanner._timer=setTimeout(()=>el.classList.remove("show"),1900);
}
function applyEvolution(a){
 const stat=a.stat;
 const recoveryStats=["regen","healOnKill","levelHeal","emergencyHeal","garden"];
 if(recoveryStats.includes(stat)){
  // Recovery evolutions trade endless healing for a limited defensive burst.
  upgrades.shield=Math.min(5,(upgrades.shield||0)+2);
  player.maxHp+=14;
  floatText(player.x,player.y-30,"BLOOD BARRIER +2","#a9e9ff");
 }else switch(stat){
  case "damage":player.damage*=1.32;break;
  case "rate":player.rate*=.80;break;
  case "maxHp":player.maxHp*=1.18;break;
  case "speed":player.speed*=1.18;break;
  case "range":player.range*=1.22;break;
  case "armor":upgrades.armor=Math.min(1.5,(upgrades.armor||0)+.22);break;
  case "evasion":upgrades.evasion=Math.min(.52,(upgrades.evasion||0)+.10);break;
  case "critChance":upgrades.critChance=Math.min(.65,(upgrades.critChance||0)+.10);break;
  case "magnet":upgrades.magnet=(upgrades.magnet||0)+120;break;
  case "blood":case "maxBlood":player.maxBlood*=1.22;player.blood=Math.min(player.maxBlood,player.blood+player.maxBlood*.12);break;
  case "multishot":upgrades.multishot=Math.min(5,(upgrades.multishot||0)+1);break;
  case "pierce":upgrades.pierce=(upgrades.pierce||0)+3;break;
  case "shield":upgrades.shield=Math.min(5,(upgrades.shield||0)+2);break;
  case "skillPower":upgrades.skillPower=(upgrades.skillPower||0)+.36;break;
  default:{
   const current=upgrades[stat]||0;
   if(current>0)upgrades[stat]=current*1.42;
   else upgrades[`evolved_${stat}`]=(upgrades[`evolved_${stat}`]||0)+1;
  }
 }
 // Every evolution gives a small global output increase, but not extra HP recovery.
 player.damage*=1.05;
 player.invuln=Math.max(player.invuln,.5);
 const color=CHARACTERS[selected].color||"#ffe49b";
 burst(player.x,player.y,color,76);burst(player.x,player.y,CHARACTERS[selected].accent||"#ffffff",36);
 addVfx(player.x,player.y,"evolution",color,5.2,1.12);
 addVfx(player.x,player.y,"nova","#fff2bf",4.3,.96);
 addVfx(player.x,player.y,"ring",CHARACTERS[selected].accent||color,3.6,.82);
 flash=.42;shake=15;
 showEvolutionBanner(a);sfx("final");
}
function applyAbility(a){
 const old=rankOf(a.id),rank=Math.min(5,old+1),base=a.value===undefined?1:a.value;
 const n=base*(old===0?1:1.18);
 abilityLevels[a.id]=rank;
 abilityAcquisitionOrder.push(a.id);if(abilityAcquisitionOrder.length>600)abilityAcquisitionOrder.splice(0,abilityAcquisitionOrder.length-600);
 if(String(a.stat||"").startsWith("elem_")){
  const current=upgrades[a.stat]||0;
  // Diminishing returns prevent collecting many same-element cards from multiplying proc damage without limit.
  upgrades[a.stat]=Math.min(1.25,current+n/(1+current*.78));
 }else switch(a.stat){
  case "damage":player.damage*=1+n;break;
  case "rate":player.rate=Math.max(.10,player.rate*Math.max(.68,1-n));break;
  case "speed":player.speed*=1+n;break;
  case "range":player.range*=1+n;break;
  case "maxHp":player.maxHp*=1+n;player.hp=Math.min(player.maxHp,player.hp+player.maxHp*n*.20);break;
  case "maxBlood":case "blood":player.maxBlood*=1+n;player.blood=Math.min(player.maxBlood,player.blood+player.maxBlood*.12);break;
  case "shield":upgrades.shield=Math.min(5,(upgrades.shield||0)+1);break;
  default:upgrades[a.stat]=(upgrades[a.stat]||0)+n;break;
 }
 if(a.stat==="armor")upgrades.armor=Math.min(1.1,upgrades.armor);
 if(a.stat==="evasion")upgrades.evasion=Math.min(.42,upgrades.evasion);
 if(a.stat==="damageResist")upgrades.damageResist=Math.min(.5,upgrades.damageResist);
 if(a.stat==="critChance")upgrades.critChance=Math.min(.5,upgrades.critChance);
 if(rank===5&&old<5){
  player.maxHp+=10;player.hp=Math.min(player.maxHp,player.hp+3);
  player.blood=Math.min(player.maxBlood,player.blood+8);
  applyEvolution(a);
  toast(`${a.name}：RANK 5／固有進化！`);
 }else if(old){toast(`${a.name}：RANK ${rank}`)}
 const upgradeColor=(/crit|damage|multishot|pierce|explosion|projectile|chain|storm|burst|overload|burn|poison/i.test(a.stat)?"#ffb36c":selected==="suzune"?"#e5d17e":"#70dcff");
 if(rank<5){burst(player.x,player.y,upgradeColor,24);addVfx(player.x,player.y,"ring",upgradeColor,rank===1?1.9:2.2,.62);addVfx(player.x,player.y,"nova",CHARACTERS[selected].accent||"#ffffff",1.25,.52);addVfx(player.x,player.y,"spark",CHARACTERS[selected].accent||"#ffffff",1.25,.48);flash=Math.max(flash,.09);shake=Math.max(shake,3.4)}
 showAbilityAcquisition(a,rank);sfx("upgrade");checkCombos();updateHud();
}
function showAbilityAcquisition(a,rank){
 if(!player||!a)return;
 const stat=String(a.stat||"").toLowerCase(),name=String(a.name||"");
 let color="#ffb36c",second="#fff0bf",shape="abilitySigil";
 if(/leaf|flower|garden|rose|herb|thorn|poison|bloom|deadleaf/i.test(stat+name)){color="#e4d27b";second="#b8e9a2";shape="flowerSeal"}
 else if(/storm|lightning|chain|shock|thunder|overdrive|arc/i.test(stat+name)){color="#75dcff";second="#f4fdff";shape="thunderCrest"}
 else if(/armor|shield|hp|blood|regen|heal|resist|evasion/i.test(stat+name)){color="#9cdfff";second="#fff4d8";shape="abilityHalo"}
 else if(/speed|range|magnet|gravity|slow|knock/i.test(stat+name)){color="#bb9cff";second="#f1d9ff";shape="abilitySpiral"}
 const power=1+rank*.28;
 burst(player.x,player.y,color,Math.min(48,20+rank*5));
 addVfx(player.x,player.y,shape,color,2.0*power,.72+rank*.035,rand(0,Math.PI*2));
 addVfx(player.x,player.y,"nova",second,1.45*power,.58);
 addVfx(player.x,player.y,"ring",color,2.3*power,.75);
 for(let i=0;i<8+rank;i++){const a0=i*Math.PI*2/(8+rank),rr=36+rank*7;addBeam(player.x+Math.cos(a0)*12,player.y+Math.sin(a0)*12,player.x+Math.cos(a0)*rr,player.y+Math.sin(a0)*rr,color,1.7,.24)}
 flash=Math.max(flash,rank>=5?.30:.13+rank*.025);shake=Math.max(shake,rank>=5?13:3+rank*.8);
 floatText(player.x,player.y-player.r-18,rank>=5?"LIMIT BREAK":`RANK ${rank} UP`,second);
}
function triggerSummonFusionCinematic(){
 if(fusionSummonCinematicPlayed||!player)return;
 fusionSummonCinematicPlayed=true;
 const colors=["#78eaff","#9c72ff","#f4d1ff","#4c8dff","#ffffff"];
 // Five nested sigils, five arrival gates and a radial convergence.
 for(let i=0;i<5;i++){
  addVfx(player.x,player.y,"abilitySigil",colors[i],4.6+i*.62,1.35+i*.10,i*Math.PI/5);
  addVfx(player.x,player.y,"ring",colors[(i+2)%colors.length],3.8+i*.42,1.25+i*.08);
  const a=i*Math.PI*2/5-Math.PI/2,px=player.x+Math.cos(a)*150,py=player.y+Math.sin(a)*150;
  addVfx(px,py,"nova",colors[i],2.6,1.05);addVfx(px,py,"starBurst","#ffffff",1.9,.82);
 }
 for(let i=0;i<32;i++){const a=i*Math.PI*2/32;addBeam(player.x,player.y,player.x+Math.cos(a)*310,player.y+Math.sin(a)*310,colors[i%colors.length],3.4,.95)}
 addVfx(player.x,player.y,"evolution","#9d7bff",7.4,1.65);
 addVfx(player.x,player.y,"nova","#e8d2ff",8.0,1.45);
 addVfx(player.x,player.y,"starBurst","#ffffff",5.5,1.15);
 burst(player.x,player.y,"#a8eaff",220);
 flash=Math.max(flash,.78);shake=Math.max(shake,28);sfx("final");
 floatText(player.x,player.y-player.r-68,"FIVEFOLD SUMMON ／ 万魔統皇","#f1e5ff");
 toast("五体合成成立――万魔統皇、顕現！");
}
function checkCombos(){
 const comboGap=c=>{const ix=c.needs.map(id=>abilityAcquisitionOrder.lastIndexOf(id));if(ix.some(i=>i<0))return 9999;return Math.max(...ix)-Math.min(...ix)};
 const comboLatest=c=>Math.max(...c.needs.map(id=>abilityAcquisitionOrder.lastIndexOf(id)));
 const ordered=[...COMBOS].sort((a,b)=>Number(b.id==="fusion_summon_king")-Number(a.id==="fusion_summon_king")||comboGap(a)-comboGap(b)||comboLatest(b)-comboLatest(a));
 for(const c of ordered){
  if(c.owner!=="all"&&c.owner!==selected)continue;
  if(activeCombos[c.id]||!c.needs.every(id=>rankOf(id)>0))continue;
  const fusion=ABILITIES.find(a=>a.id===c.id);
  if(!fusion)continue;
  const inherited=Math.max(...c.needs.map(id=>rankOf(id)));
  const fusionRank=c.id==="fusion_summon_king"?5:inherited;
  // Ingredients are consumed. Their ranks are transferred to the new fusion ability.
  for(const id of c.needs){
   const source=ABILITIES.find(a=>a.id===id);
   consumedAbilityIdsThisRun.add(id);
   if(source){
    delete abilityLevels[id];
    abilityAcquisitionOrder=abilityAcquisitionOrder.filter(aid=>aid!==id);
    if(String(source.stat||"").startsWith("elem_")){
     let value=0;const rankCounts={};
     for(const aid of abilityAcquisitionOrder){const other=ABILITIES.find(a=>a.id===aid);if(!other||other.stat!==source.stat||!rankOf(aid))continue;const prior=rankCounts[aid]||0;const n=(other.value===undefined?1:other.value)*(prior===0?1:1.18);value=Math.min(1.25,value+n/(1+value*.78));rankCounts[aid]=prior+1}
     if(value>0)upgrades[source.stat]=value;else delete upgrades[source.stat];
    }else{
     const otherSameStat=ABILITIES.some(a=>a.id!==id&&a.stat===source.stat&&rankOf(a.id)>0);
     if(!otherSameStat)delete upgrades[source.stat];
    }
   }
  }
  abilityLevels[c.id]=fusionRank;
  upgrades[fusion.stat]=fusionRank;
  activeCombos[c.id]=true;
  if(c.id==="fusion_summon_king"){
   summonEntities=summonEntities.filter(e=>!e.summonId);
   ensureSummonEntity("fusionSummonKing",fusionRank);
   triggerSummonFusionCinematic();
  }
  if(c.id.startsWith("fusion_suzune_")){
   addVfx(player.x,player.y,"flowerSeal","#f0d98a",4.2,1.4);
   addVfx(player.x,player.y,"nova","#d9f3a1",3.6,1.2);
   for(let i=0;i<36;i++){const a=i*Math.PI*2/36;addBeam(player.x,player.y,player.x+Math.cos(a)*220,player.y+Math.sin(a)*220,"#d9d28a",2.8,.75)}
   shake=Math.max(shake,16);
  }else if(c.id.startsWith("fusion_soka_")){
   addVfx(player.x,player.y,"thunderCrest","#75e7ff",4.5,1.4);
   addVfx(player.x,player.y,"nova","#f4ffff",3.8,1.15);
   for(let i=0;i<24;i++){const a=i*Math.PI/12;addBeam(player.x,player.y,player.x+Math.cos(a)*250,player.y+Math.sin(a)*250,"#82eaff",3.4,.65)}
   shake=Math.max(shake,18);
  }else{
   addVfx(player.x,player.y,"abilitySigil",fusion.owner==="suzune"?"#e5d17e":"#8ceaff",3.0,.95);
   addVfx(player.x,player.y,"nova","#ffffff",2.4,.8);
   shake=Math.max(shake,8);
  }
  burst(player.x,player.y,fusion.owner==="suzune"?"#e5d17e":"#8ceaff",48);
  toast(c.id==="fusion_summon_king"?`最上位召喚成立：${fusion.name} ／ RANK ${fusionRank}`:`合成成立：${fusion.name} ／ RANK ${fusionRank}`);
  floatText(player.x,player.y-player.r-30,"FUSION COMPLETE", "#fff1b7");
  sfx("final");
 }
}
function getComboElementKeys(c){return Array.isArray(c.elementKeys)?c.elementKeys:[c.element||"common"]}
function comboTypeKey(c){if(!c.generated)return "fusion";if(["heal","barrier","drain","siphon","fortress"].includes(c.effectType))return "defense";if(["stasis","gravity","blackhole"].includes(c.effectType))return "control";if(c.effectType==="chain")return "chain";if(["volley","beam","orbit","echo","cross","crystal"].includes(c.effectType))return "projectile";return "area"}
function fillBookFilters(records){
 const el=$("bookElementFilter"),ty=$("bookTypeFilter"),ra=$("bookRarityFilter");if(!el||!ty||!ra)return;
 if(bookTab==="fusion"){
  const ekeys=[...new Set(records.flatMap(getComboElementKeys))],types=[...new Set(records.map(comboTypeKey))];
  el.innerHTML='<option value="all">すべての属性</option>'+ekeys.sort().map(k=>`<option value="${k}">${ABILITY_ELEMENT_LABELS[k]||k}</option>`).join("");
  ty.innerHTML='<option value="all">すべてのタイプ</option>'+types.map(k=>`<option value="${k}">${ABILITY_TYPE_LABELS[k]||k}</option>`).join("");
  ra.innerHTML='<option value="all">すべてのレア度</option><option value="FUSION">合成能力</option>';
  if(!ekeys.includes(bookElementFilter))bookElementFilter="all";if(!types.includes(bookTypeFilter))bookTypeFilter="all";bookRarityFilter="all";
 }else fillAbilityFilterOptions("bookElementFilter","bookTypeFilter","bookRarityFilter",records);
 el.value=bookElementFilter;ty.value=bookTypeFilter;ra.value=bookRarityFilter;
}
function buildBook(){
 const list=$("bookList");if(!list)return;
 if(bookTab==="fusion"){
  fillBookFilters(COMBOS);
  const filtered=COMBOS.filter(c=>{
   const ingredients=c.needs.map(id=>ABILITIES.find(x=>x.id===id)).filter(Boolean);
   const hay=`${c.name} ${c.desc} ${c.id} ${ingredients.map(x=>`${x.name} ${x.desc}`).join(" ")}`.toLocaleLowerCase();
   return (!bookSearchText||hay.includes(bookSearchText.toLocaleLowerCase()))&&(bookElementFilter==="all"||getComboElementKeys(c).includes(bookElementFilter))&&(bookTypeFilter==="all"||comboTypeKey(c)===bookTypeFilter);
  });
  const page=paged(filtered,bookPage,BOOK_PAGE_SIZE);bookPage=page.page;
  list.innerHTML=page.items.map(c=>{
   const a=ABILITIES.find(x=>x.id===c.id),done=!!activeCombos[c.id],needs=c.needs.map(id=>ABILITIES.find(y=>y.id===id)?.name||id).join(" ＋ ");
   const fusionRank=rankOf(c.id),effectLabel=c.generated?({nova:"広域爆発",chain:"連鎖攻撃",stasis:"領域制圧",volley:"弾幕斉射",gravity:"引力圧縮",heal:"生命還元",barrier:"守護共鳴",meteor:"降星連打",beam:"貫通光線",bloom:"散華領域"}[c.effectType]||"複合効果"):"固有合成";
   const kingDetail=c.id==="fusion_summon_king"?"<br>攻撃パターン：①全体連続攻撃 ②眷属召喚 ③広域魔法陣 ④超高威力単体攻撃 ⑤終焉の領域<br>合成時はRANK 5で顕現。召喚眷属は全員RANK 5の味方。ボス級サイズで広域攻撃を連続発動する。":"";
   const attr=getComboElementKeys(c).map(k=>ABILITY_ELEMENT_LABELS[k]||k).join(" × ");
   return `<article class="book-item fusion-entry ${done?"fusion-owned":""}"><b>${a?.icon||c.icon||"✧"} ${c.name}${done?` <span style="color:#f0d57c">◆ 合成済み RANK ${fusionRank}</span>`:""}</b><small>${c.desc}<br>素材：${needs}<br>効果タイプ：${effectLabel}　／　属性：${attr}<br>合成時：素材能力を消費し、高い方のランクを継承${kingDetail}</small></article>`;
  }).join("")||`<div class="collection-empty">条件に一致する合成能力がありません。</div>`;
  const summary=$("bookFilterSummary");if(summary)summary.textContent=`合成能力 ${filtered.length} / ${COMBOS.length} 種　｜　このページ ${page.items.length} 件`;
  renderPager("bookPager",page.total,page.page,BOOK_PAGE_SIZE);
 }else{
  const records=ABILITIES.filter(a=>!a.id.startsWith("fusion_")&&(bookTab==="all"?a.owner==="all":a.owner===bookTab));
  fillBookFilters(records);
  const filtered=records.filter(a=>abilityMatchesFilters(a,bookSearchText,bookElementFilter,bookTypeFilter,bookRarityFilter));
  const page=paged(filtered,bookPage,BOOK_PAGE_SIZE);bookPage=page.page;
  list.innerHTML=page.items.map(a=>{const evolved=rankOf(a.id)>=5,ev=evolved?evolutionInfo(a):null,sm=SUMMON_ABILITY_DEFS[a.id],locked=!!a.gachaLocked&&!ownedCommonAbilityIds.has(a.id),element=ABILITY_ELEMENT_LABELS[abilityElementKey(a)]||"共通",type=ABILITY_TYPE_LABELS[abilityTypeKey(a)]||"支援";return `<article class="book-item ${locked?"gacha-locked-entry":""}"><b>${a.icon} ${a.name}${a.rarity?` <span class="gacha-rarity-tag rarity-${a.rarity.toLowerCase()}">${a.rarity}</span>`:""}${locked?` <span class="locked-tag">未解放</span>`:""}${evolved?` <span style="color:#f0d57c">◆ EVOLVED</span>`:""}</b><small>${a.desc}${locked?`<br>解放方法：ガチャから獲得。`:""}${sm?`<br><strong>固有能力：</strong>${sm.skillName} — ${sm.skillDesc}<br><strong>役割：</strong>${sm.role}`:""}${state!=="menu"&&rankOf(a.id)?`<br>取得ランク：${rankOf(a.id)} / 5`:""}${evolved?`<br>進化形態：${ev.name}<br>${ev.desc}`:""}<span class="ability-meta"><em>${element}</em><em>${type}</em><em>${a.rarity||"初期能力"}</em></span></small></article>`}).join("")||`<div class="collection-empty">条件に一致する能力がありません。</div>`;
  const summary=$("bookFilterSummary");if(summary)summary.textContent=`表示 ${filtered.length} / ${records.length} 種　｜　このページ ${page.items.length} 件`;
  renderPager("bookPager",page.total,page.page,BOOK_PAGE_SIZE);
 }
 document.querySelectorAll(".book-tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===bookTab));
 const badge=$("fusionCountBadge");if(badge)badge.textContent=COMBOS.length.toLocaleString();
}
document.querySelectorAll(".book-tab").forEach(b=>b.addEventListener("click",()=>{bookTab=b.dataset.tab;bookPage=0;bookSearchText="";if($("bookSearch"))$("bookSearch").value="";bookElementFilter="all";bookTypeFilter="all";bookRarityFilter="all";buildBook();sfx("ui")}));
$("bookSearch")?.addEventListener("input",e=>{bookSearchText=e.target.value;bookPage=0;buildBook()});
for(const [id,key] of [["bookElementFilter","element"],["bookTypeFilter","type"],["bookRarityFilter","rarity"]])$(id)?.addEventListener("change",e=>{if(key==="element")bookElementFilter=e.target.value;else if(key==="type")bookTypeFilter=e.target.value;else bookRarityFilter=e.target.value;bookPage=0;buildBook()});
$("bookPager")?.addEventListener("click",e=>{const b=e.target.closest("[data-page-step]");if(!b||b.disabled)return;bookPage=Math.max(0,bookPage+Number(b.dataset.pageStep||0));buildBook()});
function openBook(fromPause=false){
 let back=fromPause?"pause":getHomeReturnTarget();
 if(state==="playing"){pauseGame();back="pause"}
 else if(state==="paused")back="pause";
 buildBook();ui.book.dataset.return=back;
 if(back==="pause")show(ui.pause,false);
 show(ui.book,true);
}
$("bookBtn").onclick=()=>openBook(false);$("pauseBookBtn").onclick=()=>openBook(true);
$("bookClose").onclick=()=>{const back=ui.book.dataset.return||"menu";returnToNavigationScreen(back);sfx("ui")};
function openHelp(fromPause=false){
 let back=fromPause?"pause":(ui.settings&&!ui.settings.classList.contains("hidden")?"settings":getHomeReturnTarget());
 if(state==="playing"){pauseGame();back="pause"}
 else if(state==="paused")back="pause";
 ui.help.dataset.return=back;if(back==="pause")show(ui.pause,false);show(ui.help,true);
}
$("helpBtn").onclick=()=>{sfx("ui");openHelp(false)};
$("pauseHelpBtn").onclick=()=>{sfx("ui");openHelp(true)};
$("helpClose").onclick=()=>{const back=ui.help.dataset.return||"menu";returnToNavigationScreen(back);sfx("ui")};
function openSettings(fromPause=false){
 let back=fromPause?"pause":"menu";
 if(state==="playing"){pauseGame();back="pause"}
 else if(state==="paused")back="pause";
 settingsReturnTo=back;ui.settings.dataset.return=back;
 if(back==="pause")show(ui.pause,false);
 applyControlSettings();applyGameplaySettings();syncSoundControls();syncBgmPreferenceControls();show(ui.settings,true);sfx("ui");
}
const COMMAND_USAGE_KEY="bw_command_usage_v2";
let commandReturnTo="settings",commandBoostInterval=null;
function readCommandUsage(){try{const v=JSON.parse(localStorage.getItem(COMMAND_USAGE_KEY)||"{}");return v&&typeof v==="object"?v:{}}catch(e){return {}}}
function persistCommandUsage(v){try{localStorage.setItem(COMMAND_USAGE_KEY,JSON.stringify(v))}catch(e){console.warn("Command usage could not be saved",e)}}
function allCommandDefinitions(){return Array.isArray(window.BW_COMMAND_CODES)?window.BW_COMMAND_CODES:[]}
async function hashCommandCode(value){
 const bytes=new TextEncoder().encode(String(value||"").toLowerCase());
 if(!window.crypto?.subtle)throw new Error("このブラウザでは安全なコード照合を利用できません。HTTPSで開いてください。");
 const digest=await window.crypto.subtle.digest("SHA-256",bytes);
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
}
function refreshCommandPanel(){
 updateCoinDisplays();const status=$("coinBoostStatus"),boost=getActiveCoinBoost();
 if(status)status.textContent=boost.multiplier>1?`コイン倍率：×${boost.multiplier} ／ 残り ${formatRemainingTime(boost.expiresAt-Date.now())}`:"コイン倍率：通常";
}
function openCommandPanel(){
 commandReturnTo=ui.settings.classList.contains("hidden")?(state==="paused"?"pause":"menu"):"settings";
 show(ui.settings,false);show($("commandPanel"),true);refreshCommandPanel();
 if(commandBoostInterval!==null)clearInterval(commandBoostInterval);
 commandBoostInterval=setInterval(()=>{if($("commandPanel").classList.contains("hidden")){clearInterval(commandBoostInterval);commandBoostInterval=null}else refreshCommandPanel()},1000);
 $("commandRedeemMessage").textContent="コードには使用回数制限があります。英小文字と数字で入力してください。";
}
function closeCommandPanel(){
 if(commandBoostInterval!==null)clearInterval(commandBoostInterval);commandBoostInterval=null;
 show($("commandPanel"),false);if(commandReturnTo==="settings")show(ui.settings,true);else returnToNavigationScreen(commandReturnTo);
}
function grantCommandReward(def){
 const amount=Math.max(0,Math.floor(Number(def.amount)||0)),tickets=Math.max(0,Math.floor(Number(def.tickets)||0));
 if(def.type==="coins")coinBalance+=amount;
 else if(def.type==="equipmentTicket")equipmentTickets+=Math.max(1,tickets||amount||1);
 else if(def.type==="coinMultiplier"){
  const multiplier=Math.max(2,Math.min(100,Math.floor(Number(def.multiplier)||100))),hours=Math.max(1,Math.min(720,Number(def.hours)||24))*3600000,now=Date.now();
  const active=getActiveCoinBoost();coinBoost={multiplier:Math.max(multiplier,active.multiplier),expiresAt:Math.max(now,active.expiresAt)+hours};
 }else if(def.type==="bundle"){
  coinBalance+=amount;equipmentTickets+=Math.max(1,tickets||1);
  if(Number(def.multiplier)>1){const now=Date.now(),active=getActiveCoinBoost(),hours=Math.max(1,Math.min(720,Number(def.hours)||24))*3600000;coinBoost={multiplier:Math.max(active.multiplier,Math.min(100,Math.floor(Number(def.multiplier)||1))),expiresAt:Math.max(now,active.expiresAt)+hours}}
 }else return false;
 persistGachaMeta();updateCoinDisplays();return true;
}
async function redeemCommand(){
 const input=$("commandCodeInput"),message=$("commandRedeemMessage"),button=$("commandRedeemBtn");
 const code=String(input?.value||"").trim().toLowerCase();
 if(!/^[a-z0-9]{8,16}$/.test(code)){if(message)message.textContent="コード形式が正しくありません。英小文字と数字を8〜16文字で入力してください。";return}
 if(button)button.disabled=true;
 try{
  const hash=await hashCommandCode(code),def=allCommandDefinitions().find(x=>String(x.hash||"").toLowerCase()===hash);
  if(!def){if(message)message.textContent="このコードは登録されていないか、有効ではありません。";sfx("damage");return}
  const usage=readCommandUsage(),used=Math.max(0,Number(usage[hash])||0),maxUses=Math.max(0,Math.floor(Number(def.maxUses)||0));
  if(maxUses>0&&used>=maxUses){if(message)message.textContent="このコードは使用上限に達しています。";sfx("damage");return}
  if(def.type==="dataReset"){
   const accepted=window.confirm("【ゲームデータリセット】\n所持コイン・能力・装備・ガチャ回数・ステージ進行・敵図鑑・称号・ミニゲーム記録を、このブラウザから削除します。\n操作設定とコマンド使用履歴は保持します。\nこの操作は取り消せません。本当に実行しますか？");
   if(!accepted){if(message)message.textContent="データリセットをキャンセルしました。データは変更されていません。";return}
   usage[hash]=used+1;persistCommandUsage(usage);
   const resetKeys=[GACHA_META_KEY,STAGE_SAVE_KEY,ENEMY_CODEX_KEY,"bw_survival_records_v09","bw_survival_lifetime_v1","bw_survival_titles_v1","bw_survival_equipped_title_v1",MINI_DAILY_KEY,MINI_SLOT_KEY,MINI_SLOT_BEST_KEY,MINI_HIGHLOW_RECORD_KEY,MINI_ROULETTE_STAKE_KEY,BGM_PREFERENCE_KEY];
   let resetCount=0;for(const key of resetKeys){try{localStorage.removeItem(key);resetCount++}catch(e){console.warn("Save key reset failed",key,e)}}
   if(message)message.textContent=`ゲームデータ ${resetCount} 項目をリセットしました。画面を再読み込みします……`;
   if(input)input.value="";
   setTimeout(()=>window.location.reload(),650);
   return;
  }
  if(!grantCommandReward(def)){if(message)message.textContent="このコードの報酬設定が正しくありません。";return}
  usage[hash]=used+1;persistCommandUsage(usage);
  let detail="特別報酬を受け取りました。";
  if(def.type==="coins")detail=`${amountText(def.amount)} COIN を受け取りました。`;
  else if(def.type==="equipmentTicket")detail=`装備確定ガチャチケットを ${Math.max(1,Number(def.tickets)||Number(def.amount)||1)} 枚受け取りました。`;
  else if(def.type==="coinMultiplier")detail=`コイン獲得量が ${Math.max(2,Number(def.multiplier)||100)} 倍になりました。`;
  else if(def.type==="bundle")detail=`${amountText(def.amount)} COIN と装備確定チケット${Math.max(1,Number(def.tickets)||1)}枚を受け取りました。`;
  if(message)message.textContent=`受取成功：${def.label||"特別報酬"} ／ ${detail}${maxUses===0?"（繰り返し使用可能）":`（${usage[hash]}/${maxUses}回）`}`;
  if(input)input.value="";refreshCommandPanel();sfx("upgrade");toast("コマンド報酬を受け取りました");
 }catch(error){if(message)message.textContent=error?.message||"コードの確認に失敗しました。";sfx("damage")}
 finally{if(button)button.disabled=false}
}
function amountText(value){return Math.max(0,Math.floor(Number(value)||0)).toLocaleString()}
$("settingsBtn")?.addEventListener("click",()=>openSettings(false));
$("pauseSettingsBtn").onclick=()=>openSettings(true);
$("settingsClose").onclick=()=>{const back=ui.settings.dataset.return||settingsReturnTo||"menu";returnToNavigationScreen(back);sfx("ui")};
$("commandsOpenBtn")?.addEventListener("click",openCommandPanel);
$("commandCloseBtn")?.addEventListener("click",closeCommandPanel);
$("commandRedeemBtn")?.addEventListener("click",redeemCommand);
$("commandCodeInput")?.addEventListener("keydown",e=>{if(e.key==="Enter")redeemCommand()});
$("commandCopyDataBtn")?.addEventListener("click",()=>copyCommandText($("commandExportSnippet")?.value||""));
// ============================================================
// MODULE / ARCADE DISTRICT — CINEMATIC ARCADE v0.35
// すべて無料・ノーリスク報酬型。音声はユーザー操作後にのみ再生する。
const MINI_DAILY_KEY="bw_arcade_daily_v2",MINI_SLOT_KEY="bw_arcade_slot_v2",MINI_SLOT_BEST_KEY="bw_arcade_slot_skill_best_v1",MINI_HIGHLOW_RECORD_KEY="bw_arcade_highlow_score_v1";
const SLOT_SYMBOLS=[
 {id:"blood",icon:"🩸",label:"BLOOD",tone:"blood"},
 {id:"diamond",icon:"💎",label:"DIAMOND",tone:"diamond"},
 {id:"lightning",icon:"⚡",label:"VOLT",tone:"lightning"},
 {id:"crown",icon:"👑",label:"CROWN",tone:"crown"},
 {id:"moon",icon:"🌙",label:"MOON",tone:"moon"}
];
// ルーレット倍率（重み合計100）。払戻チケット=投入チケット×倍率。
const MINI_ROULETTE_PRIZES=[{multiplier:0,weight:64},{multiplier:.5,weight:22},{multiplier:1,weight:10},{multiplier:2,weight:3},{multiplier:3,weight:.8},{multiplier:5,weight:.2}];
let miniGameReturn="menu",miniGameTab="shooting",miniShootTimer=null,miniMemoryTimer=null;
const MINI_MEMORY_PAIR_COUNT=12;
let miniSlotBusy=false,miniDailyBusy=false;
let miniSlotSession={active:false,stopped:[false,false,false],symbols:[],reels:[],bonus:false,lastResult:"",score:0};
let miniShoot={phase:"idle",round:0,total:5,times:[],falseStarts:0,startAt:0,targetX:50,targetY:50,combo:0,bestCombo:0};
let miniMemory={cards:[],flipped:[],matched:[],moves:0,locked:false,done:false,streak:0,bestStreak:0};
let miniHighLow={current:0,previous:null,round:0,correct:0,streak:0,bestStreak:0,done:true,lastResult:"",resultKind:"",stake:0};
function localDayKey(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function safeMiniJson(key,fallback){try{const v=JSON.parse(localStorage.getItem(key)||"null");return v&&typeof v==="object"?v:fallback}catch(e){return fallback}}
function miniEscape(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function miniWait(ms){return new Promise(resolve=>setTimeout(resolve,Math.max(0,ms)))}
function miniMotionScale(){return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches?.22:1}
function miniTestDuration(normal){return window.BW_TEST_FAST_ARCADE?65:Math.max(80,normal*miniMotionScale())}
function miniSound(type,detail=0){
 if(!audioCtx||soundMuted)return;
 const soundMap={spin:"ui",tick:"slotTick",reelStop:"slotStop",slotPair:"slotPair",slotJackpot:"slotJackpot",slotMiss:"slotMiss",slotCharge:"slotCharge",slotAnticipation:"slotAnticipation",slotClimax:"slotClimax",target:"arcadeTarget",hit:"arcadeHit",early:"arcadeEarly",flip:"cardFlip",match:"memoryMatch",mismatch:"memoryMiss",correct:"highlowCorrect",wrong:"highlowWrong",roulette:"rouletteSpin",rouletteStop:"rouletteStop",rouletteTick:"rouletteTick",win:"arcadeVictory"};
 if(window.BWSound?.play){window.BWSound.play(soundMap[type]||type,{volume:type==="tick"||type==="rouletteTick"?.72:1,rate:type==="tick"?1+detail*.12:1,pan:type==="reelStop"?(detail-1)*.38:0});return;}
 switch(type){
  case "spin":tone(165,.22,"sawtooth",.018,0,58);tone(510,.16,"triangle",.012,.015,175);break;
  case "tick":tone(1350-detail*75,.026,"square",.006,0,800);break;
  case "reelStop":tone(510-detail*62,.075,"triangle",.022,0,detail===2?240:390);tone(980-detail*90,.045,"sine",.009,.018,710);break;
  case "slotPair":[523,659,784].forEach((n,i)=>tone(n,.17,"triangle",.035,i*.065,n*1.12));break;
  case "slotJackpot":[392,523,659,784,1046,1318,1568].forEach((n,i)=>tone(n,.28,"triangle",.042,i*.075,n*1.035));tone(72,.55,"sine",.055,0,42);break;
  case "slotMiss":tone(290,.14,"triangle",.018,0,190);break;
  case "slotCharge":[196,247,294,392].forEach((n,i)=>tone(n,.22,"sawtooth",.018,i*.08,n*1.12));tone(62,.34,"sine",.028,0,44);break;
  case "slotAnticipation":[659,784,988,1175].forEach((n,i)=>tone(n,.19,"triangle",.03,i*.09,n*1.08));break;
  case "slotClimax":[523,659,784,1046,1318,1568].forEach((n,i)=>tone(n,.25,"sine",.04,i*.06,n*1.04));tone(54,.65,"sine",.075,0,34);break;
  case "target":tone(880,.09,"sine",.025,0,1320);break;
  case "hit":tone(1280,.045,"triangle",.028,0,580);tone(1780,.055,"sine",.018,.025,920);break;
  case "early":tone(240,.13,"square",.018,0,115);break;
  case "flip":tone(660,.045,"triangle",.014,0,470);break;
  case "match":[660,880,1175].forEach((n,i)=>tone(n,.15,"sine",.025,i*.055,n*1.08));break;
  case "mismatch":tone(320,.11,"triangle",.018,0,220);break;
  case "correct":[523,784,1046].forEach((n,i)=>tone(n,.13,"triangle",.026,i*.06,n*1.04));break;
  case "wrong":tone(310,.15,"sawtooth",.018,0,165);break;
  case "roulette":[392,494,587,784].forEach((n,i)=>tone(n,.18,"triangle",.026,i*.07,n*1.03));break;
  case "rouletteTick":tone(980,.022,"square",.006,0,720);break;
  case "win":[523,659,784,988].forEach((n,i)=>tone(n,.2,"sine",.03,i*.07,n*1.05));break;
 }
}
function startSlotMotorBed(){
 if(!audioCtx||soundMuted)return ()=>{};
 let source=null,osc=null,noiseGain=null,oscGain=null;
 try{
  const size=Math.max(1,Math.floor(audioCtx.sampleRate*.22)),buffer=audioCtx.createBuffer(1,size,audioCtx.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<size;i++)data[i]=(Math.random()*2-1)*.72;
  source=audioCtx.createBufferSource();source.buffer=buffer;source.loop=true;
  const filter=audioCtx.createBiquadFilter();filter.type="bandpass";filter.frequency.value=940;filter.Q.value=.7;
  noiseGain=audioCtx.createGain();noiseGain.gain.setValueAtTime(.0001,audioCtx.currentTime);noiseGain.gain.exponentialRampToValueAtTime(.016,audioCtx.currentTime+.13);
  source.connect(filter);filter.connect(noiseGain);noiseGain.connect(window.BWSound?.getSfxDestination?.()||audioCtx.destination);source.start();
  osc=audioCtx.createOscillator();osc.type="sawtooth";osc.frequency.setValueAtTime(76,audioCtx.currentTime);osc.frequency.linearRampToValueAtTime(138,audioCtx.currentTime+1.1);
  oscGain=audioCtx.createGain();oscGain.gain.setValueAtTime(.0001,audioCtx.currentTime);oscGain.gain.exponentialRampToValueAtTime(.011,audioCtx.currentTime+.15);osc.connect(oscGain);oscGain.connect(window.BWSound?.getSfxDestination?.()||audioCtx.destination);osc.start();
 }catch(e){console.warn("Arcade audio bed unavailable",e)}
 let stopped=false;
 return ()=>{if(stopped)return;stopped=true;try{const now=audioCtx.currentTime;if(noiseGain)noiseGain.gain.setTargetAtTime(.0001,now,.055);if(oscGain)oscGain.gain.setTargetAtTime(.0001,now,.055);setTimeout(()=>{try{source?.stop();osc?.stop()}catch(e){}},420)}catch(e){}};
}
function miniPulse(selector,className,duration=650){const el=$("miniGameMount")?.querySelector(selector);if(!el)return;el.classList.remove(className);void el.offsetWidth;el.classList.add(className);setTimeout(()=>el.classList.remove(className),duration)}
function miniConfetti(host,count=26){if(!host)return;const layer=document.createElement("div");layer.className="arcade-confetti-layer";for(let i=0;i<count;i++){const bit=document.createElement("i");bit.style.setProperty("--x",`${Math.random()*100}%`);bit.style.setProperty("--delay",`${Math.random()*.45}s`);bit.style.setProperty("--spin",`${Math.floor(Math.random()*540-270)}deg`);bit.style.setProperty("--fall",`${Math.floor(90+Math.random()*180)}px`);layer.appendChild(bit)}host.appendChild(layer);setTimeout(()=>layer.remove(),1900)}
function openMiniGames(){initAudio();miniGameReturn=getHomeReturnTarget();window.BWSound?.playBgm?.(preferredBgm==="auto"?"arcade":preferredBgm,{fade:850});show(ui.menu,false);show($("homeCategoryScreen"),false);show($("miniGames"),true);renderMiniGameHub();sfx("ui")}
function closeMiniGames(){if(miniSlotBusy||miniDailyBusy){toast("演出が終わるまでお待ちください");return}clearMiniTimers();show($("miniGames"),false);if(miniGameReturn==="menu")show(ui.menu,true);else returnToNavigationScreen(miniGameReturn);window.BWSound?.playBgm?.(preferredBgm==="auto"?(state==="playing"?"battle":"menu"):preferredBgm,{fade:650});sfx("ui")}
function clearMiniTimers(){if(miniShootTimer!==null){clearTimeout(miniShootTimer);miniShootTimer=null}if(miniMemoryTimer!==null){clearTimeout(miniMemoryTimer);miniMemoryTimer=null}}
function setMiniGameTab(tab){if((miniSlotBusy||miniDailyBusy)&&tab!==miniGameTab){toast("現在の演出が終わってから切り替えてください");return}miniGameTab=tab;document.querySelectorAll("[data-mini-game]").forEach(b=>b.classList.toggle("active",b.dataset.miniGame===tab));renderMiniGameContent()}
function renderMiniGameHub(){updateCoinDisplays();setMiniGameTab(miniGameTab)}
function handleCasinoExchange(action){
 const message=$("casinoExchangeMessage");let ok=false,detail="";
 if(action==="buyTickets"){
  const n=casinoAmount($("casinoBuyTicketCount")?.value);ok=exchangeCoinsForCasinoTickets(n);detail=ok?`${(n*CASINO_COIN_TO_TICKET_RATE).toLocaleString()} COIN → ${n.toLocaleString()} TICKET`:"通常コインが不足しているか、枚数が不正です。";
 }else if(action==="ticketToCasino"){
  const n=casinoAmount($("casinoTicketToCoinCount")?.value);ok=exchangeCasinoTicketsForCoins(n);detail=ok?`${n.toLocaleString()} TICKET → ${(n*CASINO_TICKET_TO_COIN_RATE).toLocaleString()} CASINO COIN`:"カジノチケットが不足しているか、枚数が不正です。";
 }else if(action==="casinoToNormal"){
  const n=casinoAmount($("casinoCoinToNormalCount")?.value);ok=exchangeCasinoCoinsForNormalCoins(n);detail=ok?`${n.toLocaleString()} CASINO COIN → ${n.toLocaleString()} COIN`:"カジノコインが不足しているか、枚数が不正です。";
 }
 if(message)message.textContent=detail;
 if(ok){sfx("upgrade");toast("通貨を交換しました")}else{sfx("damage");toast(detail)}
 return ok;
}
function miniReward(amount,label){const n=Math.max(0,Math.floor(amount));if(n>0)grantCoins(n);updateCoinDisplays();return `${label}：${n.toLocaleString()} COIN 獲得`}
function renderMiniGameContent(){
 const mount=$("miniGameMount");if(!mount)return;
 document.querySelectorAll("[data-mini-game]").forEach(b=>b.classList.toggle("active",b.dataset.miniGame===miniGameTab));
 if(miniGameTab==="shooting")renderMiniShooting();
 else if(miniGameTab==="memory")renderMiniMemory();
 else if(miniGameTab==="highlow")renderMiniHighLow();
 else if(miniGameTab==="slot")renderMiniSlot();
 else renderMiniRoulette();
}
function renderMiniShooting(){
 const mount=$("miniGameMount"),avg=miniShoot.times.length?Math.round(miniShoot.times.reduce((a,b)=>a+b,0)/miniShoot.times.length):0;
 const target=miniShoot.phase==="active"?`<button id="shootTarget" class="shoot-target" style="left:${miniShoot.targetX}%;top:${miniShoot.targetY}%" aria-label="ターゲットをタップ"><span>✦</span></button>`:"";
 const msg=miniShoot.phase==="waiting"?"照準を合わせろ……ターゲット出現を待て":miniShoot.phase==="active"?"FIRE! 光るコアをタップ！":miniShoot.phase==="pause"?"HIT CONFIRMED ／ 次の標的を捕捉中":miniShoot.phase==="done"?`平均 ${avg} ms ／ ${miniShoot.times.length}/${miniShoot.total} 回`:"光る標的を素早くタップ。全5ラウンドの反応速度を測定！";
 const progress=Math.min(100,miniShoot.times.length/miniShoot.total*100);
 mount.innerHTML=`<div class="mini-game-card arcade-game-card shooting-card"><div class="mini-game-title"><b>反射神経シューティング</b><span>REACTION TEST / 5 ROUND</span></div><p class="mini-game-description">警告が消えてターゲットが点灯した瞬間にタップ。早押し・誤射は記録されます。報酬は反応速度に応じて12〜60 COIN。</p><div class="mini-shoot-stats"><span>ROUND <b>${Math.min(miniShoot.round,5)}/${miniShoot.total}</b></span><span>誤射 <b>${miniShoot.falseStarts}</b></span><span>連続命中 <b>${miniShoot.combo}</b></span></div><div class="arcade-progress"><i style="width:${progress}%"></i></div><div id="shootArena" class="shoot-arena ${miniShoot.phase}"><div class="shoot-arena-grid"></div><div class="shoot-radar-ring radar-one"></div><div class="shoot-radar-ring radar-two"></div><div class="shoot-center-mark">B W</div>${target}<span class="shoot-arena-label">${miniShoot.phase==="active"?"TARGET LOCKED":miniShoot.phase==="waiting"?"SCANNING":"STANDBY"}</span></div><p class="mini-game-message" aria-live="polite">${msg}</p>${miniShoot.phase==="done"?`<div class="mini-game-reward arcade-reward-panel"><b>MISSION CLEAR</b><br>${miniShoot.rewardText||""}<small>最速 ${Math.min(...miniShoot.times)} ms ／ BEST COMBO ${miniShoot.bestCombo}</small></div>`:""}<button id="shootStartBtn" class="primary arcade-main-button" ${["waiting","active","pause"].includes(miniShoot.phase)?"disabled":""}>${miniShoot.phase==="done"?"再測定する":"測定開始"}</button></div>`;
}
function startShootingGame(){initAudio();clearMiniTimers();miniShoot={phase:"waiting",round:1,total:5,times:[],falseStarts:0,startAt:0,targetX:20+Math.random()*60,targetY:20+Math.random()*60,combo:0,bestCombo:0};renderMiniShooting();scheduleShootTarget();miniSound("target")}
function scheduleShootTarget(){if(miniShootTimer!==null)clearTimeout(miniShootTimer);miniShootTimer=setTimeout(()=>{miniShootTimer=null;if(miniShoot.phase!=="waiting")return;miniShoot.phase="active";miniShoot.targetX=13+Math.random()*74;miniShoot.targetY=18+Math.random()*64;miniShoot.startAt=performance.now();miniSound("target");renderMiniShooting()},window.BW_TEST_FAST_ARCADE?85:650+Math.random()*1450)}
function handleShootTap(target){
 if(miniShoot.phase==="waiting"){miniShoot.falseStarts++;miniShoot.combo=0;miniSound("early");miniPulse("#shootArena","shoot-arena-false",420);if(miniShootTimer!==null)clearTimeout(miniShootTimer);miniShootTimer=setTimeout(()=>{if(miniShoot.phase==="waiting")scheduleShootTarget()},window.BW_TEST_FAST_ARCADE?50:420);toast("早押し！ ターゲットを待とう");renderMiniShooting();return}
 if(miniShoot.phase!=="active"||!target)return;
 miniShoot.times.push(Math.max(1,Math.round(performance.now()-miniShoot.startAt)));miniShoot.combo++;miniShoot.bestCombo=Math.max(miniShoot.bestCombo,miniShoot.combo);miniSound("hit");
 if(miniShoot.round>=miniShoot.total){const avg=Math.round(miniShoot.times.reduce((a,b)=>a+b,0)/miniShoot.times.length);let reward=avg<260?60:avg<360?40:avg<500?25:12;reward=Math.max(6,reward-miniShoot.falseStarts*6);miniShoot.phase="done";miniShoot.rewardText=miniReward(reward,`平均 ${avg} ms`);miniSound("win");renderMiniShooting();miniConfetti($("shootArena"),24);return}
 miniShoot.round++;miniShoot.phase="pause";renderMiniShooting();miniPulse("#shootArena","shoot-arena-hit",450);miniShootTimer=setTimeout(()=>{if(miniShoot.phase!=="pause")return;miniShoot.phase="waiting";miniShoot.targetX=20+Math.random()*60;miniShoot.targetY=20+Math.random()*60;renderMiniShooting();scheduleShootTarget()},window.BW_TEST_FAST_ARCADE?60:520);
}
function shuffleArray(arr){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function buildMemoryDeck(){
 const records=shuffleArray(getAllEnemyCodexRecords()).slice(0,MINI_MEMORY_PAIR_COUNT);
 return shuffleArray(records.flatMap(r=>[{id:r.id,record:r},{id:r.id,record:r}]));
}
function startMemoryGame(){initAudio();clearMiniTimers();miniMemory={cards:buildMemoryDeck(),flipped:[],matched:[],moves:0,locked:false,done:false,streak:0,bestStreak:0};renderMiniMemory();miniSound("flip")}
function renderMiniMemory(){
 const mount=$("miniGameMount");if(!mount)return;
 if(!miniMemory.cards.length){miniMemory={cards:buildMemoryDeck(),flipped:[],matched:[],moves:0,locked:false,done:false,streak:0,bestStreak:0}}
 const pairCount=miniMemory.cards.length/2,totalCards=miniMemory.cards.length;
 const tiles=miniMemory.cards.map((card,i)=>{const face=miniMemory.flipped.includes(i)||miniMemory.matched.includes(i),matched=miniMemory.matched.includes(i),sprite=renderEnemyCodexSprite(card.record);return `<button class="memory-tile ${face?"face-up":"face-down"} ${matched?"matched":""}" data-memory-index="${i}" ${miniMemory.locked||miniMemory.done||matched||face?"disabled":""} aria-label="カード ${i+1}"><span class="memory-card-inner"><span class="memory-card-face memory-card-back"><b>BW</b><i>UNKNOWN</i><small>${String(i+1).padStart(2,"0")}</small></span><span class="memory-card-face memory-card-front"><img src="${sprite}" alt="${miniEscape(card.record.name)}"><small>${miniEscape(card.record.name)}</small></span></span></button>`}).join("");
 const reward=miniMemory.done?miniMemory.rewardText||"":"";
 mount.innerHTML=`<div class="mini-game-card arcade-game-card memory-card-game"><div class="mini-game-title"><b>敵キャラ神経衰弱</b><span>ENEMY ARCHIVE / ${pairCount} PAIRS · ${totalCards} CARDS</span></div><p class="mini-game-description">敵の記録映像を照合せよ。今回は${pairCount}組・${totalCards}枚。敵のドット絵を記憶し、同一個体のカードをすべてそろえよう。報酬は手数に応じて45〜120 COIN。</p><div class="mini-shoot-stats"><span>手数 <b>${miniMemory.moves}</b></span><span>ペア <b>${miniMemory.matched.length/2}/${pairCount}</b></span><span>連続成功 <b>${miniMemory.streak}</b></span></div><div class="arcade-progress"><i style="width:${miniMemory.matched.length/totalCards*100}%"></i></div><div class="memory-grid memory-grid-expanded">${tiles}</div>${miniMemory.done?`<div class="mini-game-reward arcade-reward-panel"><b>ARCHIVE SYNC COMPLETE</b><br>${reward}<small>BEST CHAIN ${miniMemory.bestStreak} PAIRS · ${miniMemory.moves} MOVES</small></div>`:`<p class="mini-game-message">${miniMemory.locked?"記録を照合中……":"同一個体のカードを2枚選択してください"}</p>`}<button id="memoryRestartBtn" class="primary arcade-main-button">${miniMemory.done?"別の敵で再挑戦":"カードを再配置"}</button></div>`;
}
function chooseMemoryCard(index){
 if(miniMemory.locked||miniMemory.done||miniMemory.flipped.includes(index)||miniMemory.matched.includes(index))return;
 miniMemory.flipped.push(index);miniSound("flip");if(miniMemory.flipped.length<2){renderMiniMemory();return}
 miniMemory.moves++;const [a,b]=miniMemory.flipped;
 if(miniMemory.cards[a].id===miniMemory.cards[b].id){miniMemory.matched.push(a,b);miniMemory.flipped=[];miniMemory.streak++;miniMemory.bestStreak=Math.max(miniMemory.bestStreak,miniMemory.streak);miniSound("match");if(miniMemory.matched.length===miniMemory.cards.length){miniMemory.done=true;const pairCount=miniMemory.cards.length/2;const efficiency=miniMemory.moves/pairCount;const reward=efficiency<=1.65?120:efficiency<=2.25?80:45;miniMemory.rewardText=miniReward(reward,`${miniMemory.moves}手で完成`);miniSound("win");renderMiniMemory();miniConfetti($("miniGameMount")?.querySelector(".memory-grid"),30);return}renderMiniMemory();miniPulse(".memory-grid","memory-grid-match",500)}
 else{miniMemory.streak=0;miniSound("mismatch");miniMemory.locked=true;renderMiniMemory();miniMemoryTimer=setTimeout(()=>{miniMemoryTimer=null;miniMemory.flipped=[];miniMemory.locked=false;renderMiniMemory()},window.BW_TEST_FAST_ARCADE?80:720)}
}
function readMiniHighLowRecord(){const d=safeMiniJson(MINI_HIGHLOW_RECORD_KEY,{});return {bestScore:Math.max(0,Number(d.bestScore)||0),bestCorrect:Math.max(0,Number(d.bestCorrect)||0),plays:Math.max(0,Number(d.plays)||0)}}
function startHighLow(){initAudio();miniHighLow={current:1+Math.floor(Math.random()*13),previous:null,round:0,correct:0,streak:0,bestStreak:0,done:false,lastResult:"",resultKind:"",stake:0,rewardText:"",score:0,multiplier:1};renderMiniHighLow();miniSound("flip");return true}
function renderMiniHighLow(){
 const mount=$("miniGameMount");if(!mount)return;const h=miniHighLow,current=h.current||7,suits=["♠","♥","♦","♣"],suit=suits[(h.round+h.correct)%4],leftNumber=h.previous??current,leftSuit=suits[(Math.max(0,h.round-1)+h.correct)%4];
 const left=`<div class="highlow-card highlow-card-current"><small>${h.previous===null?"CURRENT":"PREVIOUS"}</small><b>${leftNumber}</b><span>${leftSuit}</span></div>`;
 const right=h.previous===null?`<div class="highlow-next"><b>?</b><small>NEXT</small></div>`:`<div class="highlow-card highlow-reveal ${h.resultKind}"><small>REVEALED</small><b>${current}</b><span>${suit}</span></div>`;
 const progress=Math.min(100,h.round/5*100),record=readMiniHighLowRecord();
 mount.innerHTML=`<div class="mini-game-card arcade-game-card highlow-game"><div class="mini-game-title"><b>HIGH & LOW</b><span>NUMBER PREDICT / ${Math.min(h.round+1,5)} OF 5</span></div><p class="mini-game-description">5回の数字予想に挑戦。正解数に応じて記録スコア倍率が上昇する、チケット消費なしの予測チャレンジ。</p><div class="arcade-progress"><i style="width:${progress}%"></i></div><div class="highlow-board">${left}<div class="highlow-arrow">⟶</div>${right}</div><div class="mini-shoot-stats"><span>正解 <b>${h.correct}/5</b></span><span>連続正解 <b>${h.streak}</b></span><span>最高連続 <b>${h.bestStreak}</b></span></div><p class="mini-game-message ${h.resultKind?`highlow-${h.resultKind}`:""}" aria-live="polite">${h.lastResult||"次のカードを予想しよう"}</p>${h.done?`<div class="mini-game-reward arcade-reward-panel"><b>ROUND COMPLETE</b><br>${h.rewardText||""}<small>${h.correct} / 5 CORRECT · BEST ${record.bestScore.toLocaleString()} SCORE</small></div><button id="highLowStartBtn" class="primary arcade-main-button">もう一度挑戦</button>`:`<div class="highlow-actions"><button data-highlow="high" class="primary arcade-main-button">HIGH ↑<small>大きい数字</small></button><button data-highlow="low" class="secondary arcade-main-button">LOW ↓<small>小さい数字</small></button></div>`}</div>`;
}
function handleHighLow(guess){
 if(miniHighLow.done||miniHighLow.round>=5)return;const before=miniHighLow.current,next=1+Math.floor(Math.random()*13);let text,kind;
 if(next===before){text=`${before} → ${next}：引き分け`;miniHighLow.streak=0;kind="draw";miniSound("mismatch")}
 else{const correct=guess==="high"?next>before:next<before;if(correct){miniHighLow.correct++;miniHighLow.streak++;miniHighLow.bestStreak=Math.max(miniHighLow.bestStreak,miniHighLow.streak);text=`${before} → ${next}：予想的中！`;kind="correct";miniSound("correct")}else{miniHighLow.streak=0;text=`${before} → ${next}：予想が外れた`;kind="wrong";miniSound("wrong")}}
 miniHighLow.previous=before;miniHighLow.current=next;miniHighLow.round++;miniHighLow.lastResult=text;miniHighLow.resultKind=kind;
 if(miniHighLow.round>=5){const scoreMultipliers=[0,0,0,1.15,1.35,1.65],multiplier=scoreMultipliers[miniHighLow.correct]||0,score=Math.floor(miniHighLow.correct*100*multiplier),record=readMiniHighLowRecord();miniHighLow.done=true;miniHighLow.multiplier=multiplier;miniHighLow.score=score;record.plays++;record.bestScore=Math.max(record.bestScore,score);record.bestCorrect=Math.max(record.bestCorrect,miniHighLow.correct);localStorage.setItem(MINI_HIGHLOW_RECORD_KEY,JSON.stringify(record));miniHighLow.rewardText=`記録スコア ${score.toLocaleString()} ／ スコア倍率 ×${multiplier.toFixed(2)}`;miniSound(score>=500?"win":score?"correct":"wrong")}
 renderMiniHighLow();miniPulse(".highlow-board",kind==="correct"?"highlow-board-correct":kind==="wrong"?"highlow-board-wrong":"highlow-board-draw",550)
}
function readMiniSlotState(){const d=safeMiniJson(MINI_SLOT_KEY,{}),best=safeMiniJson(MINI_SLOT_BEST_KEY,{});return d.day===localDayKey()?{day:d.day,plays:Math.max(0,Number(d.plays)||0),bestScore:Math.max(0,Number(best.bestScore)||0)}:{day:localDayKey(),plays:0,bestScore:Math.max(0,Number(best.bestScore)||0)}}
function slotCellMarkup(symbol){return `<div class="slot-reel-cell symbol-${symbol.tone}"><span class="slot-symbol-icon">${symbol.icon}</span><small>${symbol.label}</small></div>`}
function renderMiniSlot(last=""){
 const mount=$("miniGameMount");if(!mount)return;const st=readMiniSlotState(),active=miniSlotSession.active;
 const reels=Array.from({length:3},(_,i)=>{
  const r=miniSlotSession.reels[i];const strip=r?.strip?.length?r.strip:[randomSlotSymbol(),miniSlotSession.symbols[i]||SLOT_SYMBOLS[i%SLOT_SYMBOLS.length],randomSlotSymbol(),randomSlotSymbol()];
  const cells=strip.map(slotCellMarkup).join("");
  return `<div class="slot-reel-column ${active&&!miniSlotSession.stopped[i]?"reel-running":miniSlotSession.stopped[i]?"reel-stopped":""}" data-reel-column="${i}"><div class="slot-reel-cap">REEL 0${i+1}</div><div class="slot-reel-window" data-reel-window="${i}"><div class="slot-reel-track" data-slot-track="${i}" style="transform:translate3d(0,-88px,0)">${cells}</div></div><div class="slot-reel-foot">CRYSTAL ${String(i+1).padStart(2,"0")}</div><button class="slot-stop-button" type="button" data-slot-stop="${i}" ${!active||miniSlotSession.stopped[i]?"disabled":""}>STOP ${i+1}</button></div>`;
 }).join("");
 const status=last||miniSlotSession.lastResult||(active?"回転中……タイミングを見て各リールを止めよう":"STARTで3つのリールを回転。停止タイミングを見極めよう");
 mount.innerHTML=`<div class="mini-game-card arcade-game-card slot-game-card"><div class="mini-game-title"><b>血晶リール・タイミングチャレンジ</b><span>CRYSTAL AUTOMATA / SKILL PLAY</span></div><p class="mini-game-description">3つのリールは加速してから高速回転。STOPボタンで1つずつ止めよう。チケット消費・通貨払戻しはなく、記録スコアを更新する練習モード。</p><div class="slot-topline"><span class="slot-live-lamp"></span><span>CORE SYSTEM ONLINE</span><b id="slotPlaysRemaining">本日 ${st.plays} 回 ／ BEST ${st.bestScore.toLocaleString()}</b></div><div class="slot-cabinet ${miniSlotSession.bonus?"slot-fever-mode":""}" id="slotCabinet"><div class="slot-cabinet-header"><span>✦ BLOODWORLD ✦</span><b>BLOOD CRYSTAL ENGINE</b><small>MODEL : BW-05 / ARC-02</small></div><div class="slot-machine-display"><span class="slot-display-label">RESONANCE CORE</span><b id="slotCoreReadout">${active?miniSlotSession.bonus?"FEVER MODE":"RUNNING":"STANDBY"}</b><span class="slot-display-lights"><i></i><i></i><i></i><i></i><i></i></span><small>MANUAL REEL CONTROL</small></div><div class="slot-marquee"><span>✧</span><b>${miniSlotSession.bonus?"✦ RESONANCE FEVER ✦":"FORTUNE IS SEALED IN BLOOD"}</b><span>✧</span></div><div class="slot-reels ${active?"slot-spin":""}" id="slotReels">${reels}<div class="slot-payline"><i></i><b>ALIGN</b><i></i></div></div><div class="slot-cabinet-footer"><span>◈ BLOOD</span><span>✧ TIMING</span><span>◈ FATE</span></div><div class="slot-status" id="slotStatus" aria-live="polite">${miniEscape(status)}</div><div class="slot-payout"><span>THIS PLAY SCORE</span><b id="slotPayoutValue">${miniSlotSession.score?miniSlotSession.score.toLocaleString():"—"}</b></div><div class="slot-light-row"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div><div class="slot-paytable slot-score-table"><div><b>👑 👑 👑</b><span>100 SCORE</span></div><div><b>ANY PAIR</b><span>35 SCORE</span></div><div><b>NO MATCH</b><span>10 SCORE</span></div><div><b>FEVER MODE</b><span>×2 SCORE</span></div></div><button id="slotSpinBtn" class="primary arcade-main-button slot-spin-button" ${active?"disabled":""}>${active?"リール回転中…":"✦ リールを回す ✦"}</button><p class="slot-manual-note">各STOPボタンを押すと、そのリールが惰性で滑らかに減速して停止します。FEVER MODEは低確率で発生し、今回の記録スコアのみ2倍になります。</p></div>`;
}
function randomSlotSymbol(){return SLOT_SYMBOLS[Math.floor(Math.random()*SLOT_SYMBOLS.length)]}
function evaluateSlotResult(reels){const [a,b,c]=reels;if(a.id===b.id&&b.id===c.id)return [100,"TRIPLE RESONANCE","jackpot"];if(a.id===b.id||b.id===c.id||a.id===c.id)return [35,"CRYSTAL PAIR","pair"];return [10,"NO MATCH","normal"]}
function slotTrackAppendSymbol(track,symbol){if(!track)return;const holder=document.createElement("div");holder.innerHTML=slotCellMarkup(symbol);const cell=holder.firstElementChild;if(cell)track.append(cell)}
function slotAdvanceReel(index){
 const r=miniSlotSession.reels[index],track=$("miniGameMount")?.querySelector(`[data-slot-track="${index}"]`);if(!r||!track)return;
 r.strip.shift();r.strip.push(randomSlotSymbol());track.firstElementChild?.remove();slotTrackAppendSymbol(track,r.strip[r.strip.length-1]);
}
function slotReelFrame(index,now){
 const s=miniSlotSession,r=s.reels[index];if(!s.active||s.stopped[index]||r.stopping)return;
 const dt=Math.min(.045,Math.max(0,(now-r.lastFrame)/1000||.016));r.lastFrame=now;r.elapsed+=dt;
 const acceleration=Math.min(1,r.elapsed/1.05),target=920+index*85;r.speed=260+(target-260)*(1-Math.pow(1-acceleration,2));
 r.offset+=r.speed*dt;
 while(r.offset>=88){r.offset-=88;slotAdvanceReel(index);if(now-r.lastTick>145){miniSound("tick",index);r.lastTick=now}}
 const track=$("miniGameMount")?.querySelector(`[data-slot-track="${index}"]`);if(track)track.style.transform=`translate3d(0,${-88-r.offset}px,0)`;
 s.symbols[index]=r.strip[1];r.raf=requestAnimationFrame(t=>slotReelFrame(index,t));
}
function startMiniSlot(){
 if(miniSlotBusy)return;initAudio();miniSlotBusy=true;const st=readMiniSlotState();st.plays++;localStorage.setItem(MINI_SLOT_KEY,JSON.stringify({day:localDayKey(),plays:st.plays}));
 const reels=Array.from({length:3},(_,i)=>({strip:[randomSlotSymbol(),randomSlotSymbol(),randomSlotSymbol(),randomSlotSymbol(),randomSlotSymbol()],offset:0,speed:230+i*35,elapsed:0,lastFrame:0,lastTick:0,raf:0,stopping:false}));
 miniSlotSession={active:true,stopped:[false,false,false],symbols:reels.map(r=>r.strip[1]),reels,bonus:Math.random()<.015,lastResult:"",score:0};renderMiniSlot();miniSound("slotCharge");
 const cabinet=$("slotCabinet");if(cabinet)cabinet.classList.add("slot-running");const readout=$("slotCoreReadout");if(readout)readout.textContent=miniSlotSession.bonus?"FEVER MODE":"RUNNING";
 reels.forEach((r,i)=>{r.lastFrame=performance.now();r.raf=requestAnimationFrame(t=>slotReelFrame(i,t))});
}
function stopMiniSlotReel(index){
 const s=miniSlotSession;if(!s.active||index<0||index>2||s.stopped[index])return false;const r=s.reels[index];if(!r||r.stopping)return false;r.stopping=true;cancelAnimationFrame(r.raf);
 const column=$("miniGameMount")?.querySelector(`[data-reel-column="${index}"]`),button=column?.querySelector("[data-slot-stop]"),track=column?.querySelector(`[data-slot-track="${index}"]`),from=r.offset,to=from>=44?88:0,start=performance.now(),duration=window.BW_TEST_FAST_ARCADE?85:360+index*95;
 column?.classList.add("reel-braking");if(button){button.disabled=true;button.textContent="BRAKING"}
 function settle(now){const t=Math.min(1,(now-start)/duration),ease=1-Math.pow(1-t,4);r.offset=from+(to-from)*ease;if(track)track.style.transform=`translate3d(0,${-88-r.offset}px,0)`;
  if(t<1){r.raf=requestAnimationFrame(settle);return}
  if(to===88){slotAdvanceReel(index);r.offset=0;if(track)track.style.transform="translate3d(0,-88px,0)"}
  s.symbols[index]=r.strip[1];s.stopped[index]=true;r.stopping=false;column?.classList.remove("reel-running","reel-braking");column?.classList.add("reel-stopped");if(button){button.disabled=true;button.textContent="STOPPED"}
  miniSound("reelStop",index);if(s.stopped.filter(Boolean).length===2&&s.symbols[0].id===s.symbols[1].id&&!s.stopped[2]){const cabinet=$("slotCabinet");cabinet?.classList.add("slot-near-miss");const readout=$("slotCoreReadout");if(readout)readout.textContent="ALIGNMENT DETECTED";miniSound("slotAnticipation")}
  if(s.stopped.every(Boolean))finishMiniSlot();
 }
 r.raf=requestAnimationFrame(settle);return true;
}
function finishMiniSlot(){
 const s=miniSlotSession,[base,label,tier]=evaluateSlotResult(s.symbols),score=Math.floor(base*(s.bonus?2:1)),today=readMiniSlotState();s.active=false;s.score=score;s.lastResult=s.bonus?`✦ RARE RESONANCE FEVER ✦ ${label} · ${score} SCORE`:`${label} · ${score} SCORE`;miniSlotBusy=false;
 const bestData=safeMiniJson(MINI_SLOT_BEST_KEY,{});bestData.bestScore=Math.max(0,Number(bestData.bestScore)||0,score);bestData.lastScore=score;bestData.plays=today.plays;localStorage.setItem(MINI_SLOT_BEST_KEY,JSON.stringify(bestData));
 const cabinet=$("slotCabinet"),status=$("slotStatus"),readout=$("slotCoreReadout"),payout=$("slotPayoutValue"),button=$("slotSpinBtn"),plays=$("slotPlaysRemaining");if(cabinet){cabinet.classList.remove("slot-running","slot-near-miss");cabinet.classList.add(s.bonus?"slot-result-jackpot":tier==="jackpot"?"slot-result-jackpot":tier==="pair"?"slot-result-pair":"slot-result-normal");if(s.bonus)cabinet.classList.add("slot-fever-mode")}
 if(status)status.textContent=s.lastResult;if(readout)readout.textContent=s.bonus?"FEVER COMPLETE":tier==="jackpot"?"PERFECT ALIGNMENT":"CORE STABLE";if(payout)payout.textContent=score.toLocaleString();if(plays)plays.textContent=`本日 ${today.plays} 回 ／ BEST ${bestData.bestScore.toLocaleString()}`;if(button){button.disabled=false;button.textContent="✦ もう一度挑戦 ✦"}
 if(tier==="jackpot"||s.bonus){miniSound("slotClimax");miniSound("slotJackpot");miniConfetti(cabinet,s.bonus?36:28)}else if(tier==="pair"){miniSound("slotPair");miniPulse("#slotReels","slot-pair-impact",650)}else miniSound("slotMiss");updateCoinDisplays();
}
function readMiniDaily(){return safeMiniJson(MINI_DAILY_KEY,{})}
function renderMiniRoulette(message=""){
 const mount=$("miniGameMount");if(!mount)return;const data=readMiniDaily(),played=data.day===localDayKey(),reward=played?Math.max(0,Number(data.reward)||0):0,stake=readMiniRouletteStake();
 const labels=MINI_ROULETTE_PRIZES.map((p,i)=>`<span style="--segment:${i};transform:rotate(${i*360/MINI_ROULETTE_PRIZES.length+180/MINI_ROULETTE_PRIZES.length}deg) translateY(-56px) rotate(${-i*360/MINI_ROULETTE_PRIZES.length-180/MINI_ROULETTE_PRIZES.length}deg)">×${p.multiplier}</span>`).join("");
 const sectors=MINI_ROULETTE_PRIZES.length,segment=360/sectors,colors=["#8b3150","#314e70","#94703b","#28645e","#714b88","#354e78"],gradient=colors.map((c,i)=>`${c} ${i*segment}deg ${(i+1)*segment}deg`).join(",");
 mount.innerHTML=`<div class="mini-game-card arcade-game-card roulette-game-card"><div class="mini-game-title"><b>デイリールーレット</b><span>FORTUNE WHEEL / 1 DAY</span></div><p class="mini-game-description">カジノチケットを投入して1日1回挑戦。停止した倍率に応じてチケットが払い戻されます。抽選率：×0 64%／×0.5 22%／×1 10%／×2 3%／×3 0.8%／×5 0.2%。小数チケットは切り捨て。</p><div class="casino-stake-row"><label>今回の投入</label><b>${stake.toLocaleString()} TICKET</b><span>所持 ${casinoTicketBalance.toLocaleString()}</span></div><div class="roulette-topline"><span>DAILY FORTUNE</span><b>${played?"RESULT LOCKED":"SPIN AVAILABLE"}</b></div><div class="roulette-stage"><div class="roulette-pointer">▼</div><div class="roulette-wheel ${played?"played":""}" id="dailyRouletteWheel" style="background:conic-gradient(${gradient})"><div class="roulette-sectors">${labels}</div><div class="roulette-wheel-core"><span>BW</span><small>LUCK</small></div></div><div class="roulette-orbit orbit-a"></div><div class="roulette-orbit orbit-b"></div></div><div class="roulette-prize-scale">${MINI_ROULETTE_PRIZES.map(p=>`<span>×${p.multiplier}</span>`).join("")}</div><div class="mini-game-message" aria-live="polite">${miniEscape(message||(played?`本日の結果：${reward.toLocaleString()} TICKET ／ 明日また挑戦できます。`:"チケットを投入して今日の運命を回そう"))}</div>${played?`<div class="mini-game-reward arcade-reward-panel"><b>DAILY RESULT</b><br>+${reward.toLocaleString()} TICKET</div>`:""}<button id="dailyRouletteBtn" class="primary arcade-main-button" ${played||miniDailyBusy||casinoTicketBalance<stake?"disabled":""}>${played?"本日の挑戦は終了":"✦ チケットを投入して回す ✦"}</button></div>`;
}
async function spinDailyRoulette(){
 if(miniDailyBusy)return;initAudio();const data=readMiniDaily();if(data.day===localDayKey()){renderMiniRoulette(`本日の結果：${Math.max(0,Number(data.reward)||0).toLocaleString()} TICKET`);return}
 const stake=readMiniRouletteStake();if(stake<1||!spendCasinoTickets(stake)){toast(`カジノチケットが不足しています。必要：${stake.toLocaleString()}枚`);miniSound("wrong");return}
 let roll=Math.random()*MINI_ROULETTE_PRIZES.reduce((a,b)=>a+b.weight,0),prize=MINI_ROULETTE_PRIZES[0],prizeIndex=0;for(let i=0;i<MINI_ROULETTE_PRIZES.length;i++){roll-=MINI_ROULETTE_PRIZES[i].weight;if(roll<0){prize=MINI_ROULETTE_PRIZES[i];prizeIndex=i;break}}
 const reward=casinoPayout(stake,prize.multiplier);miniDailyBusy=true;localStorage.setItem(MINI_DAILY_KEY,JSON.stringify({day:localDayKey(),reward,stake,multiplier:prize.multiplier,at:Date.now(),pending:true,credited:true}));if(reward)grantCasinoTickets(reward);renderMiniRoulette("運命の輪が回転を開始した……");const wheel=$("dailyRouletteWheel"),button=$("dailyRouletteBtn");if(button){button.disabled=true;button.textContent="運命を判定中…"}const rouletteDuration=miniTestDuration(4300);if(wheel){const segment=360/MINI_ROULETTE_PRIZES.length,center=prizeIndex*segment+segment/2,turns=window.BW_TEST_FAST_ARCADE?2:7;wheel.style.transitionDuration=`${rouletteDuration}ms`;wheel.style.setProperty("--roulette-end",`${turns*360-center}deg`);wheel.classList.add("roulette-spin")}
 miniSound("roulette");const tickTimer=setInterval(()=>miniSound("rouletteTick"),window.BW_TEST_FAST_ARCADE?60:170);
 try{
  await miniWait(rouletteDuration+60);clearInterval(tickTimer);
  localStorage.setItem(MINI_DAILY_KEY,JSON.stringify({day:localDayKey(),reward,stake,multiplier:prize.multiplier,at:Date.now(),pending:false,credited:true}));miniSound("rouletteStop");miniSound(reward>stake?"win":reward?"correct":"wrong");renderMiniRoulette(`${prize.multiplier}倍！ ${reward.toLocaleString()} カジノチケットを払戻！`);const finalWheel=$("dailyRouletteWheel");if(finalWheel)finalWheel.classList.add("roulette-landed");miniConfetti($("miniGameMount")?.querySelector(".roulette-stage"),prize.multiplier>=5?40:18);
 }finally{clearInterval(tickTimer);miniDailyBusy=false}
}
$("casinoMiniStake")?.addEventListener("change",e=>{const stake=saveMiniRouletteStake(e.target.value);if(casinoTicketBalance<stake)toast(`設定は${stake.toLocaleString()}枚。現在の所持数は${casinoTicketBalance.toLocaleString()}枚です`);else toast(`投入チケットを${stake.toLocaleString()}枚に設定しました`);if(miniGameTab==="roulette")renderMiniRoulette()});
$("casinoMiniStake")?.addEventListener("input",e=>{const n=Math.max(1,Math.min(999999,Math.floor(Number(e.target.value)||1)));const help=$("casinoMiniStakeHelp");if(help)help.textContent=`設定 ${n.toLocaleString()} 枚 ／ 所持 ${casinoTicketBalance.toLocaleString()} 枚`});
$("miniGamesOpenBtn")?.addEventListener("click",openMiniGames);
$("miniGamesClose")?.addEventListener("click",closeMiniGames);
$("miniGames")?.addEventListener("click",e=>{
 const tab=e.target.closest("[data-mini-game]");if(tab){initAudio();setMiniGameTab(tab.dataset.miniGame);return}
 if(e.target.closest("#shootStartBtn")){startShootingGame();return}
 if(e.target.closest("#shootTarget")){handleShootTap(true);return}
 if(e.target.closest("#shootArena")){handleShootTap(false);return}
 const memory=e.target.closest("[data-memory-index]");if(memory){chooseMemoryCard(Number(memory.dataset.memoryIndex));return}
 if(e.target.closest("#memoryRestartBtn")){startMemoryGame();return}
 const high=e.target.closest("[data-highlow]");if(high){handleHighLow(high.dataset.highlow);return}
 if(e.target.closest("#highLowStartBtn")){startHighLow();return}
 if(e.target.closest("#slotSpinBtn")){startMiniSlot();return}
 const slotStop=e.target.closest("[data-slot-stop]");if(slotStop){stopMiniSlotReel(Number(slotStop.dataset.slotStop));return}
 if(e.target.closest("#dailyRouletteBtn")){spinDailyRoulette();return}
 if(e.target.closest("#casinoBuyTicketsBtn")){handleCasinoExchange("buyTickets");return}
 if(e.target.closest("#casinoTicketToCoinBtn")){handleCasinoExchange("ticketToCasino");return}
 if(e.target.closest("#casinoCoinToNormalBtn")){handleCasinoExchange("casinoToNormal");return}
});
$("autoSkillToggle")?.addEventListener("change",e=>{gameplaySettings.autoSkill=!!e.target.checked;saveGameplaySettings();toast(gameplaySettings.autoSkill?"固有スキル自動発動：ON":"固有スキル自動発動：OFF")});
$("autoLevelToggle")?.addEventListener("change",e=>{gameplaySettings.autoLevelChoice=!!e.target.checked;saveGameplaySettings();if(!gameplaySettings.autoLevelChoice)clearLevelAutoTimer();else if(state==="level")startLevelAutoTimer();toast(gameplaySettings.autoLevelChoice?"能力自動選択：ON":"能力自動選択：OFF")});
$("joystickSizeRange").addEventListener("input",e=>{
 controlSettings.joystickSize=Math.max(80,Math.min(190,Number(e.target.value)||116));
 applyControlSettings();saveControlSettings();
});
$("resetControlLayoutBtn").onclick=()=>{
 controlSettings={joystickSize:CONTROL_DEFAULTS.joystickSize,positions:{}};
 applyControlSettings();saveControlSettings();toast("操作ボタンを初期配置へ戻しました");sfx("ui");
};
function beginControlLayoutEdit(){
 layoutEditActive=true;layoutDrag=null;
 show(ui.settings,false);show(ui.menu,false);show(ui.pause,false);
 show(ui.joystick,true);show(ui.skill,true);show(ui.peek,true);show($("pauseBtn"),true);syncSkillLabelPosition();
 ui.skill.disabled=false;$("pauseBtn").textContent="☰";
 $("app").classList.add("layout-editing");show($("layoutEditorBar"),true);
 toast("各ボタンをドラッグして配置してください");
}
function finishControlLayoutEdit(){
 if(!layoutEditActive)return;
 layoutEditActive=false;layoutDrag=null;releaseAllInputs();
 $("app").classList.remove("layout-editing");
 show($("layoutEditorBar"),false);saveControlSettings();applyControlSettings();
 show(ui.joystick,false);show(ui.skill,false);show(ui.peek,false);show($("pauseBtn"),false);
 show(ui.settings,true);sfx("ui");
}
$("editControlLayoutBtn").onclick=beginControlLayoutEdit;
$("layoutDoneBtn").onclick=finishControlLayoutEdit;
document.addEventListener("pointerdown",e=>{
 if(!layoutEditActive)return;
 const control=e.target.closest("[data-layout-control]");if(!control)return;
 e.preventDefault();e.stopPropagation();
 const rect=control.getBoundingClientRect(),appRect=$("app").getBoundingClientRect();
 const id=control.dataset.layoutControl;
 control.classList.add("layout-dragging");
 control.style.position="fixed";control.style.right="auto";control.style.bottom="auto";
 layoutDrag={id,el:control,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,left:rect.left,top:rect.top,appRect};
 try{control.setPointerCapture(e.pointerId)}catch(err){}
},true);
window.addEventListener("pointermove",e=>{
 if(!layoutEditActive||!layoutDrag||e.pointerId!==layoutDrag.pointerId)return;
 e.preventDefault();
 const d=layoutDrag,appW=d.appRect.width,appH=d.appRect.height;
 const rect=d.el.getBoundingClientRect();
 const left=Math.max(0,Math.min(appW-rect.width,d.left+e.clientX-d.startX));
 const top=Math.max(0,Math.min(appH-rect.height,d.top+e.clientY-d.startY));
 const x=appW?left/appW*100:0,y=appH?top/appH*100:0;
 d.el.style.left=`${x}%`;d.el.style.top=`${y}%`;
 controlSettings.positions[d.id]={x,y};
 if(d.id==="skillBtn")syncSkillLabelPosition();
},{passive:false});
function finishLayoutDrag(e){
 if(!layoutDrag||e?.pointerId!==undefined&&e.pointerId!==layoutDrag.pointerId)return;
 layoutDrag.el.classList.remove("layout-dragging");layoutDrag=null;saveControlSettings();
}
window.addEventListener("pointerup",finishLayoutDrag,{passive:true});
window.addEventListener("pointercancel",finishLayoutDrag,{passive:true});
document.addEventListener("click",e=>{
 if(!layoutEditActive)return;
 if(e.target.closest("[data-layout-control]")){e.preventDefault();e.stopPropagation()}
},true);

function saveStageCampaign(){
 if(mode==="stage")stageCampaign.character=selected;
 try{localStorage.setItem(STAGE_SAVE_KEY,JSON.stringify(stageCampaign))}catch(e){console.warn("Stage campaign save failed",e)}
 updateProfile();
}
function resetStageCampaign(){
 stageCampaign={stage:1,cleared:0,unlockedStage:1,points:0,inventory:[],bought:[],shopOpen:false,carry:null,character:selected,completed:false};
 try{localStorage.removeItem(STAGE_SAVE_KEY)}catch(e){}
 try{delete bestRecords["stage_suzune"];delete bestRecords["stage_soka"];localStorage.setItem("bw_survival_records_v09",JSON.stringify(bestRecords))}catch(e){}
 updateProfile();
}
const STAGE_BOSS_NAMES=["血冠王ヴァルグ","棘庭の女王エルダ","雷獄の裁定者ゼグ","廃都の巨躯グラヴ","虚空喰らいネブラ","玻璃眼の予言者ミラ","海溝の主オルグ","刻装の断罪機クロノ","白骸の聖歌隊長セレネ","選択していないキャラクター"];
const STAGE_DESCRIPTIONS=[
 "血の気配が残る庭園跡。最初の異形たちが目を覚ます。",
 "崩落した旧市街。狭い道から追跡者が押し寄せる。",
 "熱源が脈打つ工業外縁。重装と砲撃に警戒せよ。",
 "枯れた植物に覆われた区画。拘束と奇襲が増える。",
 "鏡面の反射が視界を惑わせる区域。",
 "水没した地下層。遠距離と包囲に注意。",
 "月光の届かない礼拝区。精鋭個体が出現する。",
 "星砂が降る観測区。敵の耐久力がさらに増す。",
 "終末前線。最も危険な通常敵が解放される。",
 "最終領域。選択していないキャラクターが待ち受ける。"
];
function openStageSelect(){
 if(mode!=="stage")return;
 stageSelectReturnTo=homeCategoryIsOpen()?"homeCategory":"menu";
 show($("homeCategoryScreen"),false);
 state="stageSelect";releaseAllInputs();loopToken++;
 const unlocked=Math.max(1,Math.min(STAGE_MAX,stageCampaign.unlockedStage||1));
 $("stageSelectSummary").textContent=`解放ステージ ${unlocked}/${STAGE_MAX}　｜　最高クリア ${stageCampaign.cleared}　｜　所持ポイント ${stageCampaign.points} PT　｜　クリア済みのステージは何度でも再挑戦できます。`;
 const list=$("stageSelectList");list.replaceChildren();
 for(let n=1;n<=STAGE_MAX;n++){
  const isUnlocked=n<=unlocked,cleared=n<=stageCampaign.cleared;
  const btn=document.createElement("button");btn.type="button";btn.className="stage-select-card"+(isUnlocked?" unlocked":" locked")+(cleared?" cleared":"");btn.disabled=!isUnlocked;
  btn.innerHTML=`<span class="stage-select-no">STAGE ${String(n).padStart(2,"0")}</span><b>${["血染めの庭園","崩落市街","熔炉の外縁","枯園回廊","鏡界迷路","深淵水路","月蝕礼拝区","星砂観測域","終末前線","対抗者の玉座"][n-1]}</b><small>${STAGE_DESCRIPTIONS[n-1]}</small><small class="stage-select-boss">BOSS：${n===10?(selected==="suzune"?"飛雷走過":"花森鈴音"):STAGE_BOSS_NAMES[n-1]} ／ 5 PATTERNS</small><em>${!isUnlocked?"LOCKED / 前ステージをクリア":""+ (cleared?"CLEARED · 再挑戦可能":"AVAILABLE")}</em>`;
  if(isUnlocked)btn.addEventListener("click",()=>selectStage(n));
  list.append(btn);
 }
 show(ui.stageSelect,true);show(ui.stageShop,false);show(ui.menu,false);show(ui.hud,false);show(ui.joystick,false);show(ui.skill,false);show(ui.skillLabel,false);show($("pauseBtn"),false);show($("bossHud"),false);
}
function selectStage(stageNo){
 if(state!=="stageSelect")return;
 const n=Math.floor(Number(stageNo));if(!Number.isFinite(n)||n<1||n>stageCampaign.unlockedStage)return;
 stageCampaign.stage=n;stageCampaign.character=selected;stageCampaign.shopOpen=false;saveStageCampaign();
 startSelectedStage();
}
function openStageShop(){
 if(mode!=="stage"||!stageCampaign.shopOpen)return;
 state="stageShop";releaseAllInputs();loopToken++;
 const cleared=stageCampaign.stage;
 $("stageShopEyebrow").textContent=`STAGE ${String(cleared).padStart(2,"0")} CLEARED / SUPPLY MARKET`;
 $("stageShopTitle").textContent="補給市場";
 $("stageShopSummary").textContent=`今回のクリア報酬：${cleared}ポイント　｜　所持：${stageCampaign.points}ポイント　｜　解放済み：${stageCampaign.unlockedStage}/${STAGE_MAX}　｜　同じステージも何度でも周回可能`;
 const wrap=$("stageShopChoices");wrap.replaceChildren();
 for(const item of STAGE_SHOP_ITEMS){
  const owned=stageCampaign.bought.includes(item.id),can=stageCampaign.points>=item.cost&&!owned;
  const btn=document.createElement("button");btn.type="button";btn.className="stage-shop-card"+(owned?" bought":"");btn.disabled=!can;
  btn.innerHTML=`<span class="stage-shop-icon">${item.icon}</span><span class="stage-shop-copy"><b>${item.name}</b><small>${item.desc}</small><em>${owned?"PURCHASED / 次の出撃で消費":`COST ${item.cost} PT · STOCK 1`}</em></span>`;
  btn.addEventListener("click",()=>buyStageItem(item.id));wrap.append(btn);
 }
 $("stageShopEnter").textContent="ステージセレクトへ戻る";
 show(ui.stageShop,true);show(ui.stageSelect,false);show(ui.menu,false);show(ui.hud,false);show(ui.joystick,false);show(ui.skill,false);show(ui.skillLabel,false);show($("pauseBtn"),false);show($("bossHud"),false);
}
function buyStageItem(id){
 if(state!=="stageShop")return;
 const item=STAGE_SHOP_ITEMS.find(x=>x.id===id);if(!item||stageCampaign.bought.includes(id)||stageCampaign.points<item.cost)return;
 stageCampaign.points-=item.cost;stageCampaign.bought.push(id);stageCampaign.inventory.push(id);saveStageCampaign();
 lifetimeStats.shopPurchases=(lifetimeStats.shopPurchases||0)+1;persistMeta();
 sfx("upgrade");addVfx(W/2,H/2,"nova","#ffe49b",2.2,.6);flash=.15;shake=5;openStageShop();
}
function saveCampaignCarry(){
 // Stage-to-stage progression never carries player growth or abilities. Only campaign points/unlocks/shop inventory persist.
 stageCampaign.carry=null;
}
function restoreCampaignCarry(){
 // A new stage is a completely fresh build: base character stats, Lv.1, no abilities, no upgrades, no combos, no boss rewards.
 stageCampaign.carry=null;
 level=1;xp=0;xpNeed=xpRequirementForLevel(2);
 abilityLevels={};upgrades={};activeCombos={};abilityAcquisitionOrder=[];bossRewardOwned={};fusionTimers={};fusionGlobalTimer=0;elementalProcTimers={};elementalGlobalProcTimer=0;
 advancedAbilityTimers={};summonOrbitAngles={};summonEntities=[];fusionTimers={};fusionSummonCinematicPlayed=false;
}
function applyStageLoadout(){
 const ids=[...(stageCampaign.inventory||[])];
 for(const id of ids){
  if(id==="blood_forge")player.damage*=5;
  else if(id==="aegis_core")upgrades.shield=Math.min(5,(upgrades.shield||0)+3);
  else if(id==="vitality_ampoule"){player.maxHp*=1.5;player.hp=player.maxHp}
  else if(id==="overdrive_cell")player.rate=Math.max(.075,player.rate*.65);
  else if(id==="blood_reservoir"){player.maxBlood*=1.5;player.blood=player.maxBlood}
  else if(id==="ability_seed"){
   const pool=eligibleAbilities();const a=pool[Math.floor(Math.random()*pool.length)];if(a)applyAbility(a);
  }
  else if(id==="predator_mark")player.damage*=1.30;
  else if(id==="swift_greaves")player.speed*=1.22;
  else if(id==="red_vitality"){player.maxHp*=1.30;player.hp=player.maxHp}
  else if(id==="xp_lens")upgrades.dropBonus=(upgrades.dropBonus||0)+.35;
  else if(id==="magnet_beacon")upgrades.magnet=(upgrades.magnet||0)+210;
  else if(id==="summon_contract"){
   const id=SUMMON_ABILITY_IDS[Math.floor(Math.random()*SUMMON_ABILITY_IDS.length)],a=ABILITIES.find(x=>x.id===id);if(a)applyAbility(a);
  }
  else if(id==="blood_surge"){player.rate=Math.max(.075,player.rate*.85);player.maxBlood*=1.20;player.blood=player.maxBlood}
  const item=STAGE_SHOP_ITEMS.find(x=>x.id===id);if(item){addVfx(player.x,player.y,"nova",CHARACTERS[selected].accent||"#fff",2.2,.65);floatText(player.x,player.y-32,item.name,"#ffe7a4")}
 }
 stageCampaign.inventory=[];stageCampaign.bought=[];stageCampaign.shopOpen=false;saveCampaignCarry();saveStageCampaign();
}
function startSelectedStage(){
 if(mode!=="stage")return;if(!validateDeckBeforeStart())return;
 closeHomeCategory(false);show($("homeCategoryScreen"),false);
 show(ui.stageSelect,false);show(ui.stageShop,false);releaseAllInputs();initAudio();window.BWSound?.playBgm?.("battle",{fade:1000});sfx("start");resize();resetRun();runtimeErrorShown=false;
 stage=stageCampaign.stage;stageBossSpawned=false;bossNextAt=STAGE_BOSS_AT;restoreCampaignCarry();applyEquippedGearToPlayer();applyStageLoadout();state="playing";
 show(ui.menu,false);show(ui.result,false);show(ui.pause,false);show(ui.level,false);show(ui.bossReward,false);show(ui.settings,false);show($("layoutEditorBar"),false);show($("bossHud"),false);show(ui.book,false);show(ui.enemyBook,false);show(ui.help,false);show($("titles"),false);show($("gacha"),false);show($("deckScreen"),false);show($("equipmentScreen"),false);
 show(ui.hud,true);show(ui.joystick,true);show(ui.skill,true);show(ui.skillLabel,true);show(ui.mobileTip,true);show(ui.peek,true);show(ui.combo,true);show($("pauseBtn"),true);syncSkillLabelPosition();
 $("hudName").textContent=CHARACTERS[selected].name;levelChoiceLock=false;updateHud();draw();startGameLoop();toast(`STAGE ${String(stage).padStart(2,"0")} START`);
}
function completeStage(e){
 if(mode!=="stage"||state!=="playing")return;
 const cleared=stageCampaign.stage;
 stageCampaign.cleared=Math.max(stageCampaign.cleared,cleared);
 stageCampaign.unlockedStage=Math.max(stageCampaign.unlockedStage,Math.min(STAGE_MAX,cleared+1));
 stageCampaign.points+=cleared;stageCampaign.shopOpen=true;stageCampaign.completed=stageCampaign.unlockedStage>=STAGE_MAX&&stageCampaign.cleared>=STAGE_MAX;
 saveCampaignCarry();saveStageCampaign();releaseAllInputs();loopToken++;bossHazards=[];show($("bossHud"),false);
 burst(player.x,player.y,CHARACTERS[selected].color,72);addVfx(player.x,player.y,"evolution",CHARACTERS[selected].color,5,.98);addVfx(player.x,player.y,"nova","#fff0b6",4.2,1.1);flash=.5;shake=20;sfx("final");
 openStageShop();
}
function beginNextStage(){openStageSelect()}
function resetRun(){
 releaseAllInputs();
 const c=CHARACTERS[selected];
 WORLD_W=W*WORLD_CONFIG.columns;WORLD_H=H*WORLD_CONFIG.rows;
 player={x:WORLD_W/2,y:WORLD_H/2,r:12,hp:c.hp,maxHp:c.hp,blood:c.blood,maxBlood:c.blood,speed:c.speed,damage:c.damage,rate:c.rate,range:c.range,invuln:0,shield:0,fireAngle:0,anim:0};
 cameraX=clamp(player.x-W/2,0,WORLD_W-W);cameraY=clamp(player.y-H/2,0,WORLD_H-H);
 enemies=[];bullets=[];enemyShots=[];particles=[];vfx=[];gems=[];stageItems=[];fields=[];floats=[];decor=[];
 enemyGraceTimer=0;elapsed=0;spawnTimer=.75;killCount=0;bossKillCount=0;level=1;xp=0;xpNeed=xpRequirementForLevel(2);skillTimer=0;attackTimer=.25;
 bossNextAt=mode==="stage"?STAGE_BOSS_AT:600;bossSpawnCount=0;bossHazards=[];bossRewardOwned={};bossRewardLock=false;stageBossSpawned=false;
 pulseTimer=2;orbitTimer=.6;droneTimer=1;stormTimer=1.8;shake=0;flash=0;stage=1;pendingLevels=0;pendingAbilityChoices=0;levelChoiceLock=false;itemSpawnTimer=8;attackBuffTimer=0;diagnosticFrames=0;diagnosticErrors=0;
 upgrades={};abilityLevels={};activeCombos={};abilityAcquisitionOrder=[];elementalProcTimers={};elementalGlobalProcTimer=0;fusionGlobalTimer=0;joy={x:0,y:0};joyActive=false;
 attackSequence=0;lastAimTarget=null;targetLockStacks=0;beamEffects=[];lightningEffects=[];abilityFxLast={};abilityFxCursor={attack:0,onHit:0,periodic:0,skill:0,defense:0,movement:0,pickup:0,kill:0};comboFxLast={};movementFxTimer=0;passiveFxTimer=0;
 specialTimers={meteor:3.5,stormFan:4.5,seekerSwarm:5.5,arcCannon:3.0,pulseMissile:4.0,seismicWave:2.8};
 advancedAbilityTimers={};summonOrbitAngles={};summonEntities=[];fusionTimers={};rareLevelItemSpawned=false;fusionSummonCinematicPlayed=false;elementalProcTimers={};elementalGlobalProcTimer=0;fusionGlobalTimer=0;
 consumedAbilityIdsThisRun=new Set();projectileStyleCursor=0;
 keys={};pointerId=null;
}
function startGame(){
 if(mode==="story"){startStoryMode();return}
 if(mode==="stage"){
  if(stageCampaign.shopOpen){openStageShop();return}
  openStageSelect();return;
 }
 if(!validateDeckBeforeStart())return;
 closeHomeCategory(false);show($("homeCategoryScreen"),false);
 releaseAllInputs();initAudio();window.BWSound?.playBgm?.("battle",{fade:1000});sfx("start");resize();resetRun();applyEquippedGearToPlayer();runtimeErrorShown=false;state="playing";
 show(ui.menu,false);show(ui.result,false);show(ui.pause,false);show(ui.level,false);show(ui.bossReward,false);show(ui.settings,false);show($("layoutEditorBar"),false);show(ui.stageShop,false);show(ui.stageSelect,false);show($("bossHud"),false);show(ui.book,false);show(ui.enemyBook,false);show(ui.help,false);show($("titles"),false);show($("gacha"),false);show($("deckScreen"),false);show($("equipmentScreen"),false);show($("gachaZoomReveal"),false);
 show(ui.hud);show(ui.joystick);show(ui.skill);show(ui.skillLabel);show(ui.mobileTip);show(ui.peek);show(ui.combo);show($("pauseBtn"));syncSkillLabelPosition();
 $("hudName").textContent=CHARACTERS[selected].name;levelChoiceLock=false;
 updateHud();draw();startGameLoop();
}
function storySetControls(on){
 show(ui.hud,on);show(ui.joystick,on);show(ui.skill,on);show(ui.skillLabel,on);show(ui.mobileTip,on);show(ui.peek,on);show(ui.combo,on);show($("pauseBtn"),on);if(on)syncSkillLabelPosition();
}
function renderStoryDialogueLine(){
 const line=storyDialogueLines[storyDialogueIndex];if(!line)return;
 $("storyChapterLabel").textContent=line.chapter||"STORY 01 / ROAD TO ARK";
 $("storyDialogueCount").textContent=`${String(storyDialogueIndex+1).padStart(2,"0")} / ${String(storyDialogueLines.length).padStart(2,"0")}`;
 $("storySpeaker").textContent=line.speaker||"SYSTEM";
 $("storyDialogueText").textContent=line.text||"";
 const img=$("storyPortrait"),fallback=$("storyPortraitFallback"),frame=$("storyPortraitFrame");
 const key=line.portrait||"";const src=key&&storySpriteImages[key]?storySpriteImages[key].src:"";
 if(src){img.src=src;img.classList.remove("hidden");fallback.style.display="none";frame.classList.remove("story-no-portrait")}
 else{img.removeAttribute("src");img.classList.add("hidden");fallback.style.display="flex";fallback.textContent=(line.speaker||"BW").replace(/[^\p{L}\p{N}]/gu,"").slice(0,2)||"BW";frame.classList.add("story-no-portrait")}
 $("storyDialogueNext").textContent=storyDialogueIndex===storyDialogueLines.length-1?(line.finalLabel||"続ける　›"):"次へ　›";
}
function showStoryDialogue(lines,onDone){
 storyDialogueLines=Array.isArray(lines)?lines:[];storyDialogueIndex=0;storyDialogueDone=typeof onDone==="function"?onDone:null;
 if(!storyDialogueLines.length){const done=storyDialogueDone;storyDialogueDone=null;if(done)done();return}
 releaseAllInputs();loopToken++;state="storyDialogue";storySetControls(false);show($("bossHud"),false);show($("storyClear"),false);show($("storyDialogue"),true);renderStoryDialogueLine();
}
function advanceStoryDialogue(){
 if(state!=="storyDialogue")return;
 if(storyDialogueIndex<storyDialogueLines.length-1){storyDialogueIndex++;renderStoryDialogueLine();sfx("ui");return}
 const done=storyDialogueDone;storyDialogueDone=null;storyDialogueLines=[];show($("storyDialogue"),false);if(done)done();
}
function resumeStoryGameplay(){
 show($("storyDialogue"),false);show($("storyClear"),false);state="playing";storySetControls(true);updateHud();draw();startGameLoop();
}
function clearStoryEntities(){
 enemies=[];enemyShots=[];bossHazards=[];bullets=[];gems=[];stageItems=[];fields=[];summonEntities=[];particles=[];vfx=[];floats=[];beamEffects=[];lightningEffects=[];
}
function showStorySceneTransition(theme,kicker,title,subtitle,onDone){
 releaseAllInputs();loopToken++;state="storyTransition";storySetControls(false);
 const panel=$("storySceneTransition");
 if(!panel){if(typeof onDone==="function")onDone();return}
 panel.dataset.theme=theme||"outbreak";
 $("storyTransitionKicker").textContent=kicker||"BLOODWORLD / STORY 01";
 $("storyTransitionTitle").textContent=title||"祈京・旧市街";
 $("storyTransitionSubtitle").textContent=subtitle||"MONSTER OUTBREAK";
 panel.classList.remove("hidden","is-active","is-leaving");void panel.offsetWidth;panel.classList.add("is-active");
 window.setTimeout(()=>{panel.classList.add("is-leaving");window.setTimeout(()=>{panel.classList.add("hidden");panel.classList.remove("is-active","is-leaving");if(typeof onDone==="function")onDone()},520)},1120);
}
function startStoryMobPhase(phase,targetLevel){
 clearStoryEntities();storyRun.phase=phase;storyRun.targetLevel=targetLevel;storyRun.spawned=0;storyRun.killed=0;storyRun.spawnCooldown=.18;storyRun.gateTriggered=false;spawnTimer=999;itemSpawnTimer=999;bossNextAt=Infinity;stage=1;elapsed=0;terrainCache=null;terrainCacheKey="";
 $("stageLabel").textContent=`STORY 01 / Lv.${targetLevel} → ${phase==="outbreak"?"MARUTI":"NITRO"}`;
 resumeStoryGameplay();toast(phase==="outbreak"?"STORY 01：Lv.20でまるてぃが出現":"STORY 01：Lv.40でニトロが出現");window.BWSound?.playBgm?.("battle",{fade:750});
}
function startStoryMode(){
 if(!validateDeckBeforeStart())return;
 closeHomeCategory(false);show($("homeCategoryScreen"),false);releaseAllInputs();initAudio();resize();mode="story";resetRun();applyEquippedGearToPlayer();
 storyRun={chapter:1,phase:"intro",targetLevel:20,spawned:0,killed:0,spawnCooldown:.18,bossSpawned:false,marutiDodged:false,nitroRewarded:false,gateTriggered:false};
 runtimeErrorShown=false;state="playing";show(ui.menu,false);show(ui.result,false);show(ui.pause,false);show(ui.level,false);show(ui.bossReward,false);show(ui.settings,false);show($("layoutEditorBar"),false);show(ui.stageShop,false);show(ui.stageSelect,false);show($("bossHud"),false);show(ui.book,false);show(ui.enemyBook,false);show(ui.help,false);show($("titles"),false);show($("gacha"),false);show($("deckScreen"),false);show($("equipmentScreen"),false);show($("gachaZoomReveal"),false);storySetControls(true);
 $("hudName").textContent=CHARACTERS[selected].name;$("stageLabel").textContent="STORY 01 / Lv.20 → MARUTI";levelChoiceLock=false;updateHud();draw();window.BWSound?.playBgm?.("battle",{fade:900});
 const heroLine=selected==="suzune"?"何この化け物たち……明らかに数がおかしいし…原因を調べて見なきゃ、あっちがモンスター多いしあそこがモンスターの出処かな？":"何このキモイの……ウザイんだけど……大元叩いて潰す";
 showStoryDialogue([
  {speaker:"SYSTEM / 祈京・旧市街",text:"モンスターの発生数は明らかに異常だった。倒しても、倒しても、周囲から新たな個体が現れる。",chapter:"STORY 01 / MONSTER OUTBREAK"},
  {speaker:CHARACTERS[selected].name,text:heroLine,chapter:"STORY 01 / MONSTER OUTBREAK"}
 ],()=>showStorySceneTransition("outbreak","STORY 01 / PROLOGUE","祈京・旧市街","MONSTER OUTBREAK",()=>startStoryMobPhase("outbreak",20)));
}

function spawnStoryBoss(id){
 if(!storyRun||mode!=="story")return null;
 clearStoryEntities();const cfg=getDifficultyConfig();
 const isMaruti=id==="maruti";const x=clamp(player.x+(Math.random()<.5?-1:1)*Math.min(235,W*.43),70,WORLD_W-70);const y=clamp(player.y+rand(-100,100),70,WORLD_H-70);
 // v0.45: long-form story bosses. HP is doubled for Maruti and quadrupled for Nitro
 // relative to v0.44; every boss attack inherits the exact 4x attack-power multiplier.
 const levelScale=isMaruti?1+Math.max(0,level-20)*.01:1+Math.max(0,level-40)*.01;
 const maxHp=(isMaruti?11400:45600)*cfg.bossHp*levelScale;
 const storyDamageMultiplier=4;
 const common={x,y,r:isMaruti?25:26,hp:maxHp,maxHp,speed:isMaruti?52:45,damage:(isMaruti?9.5:11)*cfg.bossDamage*storyDamageMultiplier,storyDamageMultiplier,hit:0,type:`story_${id}`,behavior:"boss",threat:10,color:isMaruti?"#e58a45":"#77818d",light:isMaruti?"#ffb96d":"#c9e6ff",dark:isMaruti?"#44251b":"#202a35",visual:"boss",scale:1,xpValue:0,armor:isMaruti?.08:.14,slow:0,burn:0,poison:0,dead:false,phase:Math.random()*6.28,anim:0,boss:true,storyBoss:id,name:isMaruti?"まるてぃ":"ニトロ",title:isMaruti?"DOMINANT · 無き国の首相":"DOMINANT · 適応者",bossArt:"story",bossDashTime:0,bossDashX:0,bossDashY:0,actionsTotal:isMaruti?6:8,storyEvadeUsed:false,storyRepairUsed:false};
 const actionList=isMaruti?[
  {id:"maruti_compressed",cooldown:5.0,initial:1.4,count:7,spread:.48,speed:285,damageScale:.54},
  {id:"maruti_ghost",cooldown:7.2,initial:3.0},
  {id:"maruti_line_drive",cooldown:7.8,initial:4.6},
  {id:"maruti_burst",cooldown:5.8,initial:2.2,count:5,spread:.82,speed:230,damageScale:.46},
  {id:"maruti_clone",cooldown:10.5,initial:6.8},
  {id:"maruti_adversity",cooldown:13.5,initial:9.2}
 ]:[
  {id:"nitro_spring_field",cooldown:7.0,initial:1.5,count:4,radius:54,delay:1.05,damageScale:.62},
  {id:"nitro_stun_rush",cooldown:7.8,initial:3.2},
  {id:"nitro_support_laser",cooldown:8.8,initial:5.0},
  {id:"nitro_smoke_step",cooldown:9.2,initial:6.3},
  {id:"nitro_aerosol_fan",cooldown:6.6,initial:2.4,count:9,spread:1.5,speed:148,damageScale:.34},
  {id:"nitro_hoverjet",cooldown:9.8,initial:7.7},
  {id:"nitro_malfunction",cooldown:12.5,initial:9.5},
  {id:"nitro_repair",cooldown:13.8,initial:11.2}
 ];
 common.bossActions=actionList.map(a=>({...a,timer:(a.initial||2)*cfg.bossCooldown,cooldown:(a.cooldown||6)*cfg.bossCooldown}));
 common.storyEvadeUsed=false;common.storyRepairUsed=false;
 enemies=[common];storyRun.phase=id;storyRun.bossSpawned=true;spawnTimer=999;bossHazards=[];enemyShots=[];terrainCache=null;terrainCacheKey="";$("stageLabel").textContent=`STORY 01 / BOSS · ${isMaruti?"MARUTI":"NITRO"}`;
 sfx("wave");flash=.38;shake=10;floatText(x,y-48,isMaruti?"MARUTI / DOMINANT":"NITRO / DOMINANT",common.light);
 if(state!=="playing")resumeStoryGameplay();else{updateHud();draw()}
 window.BWSound?.playBgm?.(isMaruti?"storyMaruti":"storyNitro",{fade:1250});return common;
}
function storyBossYield(e){
 if(!e||!e.storyBoss||e.storyYielded)return;e.storyYielded=true;e.dead=true;bossHazards=[];enemyShots=[];clearStoryEntities();show($("bossHud"),false);storyRun.phase=e.storyBoss+"_aftermath";
 if(e.storyBoss==="maruti"){
  const reply=selected==="suzune"?"私別にモンスターじゃないから！？ 落ち着いて……はぁ…もっと次からは人を見て戦いは挑むんだよ？":"……急いでなきゃ殺してた";
  showStoryDialogue([
   {speaker:"まるてぃ",portrait:"marutiHurtPortrait",text:"くっ……俺もここまでか",chapter:"STORY 01 / MARUTI"},
   {speaker:CHARACTERS[selected].name,text:reply,chapter:"STORY 01 / MARUTI"}
  ],()=>showStorySceneTransition("ark","STORY 01 / ROUTE CHANGE","Arkへ続く道","THE LONG APPROACH",()=>startStoryMobPhase("ark_path",40)));
 }else{
  if(!storyProgress.nitroRewardClaimed){grantCoins(2000);storyProgress.nitroRewardClaimed=true;storyRun.nitroRewarded=true;saveStoryProgress();}
  showStoryDialogue([
   {speaker:"ニトロ",portrait:"nitroConcernedPortrait",text:"悪かった悪かった俺の負けだ、代わりにこれやるからよ",chapter:"STORY 01 / NITRO"},
   {speaker:"SYSTEM",text:storyRun.nitroRewarded?"ニトロからコイン2,000枚を受け取った。":"以前受け取った報酬のため、追加のコインは発生しなかった。",chapter:"STORY 01 / REWARD"},
   {speaker:"ニトロ",portrait:"nitroConcernedPortrait",text:"あと何となくだがお前たちの目的わかるぜ、Arkに向かってんだろ？それなら裏口を使いな表口はすでに封鎖されてるからな",chapter:"STORY 01 / ARK BACK ENTRANCE"}
  ],()=>completeStoryRoadOne());
 }
}
function completeStoryRoadOne(){
 storyProgress.chapter1Complete=true;storyProgress.arkBackEntranceUnlocked=true;saveStoryProgress();
 state="storyClear";releaseAllInputs();loopToken++;storySetControls(false);show($("bossHud"),false);show($("storyClear"),true);updateProfile();sfx("final");window.BWSound?.playBgm?.("victory",{fade:900});
}
function tickStoryFlow(dt){
 if(!storyRun||mode!=="story"||state!=="playing")return;
 const phase=storyRun.phase;
 if(phase==="outbreak"||phase==="ark_path"){
  const target=phase==="outbreak"?20:40;storyRun.targetLevel=target;storyRun.spawnCooldown-=dt;
  const alive=enemies.filter(e=>!e.dead&&!e.boss).length;
  // 道中は敵を多めに継続出現させる。レベルアップにつれて個体性能も段階的に上昇。
  const liveCap=phase==="outbreak"?14:16;
  if(level<target&&alive<liveCap&&storyRun.spawnCooldown<=0){
   const e=spawnEnemy(false);
   if(e){storyRun.spawned++;storyRun.spawnCooldown=phase==="outbreak"?.52:.44}else storyRun.spawnCooldown=.18;
  }
  if(level>=target&&!storyRun.gateTriggered){
   storyRun.gateTriggered=true;storyRun.phase=phase==="outbreak"?"maruti_transition":"nitro_transition";clearStoryEntities();terrainCache=null;terrainCacheKey="";
   if(phase==="outbreak"){
    showStorySceneTransition("maruti","DOMINANT ENCOUNTER / Lv.20","まるてぃ","THE LOST KINGDOM",()=>showStoryDialogue([
     {speaker:"まるてぃ",portrait:"marutiPortrait",text:"ん、お前らは……さてはこのモンスター達の仲間だな！いくら人間の見た目をしてても私の目は誤魔化せないぞ！",chapter:"STORY 01 / UNIDENTIFIED DOMINANT"},
     {speaker:"まるてぃ",portrait:"marutiPortrait",text:"我らの血肉で新たなる長城を築くぞ！我ら同士のために！！ザ・マルティーナ！ウラァァァァァ！！",chapter:"STORY 01 / THE NEW WALL"}
    ],()=>spawnStoryBoss("maruti")));
   }else{
    showStorySceneTransition("nitro","ADAPTIVE TECHNICIAN / Lv.40","ニトロ","THE MAN BEHIND THE COUNTER",()=>showStoryDialogue([
     {speaker:"ニトロ",portrait:"nitroPortrait",text:"ヌフフ……おいおいそんな焦んなって……俺と遊ぼうぜ",chapter:"STORY 01 / ADAPTIVE TECHNICIAN"}
    ],()=>spawnStoryBoss("nitro")));
   }
  }
 }
}
function advanceStoryTestPhase(phase){
 if(!storyRun)return false;
 if(phase==="maruti")return !!spawnStoryBoss("maruti");if(phase==="nitro")return !!spawnStoryBoss("nitro");
 if(phase==="outbreak"||phase==="ark_path"){startStoryMobPhase(phase,phase==="outbreak"?15:30);return true}return false;
}

function updateAdaptiveBgm(){
 if(state!=="playing"||!player||!window.BWSound?.playBgm)return;
 const activeBoss=enemies.find(e=>e.boss&&!e.dead);
 let track;
 if(mode==="story"&&activeBoss?.storyBoss)track=activeBoss.storyBoss==="maruti"?"storyMaruti":"storyNitro";
 else if(preferredBgm!=="auto")track=preferredBgm;
 else if(activeBoss)track=activeBoss.hp/Math.max(1,activeBoss.maxHp)<.28?"bossFinal":"boss";
 else if(window.currentDifficulty==="nightmare")track="nightmare";
 else if(mode==="stage")track=stageCampaign.stage<=3?"garden":stageCampaign.stage<=6?"ruins":"industrial";
 else {const band=Math.min(2,Math.floor(player.y/(WORLD_H/3)));track=["garden","ruins","industrial"][band]||"battle";}
 window.BWSound.playBgm(track,{fade:1250});
}
function updateHud(){
 if(!player)return;
 $("hpText").textContent=`${Math.ceil(player.hp)} / ${Math.ceil(player.maxHp)}`;
 $("bloodText").textContent=`${Math.floor(player.blood)} / ${Math.floor(player.maxBlood)}`;
 $("hpBar").style.width=`${clamp(player.hp/player.maxHp*100,0,100)}%`;$("bloodBar").style.width=`${clamp(player.blood/player.maxBlood*100,0,100)}%`;
 $("levelText").textContent=level;$("xpBar").style.width=`${clamp(xp/xpNeed*100,0,100)}%`;
 const activeBoss=enemies.find(e=>e.boss&&!e.dead);const bossHud=$("bossHud");
 if(activeBoss){show(bossHud,true);$("bossHudName").textContent=activeBoss.name;$("bossHudTitle").textContent=activeBoss.title;$("bossHpBar").style.width=`${clamp(activeBoss.hp/activeBoss.maxHp*100,0,100)}%`;$("bossHpText").textContent=`${Math.ceil(activeBoss.hp).toLocaleString()} / ${Math.ceil(activeBoss.maxHp).toLocaleString()}`;$("bossActionText").textContent=`ATTACK PATTERNS ${activeBoss.actionsTotal||5}`}else show(bossHud,false);
 updateAdaptiveBgm();
 $("timer").textContent=mmss(elapsed);$("killCount").textContent=killCount;updateCoinDisplays();
 const band=Math.min(2,Math.floor(player.y/(WORLD_H/3)));
 biomeName=["OVERGROWN GARDEN","OLD TOWN RUINS","INDUSTRIAL FRINGE"][band];
 $("stageLabel").textContent=mode==="stage"?`STAGE ${String(stageCampaign.stage).padStart(2,"0")} / ${STAGE_MAX} · ${stageCampaign.points} PT`:mode==="story"?`STORY 01 · ${storyRun?.phase==="outbreak"?"モンスター大量発生":storyRun?.phase==="maruti"?"まるてぃ":storyRun?.phase==="ark_path"?"Arkへの道":storyRun?.phase==="nitro"?"ニトロ":"序章"}`:`AREA ${String(stage).padStart(2,"0")} · ${["庭園跡","旧市街","工業外縁"][band]}`;
 const ready=skillTimer<=0&&player.blood>=Math.max(8,CHARACTERS[selected].skillCost*(1-Math.min(.55,upgrades.skillCost||0)));
 $("skillBtn").disabled=!ready;$("skillCooldown").textContent=skillTimer>0?`${skillTimer.toFixed(1)}s`:ready?"READY":"NO BLOOD";
 $("ownedCount").textContent=Object.values(abilityLevels).filter(v=>v>0).length;
 const comboNames=COMBOS.filter(c=>activeCombos[c.id]);
 const comboCount=comboNames.length;
 const comboTitle=$("comboHudTitle"),comboValue=$("comboCount"),buffText=$("attackBuffText");
 if(comboValue)comboValue.textContent=`${comboCount} / ${COMBOS.length}`;
 if(attackBuffTimer>0){
  if(comboTitle)comboTitle.textContent="ATTACK BOOST";
  if(buffText)buffText.textContent=`${attackBuffTimer.toFixed(1)}s ／ 攻撃力 +45%`;
 }else{
  if(comboTitle)comboTitle.textContent=comboCount?"SPECIAL COMBO":"";
  if(buffText)buffText.textContent=comboNames.map(c=>c.name).join(" ／ ");
 }
 show(ui.combo,comboCount>0||attackBuffTimer>0);
}
const SIM_LIMITS=Object.freeze({enemies:96,bullets:180,enemyShots:44,particles:180,vfx:56,gems:220,fields:30,items:5});
function releaseAllInputs(){
 joyActive=false;pointerId=null;joy.x=0;joy.y=0;keys={};
 const stick=$("stick");if(stick)stick.style.transform="translate(0,0)";
}
function addBeam(x1,y1,x2,y2,color,width=3,life=.16){
 if(beamEffects.length>36)beamEffects.splice(0,beamEffects.length-36);
 beamEffects.push({x1,y1,x2,y2,color,width,life,max:life});
}
function addLightningBolt(x1,y1,x2,y2,color="#70e8ff",width=4,life=.24,branchCount=2){
 if(lightningEffects.length>40)lightningEffects.splice(0,lightningEffects.length-40);
 const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy)||1,px=-dy/d,py=dx/d;
 const segments=Math.max(5,Math.min(14,Math.ceil(d/34))),main=[{x:x1,y:y1}];
 for(let i=1;i<segments;i++){const t=i/segments,jitter=rand(-.12,.12)*Math.min(d,210)*(1-Math.abs(.5-t)*.8);main.push({x:x1+dx*t+px*jitter,y:y1+dy*t+py*jitter})}
 main.push({x:x2,y:y2});
 const paths=[main];
 for(let b=0;b<branchCount;b++){
  const idx=1+Math.floor(rand(1,Math.max(2,segments-2))),origin=main[Math.min(main.length-2,idx)],side=rand(-1,1),length=rand(22,58),dir=Math.atan2(dy,dx)+side*rand(.55,1.15);
  const mid={x:origin.x+Math.cos(dir)*length*.52+rand(-8,8),y:origin.y+Math.sin(dir)*length*.52+rand(-8,8)};
  paths.push([origin,mid,{x:origin.x+Math.cos(dir)*length,y:origin.y+Math.sin(dir)*length}]);
 }
 lightningEffects.push({paths,color,width,life,max:life});
}
function drawLightningEffects(){
 for(const fx of lightningEffects){
  const alpha=clamp(fx.life/fx.max,0,1);
  for(const path of fx.paths){
   if(path.length<2)continue;
   ctx.save();ctx.globalAlpha=alpha*.36;ctx.strokeStyle=fx.color;ctx.lineWidth=fx.width*4.2;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();ctx.moveTo(path[0].x,path[0].y);for(let i=1;i<path.length;i++)ctx.lineTo(path[i].x,path[i].y);ctx.stroke();
   ctx.globalAlpha=alpha;ctx.strokeStyle=fx.color;ctx.lineWidth=fx.width*1.65;ctx.beginPath();ctx.moveTo(path[0].x,path[0].y);for(let i=1;i<path.length;i++)ctx.lineTo(path[i].x,path[i].y);ctx.stroke();
   ctx.globalAlpha=alpha;ctx.strokeStyle="#f5fdff";ctx.lineWidth=Math.max(1,fx.width*.58);ctx.beginPath();ctx.moveTo(path[0].x,path[0].y);for(let i=1;i<path.length;i++)ctx.lineTo(path[i].x,path[i].y);ctx.stroke();ctx.restore();
  }
 }
}
function addVfx(x,y,type,color,scale=1,life=.34,angle=0){
 if(vfx.length>=SIM_LIMITS.vfx)vfx.shift();
 const effect={x,y,type,color,scale,life,max:life,angle,phase:rand(0,Math.PI*2),accent:null};vfx.push(effect);return effect;
}
function drawVfx(){
 for(const f of vfx){
  const t=1-clamp(f.life/f.max,0,1),fade=clamp(f.life/f.max,0,1),r=(10+54*t)*f.scale;
  ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle||0);ctx.globalAlpha=fade;
  if(f.type==="ring"||f.type==="nova"){
   ctx.strokeStyle=f.color;ctx.lineWidth=f.type==="nova"?4:2.2;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
   if(f.type==="nova"){ctx.globalAlpha=fade*.18;ctx.fillStyle=f.color;ctx.beginPath();ctx.arc(0,0,r*.82,0,Math.PI*2);ctx.fill()}
   ctx.globalAlpha=fade*.75;ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,r*.72,0,Math.PI*2);ctx.stroke();
  }else if(f.type==="evolution"){
   ctx.strokeStyle=f.color;ctx.lineWidth=3.2;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
   ctx.globalAlpha=fade*.72;ctx.strokeStyle="#fff4c9";ctx.lineWidth=2;
   for(let i=0;i<16;i++){const a=i*Math.PI/8+f.phase*.08,inner=r*(.28+(i%2)*.08),outer=r*(.82+(i%3)*.08);ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke()}
   ctx.globalAlpha=fade*.55;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,r*.58,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#ffffff";ctx.fillRect(-3,-3,6,6);
  }else if(f.type==="flowerSeal"){
   const spin=f.phase+(1-t)*.85;ctx.rotate(spin);ctx.strokeStyle=f.color;ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(0,0,r*.92,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=fade*.72;ctx.lineWidth=1.1;ctx.beginPath();ctx.arc(0,0,r*.68,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(0,0,r*.31,0,Math.PI*2);ctx.stroke();
   for(let i=0;i<12;i++){const a=i*Math.PI/6,inner=r*.42,outer=r*.88;ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke();ctx.save();ctx.translate(Math.cos(a)*r*.74,Math.sin(a)*r*.74);ctx.rotate(a);ctx.beginPath();ctx.ellipse(0,0,Math.max(2,r*.075),Math.max(4,r*.14),0,0,Math.PI*2);ctx.stroke();ctx.restore()}
   ctx.globalAlpha=fade*.9;ctx.fillStyle="#fff4cd";ctx.beginPath();ctx.arc(0,0,Math.max(2,r*.09),0,Math.PI*2);ctx.fill();
  }else if(f.type==="petalStorm"){
   const spin=f.phase+(1-t)*1.9;ctx.rotate(spin);for(let i=0;i<18;i++){const a=i*Math.PI/9,orbit=r*(.42+(i%3)*.075);ctx.save();ctx.translate(Math.cos(a)*orbit,Math.sin(a)*orbit);ctx.rotate(a+Math.PI/2);ctx.fillStyle=i%3===0?"#fff2c4":f.color;ctx.globalAlpha=fade*(.45+(i%2)*.2);ctx.beginPath();ctx.ellipse(0,0,Math.max(2,r*.035),Math.max(4,r*.11),0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#fff9e6";ctx.lineWidth=.8;ctx.stroke();ctx.restore()}
  }else if(f.type==="thunderCrest"){
   const spin=f.phase+(1-t)*2.7;ctx.rotate(spin);ctx.strokeStyle=f.color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,r*.86,0,Math.PI*2);ctx.stroke();ctx.lineWidth=1.8;for(let i=0;i<8;i++){const a=i*Math.PI/4,rr=r*(.55+(i%2)*.16),ex=Math.cos(a)*r*.96,ey=Math.sin(a)*r*.96;ctx.beginPath();ctx.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);ctx.lineTo(Math.cos(a+.12)*rr*.72+Math.cos(a)*r*.18,Math.sin(a+.12)*rr*.72+Math.sin(a)*r*.18);ctx.lineTo(ex,ey);ctx.stroke();}
   ctx.fillStyle="#effcff";ctx.globalAlpha=fade*.85;ctx.beginPath();ctx.arc(0,0,r*.12,0,Math.PI*2);ctx.fill();
  }else if(f.type==="slash"){
   ctx.strokeStyle=f.color;ctx.lineCap="round";ctx.lineWidth=7*(1-t)+1;ctx.beginPath();ctx.moveTo(-r*.9,r*.24);ctx.lineTo(r*.85,-r*.30);ctx.stroke();
   ctx.strokeStyle="#ffffff";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-r*.72,r*.12);ctx.lineTo(r*.72,-r*.22);ctx.stroke();
  }else if(f.type==="muzzle"){
   ctx.fillStyle=f.color;ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(r*.95,0);ctx.lineTo(0,4);ctx.lineTo(r*.48,0);ctx.closePath();ctx.fill();
   ctx.fillStyle="#ffffff";ctx.fillRect(r*.28,-1.2,r*.42,2.4);
  }else if(f.type==="abilitySigil"||f.type==="abilityHalo"||f.type==="abilitySpiral"){
   ctx.strokeStyle=f.color;ctx.lineWidth=2.3;ctx.beginPath();ctx.arc(0,0,r*.82,0,Math.PI*2);ctx.stroke();
   ctx.globalAlpha=fade*.72;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,r*.56,0,Math.PI*2);ctx.stroke();
   const turn=f.phase+(1-t)*(f.type==="abilitySpiral"?4:1.2);
   for(let i=0;i<12;i++){const a=turn+i*Math.PI/6,inner=r*(f.type==="abilityHalo"?.30:.46),outer=r*(.72+(i%3)*.08);ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a+.12)*outer,Math.sin(a+.12)*outer);ctx.stroke()}
   ctx.globalAlpha=fade*.9;ctx.fillStyle="#ffffff";ctx.beginPath();ctx.arc(0,0,Math.max(2,r*.10),0,Math.PI*2);ctx.fill();
  }else if(f.type==="fireBurst"){
   ctx.rotate(f.phase);for(let i=0;i<12;i++){const a=i*Math.PI/6,rr=r*(.55+(i%3)*.08);ctx.fillStyle=i%2?f.color:"#fff0b0";ctx.globalAlpha=fade*(.55+(i%3)*.12);ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.20,Math.sin(a)*r*.20);ctx.quadraticCurveTo(Math.cos(a+.22)*rr,Math.sin(a+.22)*rr,Math.cos(a)*r,Math.sin(a)*r);ctx.quadraticCurveTo(Math.cos(a-.22)*rr,Math.sin(a-.22)*rr,Math.cos(a)*r*.20,Math.sin(a)*r*.20);ctx.fill()}
  }else if(f.type==="iceShards"||f.type==="crystalBurst"){
   ctx.rotate(f.phase);for(let i=0;i<10;i++){const a=i*Math.PI/5,rr=r*(.66+(i%2)*.18);ctx.save();ctx.rotate(a);ctx.translate(rr,0);ctx.fillStyle=f.type==="iceShards"?"#eaffff":f.color;ctx.strokeStyle="#ffffff";ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(0,-r*.13);ctx.lineTo(r*.22,0);ctx.lineTo(0,r*.13);ctx.lineTo(-r*.09,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}
  }else if(f.type==="bloodBurst"||f.type==="venomCloud"){
   for(let i=0;i<12;i++){const a=f.phase+i*Math.PI/6,rr=r*(.38+(i%4)*.16),sz=f.type==="venomCloud"?r*(.055+(i%3)*.02):r*(.035+(i%2)*.025);ctx.globalAlpha=fade*(f.type==="venomCloud"?.32:.75);ctx.fillStyle=i%3===0?"#fff0c8":f.color;ctx.beginPath();ctx.ellipse(Math.cos(a)*rr,Math.sin(a)*rr*.72,sz,sz*(f.type==="venomCloud"?1.25:.58),a,0,Math.PI*2);ctx.fill()}
   ctx.globalAlpha=fade*.8;ctx.strokeStyle=f.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r*.42,0,Math.PI*2);ctx.stroke();
  }else if(f.type==="shieldFlash"){
   ctx.rotate(Math.PI/6+f.phase*.04);ctx.strokeStyle=f.color;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.72,-r*.55);ctx.lineTo(r*.64,r*.42);ctx.lineTo(0,r);ctx.lineTo(-r*.64,r*.42);ctx.lineTo(-r*.72,-r*.55);ctx.closePath();ctx.stroke();ctx.globalAlpha=fade*.24;ctx.fillStyle=f.color;ctx.fill();
  }else if(f.type==="healPulse"){
   ctx.strokeStyle=f.color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,r*.78,0,Math.PI*2);ctx.stroke();ctx.fillStyle=f.accent||"#fff";ctx.fillRect(-r*.10,-r*.42,r*.20,r*.84);ctx.fillRect(-r*.42,-r*.10,r*.84,r*.20);ctx.globalAlpha=fade*.55;ctx.beginPath();ctx.arc(0,0,r*.48,0,Math.PI*2);ctx.stroke();
  }else if(f.type==="gravityWell"||f.type==="magnetPulse"){
   ctx.rotate(f.phase+(1-t)*.9);ctx.strokeStyle=f.color;ctx.lineWidth=2.4;for(let i=0;i<4;i++){ctx.beginPath();ctx.ellipse(0,0,r*(.25+i*.17),r*(.13+i*.10),i*.42,0,Math.PI*2);ctx.stroke()}if(f.type==="magnetPulse"){ctx.beginPath();ctx.moveTo(-r*.72,-r*.25);ctx.lineTo(-r*.42,-r*.25);ctx.lineTo(-r*.42,r*.3);ctx.moveTo(r*.72,-r*.25);ctx.lineTo(r*.42,-r*.25);ctx.lineTo(r*.42,r*.3);ctx.stroke()}
  }else if(f.type==="windShear"){
   ctx.strokeStyle=f.color;ctx.lineWidth=3;ctx.lineCap="round";for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(-r*.95,i*r*.22);ctx.quadraticCurveTo(-r*.12,(i-1)*r*.18,r*.95,i*r*.12);ctx.stroke()}
  }else if(f.type==="sonicWave"||f.type==="shockwave"){
   ctx.strokeStyle=f.color;ctx.lineWidth=f.type==="shockwave"?4:2.4;for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(0,0,r*(.28+i*.19),-Math.PI*.82,Math.PI*.82);ctx.stroke();ctx.beginPath();ctx.arc(0,0,r*(.28+i*.19),Math.PI*.18,Math.PI*1.82);ctx.stroke()}
  }else if(f.type==="starBurst"||f.type==="beamFlare"){
   ctx.rotate(f.phase);ctx.strokeStyle=f.color;ctx.lineWidth=f.type==="beamFlare"?3:2.3;for(let i=0;i<(f.type==="beamFlare"?8:12);i++){const a=i*(Math.PI*2/(f.type==="beamFlare"?8:12)),inner=r*(i%2?.26:.1),outer=r*(i%2?.75:1.0);ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke()}if(f.type==="beamFlare"){ctx.strokeRect(-r*.5,-r*.5,r,r)}
  }else if(f.type==="gearBurst"){
   ctx.rotate(f.phase);ctx.strokeStyle=f.color;ctx.lineWidth=3;for(let ring=0;ring<2;ring++){const rr=r*(ring?.52:.9);ctx.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8,rad=rr*(i%2?.88:1);const px=Math.cos(a)*rad,py=Math.sin(a)*rad;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)}ctx.closePath();ctx.stroke()}ctx.beginPath();ctx.arc(0,0,r*.2,0,Math.PI*2);ctx.stroke();
  }else{
   ctx.strokeStyle=f.color;ctx.lineWidth=2.5;ctx.lineCap="square";
   for(let i=0;i<8;i++){const a=f.phase+i*Math.PI/4,inner=r*.48,outer=r*(.82+(i%2)*.16);ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke()}
   ctx.fillStyle="#ffffff";ctx.fillRect(-2,-2,4,4);
  }
  ctx.restore();
 }
}
const PLAYER_PROJECTILE_STYLES={
 suzune:["petal","crescent","star","orb","spiral","ring","drop","flare"],
 soka:["bolt","diamond","sword","flare","ring","crescent","shard","star"]
};
function launchBullet(x,y,angle,damage,color,r,options={}){
 if(bullets.length>=SIM_LIMITS.bullets)return null;
 const speed=options.speed||360,life=options.life||1.05;
 const defaultStyles=PLAYER_PROJECTILE_STYLES[selected]||PLAYER_PROJECTILE_STYLES.soka;
 const shape=options.shape||defaultStyles[projectileStyleCursor++%defaultStyles.length];
 const b={x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life,damage,color,r,shape,phase:rand(0,Math.PI*2),pierce:options.pierce||0,homing:options.homing||0,dead:false,exploded:false,
  ricochetLeft:options.ricochet||0,split:options.split||false,splitDone:false,returning:options.returning||false,returnStarted:false,mini:!!options.mini,fire:!!options.fire,burnPower:options.burnPower||0,homingTarget:null,homingScan:0};
 bullets.push(b);return b;
}
function drawProjectileGlyph(x,y,r,color,shape="diamond",angle=0,alpha=1,phase=0){
 const unit=Math.max(2.4,r*.72);
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(angle);ctx.globalAlpha=alpha;
 // Bright blocky halo, matching the reference's luminous pixel projectiles.
 ctx.globalAlpha=alpha*.18;ctx.fillStyle=color;ctx.fillRect(-unit*2.0,-unit*2.0,unit*4.0,unit*4.0);
 ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=Math.max(2,unit*.48);ctx.lineJoin="miter";
 const poly=pts=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill()};
 const star=(arms=4,outer=unit*2.2,inner=unit*.72)=>{const pts=[];for(let i=0;i<arms*2;i++){const a=-Math.PI/2+i*Math.PI/arms,rr=i%2?inner:outer;pts.push([Math.cos(a)*rr,Math.sin(a)*rr])}poly(pts)};
 if(shape==="crescent"){
  ctx.beginPath();ctx.arc(0,0,unit*2.0,-Math.PI*.42,Math.PI*.42,false);ctx.arc(unit*.88,-unit*.24,unit*1.72,Math.PI*.43,-Math.PI*.43,true);ctx.closePath();ctx.fill();
  ctx.fillStyle="#ffffff";ctx.fillRect(-unit*.2,-unit*.45,unit*.48,unit*.9);
 }else if(shape==="star"||shape==="flare"){
  star(shape==="flare"?4:8,unit*(shape==="flare"?2.3:2.05),unit*.54);
  ctx.fillStyle="#ffffff";ctx.fillRect(-unit*.42,-unit*.42,unit*.84,unit*.84);
  if(shape==="flare"){ctx.fillStyle=color;ctx.fillRect(-unit*2.8,-unit*.28,unit*.55,unit*.55);ctx.fillRect(unit*2.25,-unit*.28,unit*.55,unit*.55);ctx.fillRect(-unit*.28,-unit*2.8,unit*.55,unit*.55);ctx.fillRect(-unit*.28,unit*2.25,unit*.55,unit*.55)}
 }else if(shape==="orb"){
  ctx.fillRect(-unit*1.15,-unit*1.15,unit*2.3,unit*2.3);ctx.fillStyle="#ffffff";ctx.fillRect(-unit*.48,-unit*.48,unit*.96,unit*.96);
  ctx.fillStyle=color;for(const [sx,sy] of [[0,-2.05],[2.05,0],[0,2.05],[-2.05,0]])ctx.fillRect(sx*unit-unit*.27,sy*unit-unit*.27,unit*.54,unit*.54);
 }else if(shape==="beam"||shape==="sword"||shape==="shard"){
  const long=shape==="beam"?3.15:2.5,wide=shape==="sword"?unit*.64:unit*.86;
  poly([[-wide,-unit*long*.55],[0,-unit*long],[wide,-unit*long*.55],[wide,unit*long*.48],[0,unit*long],[-wide,unit*long*.48]]);
  if(shape==="sword"){ctx.fillStyle="#f7fbff";ctx.fillRect(-unit*.16,-unit*long*.72,unit*.32,unit*long*1.28);ctx.fillStyle=color;ctx.fillRect(-unit*1.3,unit*.45,unit*2.6,unit*.36)}
  else{ctx.fillStyle="#ffffff";ctx.fillRect(-unit*.18,-unit*long*.58,unit*.36,unit*long*1.16)}
 }else if(shape==="bolt"){
  poly([[-unit*.25,-unit*2.4],[unit*1.1,-unit*.4],[unit*.35,-unit*.4],[unit*.7,unit*2.3],[-unit*1.1,unit*.1],[-unit*.35,unit*.1]]);
  ctx.fillStyle="#ffffff";ctx.fillRect(-unit*.1,-unit*.9,unit*.42,unit*1.0);
 }else if(shape==="ring"||shape==="rune"){
  ctx.strokeStyle=color;ctx.lineWidth=Math.max(2,unit*.5);ctx.strokeRect(-unit*1.55,-unit*1.55,unit*3.1,unit*3.1);
  ctx.strokeStyle="#ffffff";ctx.lineWidth=Math.max(1.5,unit*.24);ctx.strokeRect(-unit*.88,-unit*.88,unit*1.76,unit*1.76);
  ctx.fillStyle=color;ctx.fillRect(-unit*.26,-unit*.26,unit*.52,unit*.52);
 }else if(shape==="spiral"){
  ctx.strokeStyle=color;ctx.lineWidth=Math.max(2,unit*.54);ctx.beginPath();ctx.arc(0,0,unit*1.65,phase,phase+Math.PI*1.55);ctx.stroke();
  ctx.fillStyle="#ffffff";ctx.fillRect(-unit*.33,-unit*.33,unit*.66,unit*.66);ctx.fillStyle=color;ctx.fillRect(unit*1.45,-unit*.5,unit*.62,unit*.62);
 }else if(shape==="drop"){
  ctx.beginPath();ctx.moveTo(0,-unit*2.45);ctx.lineTo(unit*1.48,unit*.45);ctx.lineTo(unit*.92,unit*1.75);ctx.lineTo(0,unit*2.12);ctx.lineTo(-unit*.92,unit*1.75);ctx.lineTo(-unit*1.48,unit*.45);ctx.closePath();ctx.fill();
  ctx.fillStyle="#ffffff";ctx.fillRect(-unit*.3,-unit*.15,unit*.6,unit*1.0);
 }else if(shape==="petal"){
  for(let i=0;i<4;i++){ctx.save();ctx.rotate(i*Math.PI/2);poly([[-unit*.35,-unit*.25],[0,-unit*1.8],[unit*.35,-unit*.25],[0,unit*.35]]);ctx.restore()}
  ctx.fillStyle="#ffffff";ctx.fillRect(-unit*.4,-unit*.4,unit*.8,unit*.8);
 }else{
  poly([[0,-unit*2.1],[unit*1.35,0],[0,unit*2.1],[-unit*1.35,0]]);ctx.fillStyle="#ffffff";ctx.fillRect(-unit*.38,-unit*.38,unit*.76,unit*.76);
 }
 ctx.restore();
}

// Ability activation VFX: triggered by the actual effect (attack, hit, defense, pickup, movement, etc.), not by selecting an upgrade.
const ABILITY_EVENT_IDS={
 attack:["power","haste","scope","widebarrel","piercingtip","criticaleye","criticalforce","velocity","heavybullet","blastcharge","shockimpact","scorch","chill","venom","homing","stabilization","laststand","weakening","energyreturn","overload","chainreactor","bloodedge","echoVolley","backshot","crossfire","ricochet","beamLance","marking","armorBreak","finisher","piercingLine","boomerang","chainSpark","splashKill","snipe","stormFan","chargedRound","splitShot","targetLock","novaRound","arcCannon","pulseMissile","seismicWave","petal","wither","rose","herb","pollen","chain","predict","arc","surge","overcharge","cinderShot","prismCore","hellfire","runeSpear","railgun"],
 onHit:["blastcharge","shockimpact","scorch","chill","venom","energyreturn","weakening","bloodedge","ricochet","beamLance","marking","armorBreak","finisher","boomerang","chainSpark","splashKill","splitShot","targetLock","chargedRound","cinderShot","wildfire","pollenBurst"],
 periodic:["pulsewave","orbitweapon","supportdrone","stormcharge","meteor","seekerSwarm","gravityWell","storm","deadleaf","garden","thorn","lightningcoat","overdrive","frostbarrier","firestorm","phoenix","hellfire","summonWisp","summonHound","summonGolem","summonCrow","summonKnight","summonMimic","timeSnare","bloodMine","voidRift","crystalLattice","runeSpear","soulHarvest","sanguinePact","starfall","counterCurrent","vinewall","bloomRain","ancientTree","thunderclap","railgun","staticField"],
 skill:["skillamplifier","costcompression","quickcooling","territory","persistence","root","bloom","flashstep","vinewall","thunderclap"],
 defense:["vital","armor","evasion","barrier","levelrepair","salvage","emergencycore","regen","garden","frostbarrier","phoenix","phaseStep","counterCurrent","staticField"],
 movement:["swift","blitz","overdrive","flashstep","magmaTrail","phaseStep","windShear","afterimage"],
 pickup:["magnet","blood","bloodreservoir","bloodharvest","treasure","crystalShards","energyreturn","soulHarvest"],
 kill:["salvage","shardBurst","splashKill","crystalShards","wildfire","pollenBurst","soulHarvest"]
};
const ABILITY_FX_THEME={
 flower:{type:"petalStorm",secondary:"flowerSeal",color:"#e4cc75",accent:"#c2edac"},
 thunder:{type:"thunderCrest",secondary:"beamFlare",color:"#69dfff",accent:"#effcff"},
 frost:{type:"iceShards",secondary:"ring",color:"#8eeaff",accent:"#f4ffff"},
 fire:{type:"fireBurst",secondary:"shockwave",color:"#ff9a5b",accent:"#fff0b0"},
 blood:{type:"bloodBurst",secondary:"ring",color:"#ee557c",accent:"#ffc0d0"},
 shield:{type:"shieldFlash",secondary:"nova",color:"#9cdbff",accent:"#f3ffff"},
 heal:{type:"healPulse",secondary:"flowerSeal",color:"#a7e7b2",accent:"#fff5cd"},
 gravity:{type:"gravityWell",secondary:"sonicWave",color:"#b89aff",accent:"#efe6ff"},
 crystal:{type:"crystalBurst",secondary:"nova",color:"#9be6ff",accent:"#ffffff"},
 wind:{type:"windShear",secondary:"ring",color:"#c8efff",accent:"#ffffff"},
 poison:{type:"venomCloud",secondary:"bloodBurst",color:"#9dda75",accent:"#efffb1"},
 sonic:{type:"sonicWave",secondary:"shockwave",color:"#e4c7ff",accent:"#ffffff"},
 machine:{type:"gearBurst",secondary:"beamFlare",color:"#e3bd78",accent:"#fff0c3"},
 star:{type:"starBurst",secondary:"nova",color:"#ffe18d",accent:"#ffffff"},
 rune:{type:"abilitySigil",secondary:"nova",color:"#c5b9ff",accent:"#ffffff"}
};
const ABILITY_VFX_OVERRIDES={
 firestorm:{type:"fireBurst",secondary:"starBurst",color:"#ff713f",accent:"#ffe2a0"},magmaTrail:{type:"shockwave",secondary:"fireBurst",color:"#ed6b34",accent:"#ffc16a"},phoenix:{type:"starBurst",secondary:"fireBurst",color:"#ff9d45",accent:"#fff0c5"},hellfire:{type:"beamFlare",secondary:"fireBurst",color:"#ff563d",accent:"#ffd29a"},cinderShot:{type:"windShear",secondary:"fireBurst",color:"#ffad55",accent:"#fff0b0"},wildfire:{type:"venomCloud",secondary:"fireBurst",color:"#ec643a",accent:"#ffd18a"},
 summonWisp:{type:"starBurst",secondary:"crystalBurst",color:"#82e5ff",accent:"#efffff"},summonHound:{type:"slash",secondary:"bloodBurst",color:"#d86b87",accent:"#ffe2e8"},summonGolem:{type:"gearBurst",secondary:"shockwave",color:"#b6a58b",accent:"#fff0c8"},summonCrow:{type:"windShear",secondary:"starBurst",color:"#8e9bb7",accent:"#f3f5ff"},summonKnight:{type:"slash",secondary:"thunderCrest",color:"#c2d8ed",accent:"#ffffff"},summonMimic:{type:"abilitySigil",secondary:"bloodBurst",color:"#d8a56c",accent:"#fff0c5"},
 timeSnare:{type:"gravityWell",secondary:"abilitySigil",color:"#9a8bd9",accent:"#e3dfff"},bloodMine:{type:"bloodBurst",secondary:"shockwave",color:"#d94d70",accent:"#ffcfda"},phaseStep:{type:"windShear",secondary:"starBurst",color:"#c8d8ff",accent:"#ffffff"},voidRift:{type:"gravityWell",secondary:"nova",color:"#9c73df",accent:"#e8d7ff"},crystalLattice:{type:"crystalBurst",secondary:"abilitySpiral",color:"#9ce8ff",accent:"#ffffff"},runeSpear:{type:"beamFlare",secondary:"abilitySigil",color:"#c0a7ff",accent:"#fffaff"},windShear:{type:"windShear",secondary:"sonicWave",color:"#bcecff",accent:"#ffffff"},soulHarvest:{type:"bloodBurst",secondary:"starBurst",color:"#aa9aff",accent:"#fff0ff"},sanguinePact:{type:"bloodBurst",secondary:"abilityHalo",color:"#d94a70",accent:"#ffc1d1"},starfall:{type:"starBurst",secondary:"nova",color:"#ffe18b",accent:"#ffffff"},counterCurrent:{type:"sonicWave",secondary:"shockwave",color:"#9edfff",accent:"#ffffff"},prismCore:{type:"crystalBurst",secondary:"beamFlare",color:"#d2b7ff",accent:"#ffffff"},
 vinewall:{type:"flowerSeal",secondary:"petalStorm",color:"#8ebf74",accent:"#e5efb1"},pollenBurst:{type:"venomCloud",secondary:"petalStorm",color:"#b3d878",accent:"#f5ffd0"},bloomRain:{type:"petalStorm",secondary:"flowerSeal",color:"#e9a7c9",accent:"#fff0d8"},ancientTree:{type:"flowerSeal",secondary:"starBurst",color:"#87b878",accent:"#f6e9a8"},thunderclap:{type:"thunderCrest",secondary:"shockwave",color:"#55d6ff",accent:"#ffffff"},railgun:{type:"beamFlare",secondary:"thunderCrest",color:"#7de7ff",accent:"#ffffff"},afterimage:{type:"windShear",secondary:"thunderCrest",color:"#a4eaff",accent:"#ffffff"},staticField:{type:"thunderCrest",secondary:"gravityWell",color:"#7bdfff",accent:"#ffffff"}
};
function abilityThemeFor(id){
 const text=id.toLowerCase();
 if(/venom|poison|toxin|rose|pollenburst/.test(text))return ABILITY_FX_THEME.poison;
 if(/petal|wither|deadleaf|herb|root|bloom|thorn|garden|pollen|vinewall|ancienttree/.test(text))return ABILITY_FX_THEME.flower;
 if(/lightning|thunder|chain|storm|overdrive|predict|blitz|surge|arc|flashstep|railgun|afterimage|staticfield/.test(text))return ABILITY_FX_THEME.thunder;
 if(/chill|frost|ice/.test(text))return ABILITY_FX_THEME.frost;
 if(/fire|magma|phoenix|hellfire|cinder|wildfire|scorch|burn|meteor|explosion|blast|impact|seismic/.test(text))return ABILITY_FX_THEME.fire;
 if(/blood|harvest|sanguine|bloodmine/.test(text))return ABILITY_FX_THEME.blood;
 if(/armor|shield|evasion|barrier|resist|weakening/.test(text))return ABILITY_FX_THEME.shield;
 if(/regen|heal|vital|salvage|emergency|levelrepair/.test(text))return ABILITY_FX_THEME.heal;
 if(/gravity|magnet|slow|knock|scope|timesnare|voidrift/.test(text))return ABILITY_FX_THEME.gravity;
 if(/crystal|treasure|shard|prismcore/.test(text))return ABILITY_FX_THEME.crystal;
 if(/swift|haste|velocity|speed|recoil|phasestep|windshear/.test(text))return ABILITY_FX_THEME.wind;
 if(/pulse|echo|double|sonic|resonance|countercurrent/.test(text))return ABILITY_FX_THEME.sonic;
 if(/gear|overload|compression|cooling|drone|reservoir|targetlock/.test(text))return ABILITY_FX_THEME.machine;
 if(/nova|star|critical|finisher|charged|starfall/.test(text))return ABILITY_FX_THEME.star;
 return ABILITY_FX_THEME.rune;
}
function activateAbilityVfx(id,x,y,angle=0,intensity=1){
 if(!rankOf(id)||!player)return false;
 const last=abilityFxLast[id]??-99;if(elapsed-last<.42)return false;abilityFxLast[id]=elapsed;
 const baseTheme=abilityThemeFor(id),override=ABILITY_VFX_OVERRIDES[id]||{},theme={...baseTheme,type:override.type||baseTheme.type,secondary:override.secondary||baseTheme.secondary,color:override.color||baseTheme.color,accent:override.accent||baseTheme.accent},power=clamp(intensity,.45,1.55),scale=1.28*power;
 const primary=addVfx(x,y,theme.type,theme.color,scale,.66,angle);if(primary)primary.accent=theme.accent;
 const secondary=addVfx(x,y,theme.secondary,theme.accent,scale*1.08,.58,-angle*.35);if(secondary)secondary.accent=theme.color;
 addVfx(x,y,"abilityHalo",theme.color,scale*1.12,.68,angle);
 if(id!="summonMimic"&&id!="summonCrow")addVfx(x,y,"abilitySpiral",theme.accent,scale*.82,.72,-angle);
 burst(x,y,theme.color,Math.round(6+power*3));
 if(baseTheme===ABILITY_FX_THEME.thunder){
  addLightningBolt(player.x,player.y,x,y,theme.color,2.7,.26,2);
 }else if(baseTheme===ABILITY_FX_THEME.flower){
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;addBeam(x,y,x+Math.cos(a)*54*power,y+Math.sin(a)*54*power,i%2?theme.color:theme.accent,1.6,.24)}
 }else if(baseTheme===ABILITY_FX_THEME.fire||baseTheme===ABILITY_FX_THEME.poison||baseTheme===ABILITY_FX_THEME.blood){
  addVfx(x,y,"shockwave",theme.color,scale*.72,.38,angle);
 }else if(baseTheme===ABILITY_FX_THEME.frost||baseTheme===ABILITY_FX_THEME.crystal){
  addVfx(x,y,"crystalBurst",theme.accent,scale*.82,.48,angle);
 }else if(baseTheme===ABILITY_FX_THEME.gravity){
  addVfx(x,y,"magnetPulse",theme.accent,scale*.72,.55,-angle);
 }
 return true;
}
function activateOwnedAbilityVfx(event,x=player?.x||0,y=player?.y||0,angle=0,intensity=.9){
 const ids=ABILITY_EVENT_IDS[event]||[],owned=ids.filter(id=>rankOf(id)>0);if(!owned.length)return 0;
 let cursor=abilityFxCursor[event]||0,fired=0,checked=0,max=event==="attack"?3:event==="onHit"?2:2;
 while(checked<owned.length&&fired<max){const id=owned[cursor%owned.length];cursor=(cursor+1)%owned.length;checked++;if(activateAbilityVfx(id,x,y,angle,intensity))fired++}
 abilityFxCursor[event]=cursor;return fired;
}
function triggerComboVfx(id,x=player?.x||0,y=player?.y||0,target=null){
 if(!activeCombos[id]||!player)return false;const last=comboFxLast[id]??-99;if(elapsed-last<1.15)return false;comboFxLast[id]=elapsed;
 if(id.startsWith("suzune")){
  addVfx(x,y,"flowerSeal",CHARACTERS.suzune.color,4.6,1.34);addVfx(x,y,"petalStorm",CHARACTERS.suzune.accent,5.2,1.18);addVfx(x,y,"starBurst","#fff2bd",4.1,.92);addVfx(x,y,"nova","#fff2bd",3.65,.95);addVfx(x,y,"abilitySpiral",CHARACTERS.suzune.color,3.8,1.22);
  for(let i=0;i<16;i++){const a=i*Math.PI/8;addBeam(x,y,x+Math.cos(a)*145,y+Math.sin(a)*145,i%3===0?"#fff4cb":CHARACTERS.suzune.color,i%3===0?3.0:1.8,.62)}
  burst(x,y,"#f4d987",66);burst(x,y,"#b7eaa7",38);flash=Math.max(flash,.25);shake=Math.max(shake,9);
  if(target){addVfx(target.x,target.y,"venomCloud","#9bd77a",2.45,.82);addVfx(target.x,target.y,"petalStorm","#fff0bf",2.1,.72);addVfx(target.x,target.y,"flowerSeal",CHARACTERS.suzune.color,1.75,.62)}
 }else{
  addVfx(x,y,"thunderCrest",CHARACTERS.soka.color,5.0,1.28);addVfx(x,y,"beamFlare",CHARACTERS.soka.accent,4.55,1.02);addVfx(x,y,"starBurst","#effcff",4.0,.94);addVfx(x,y,"nova","#effcff",3.75,.90);addVfx(x,y,"abilitySpiral",CHARACTERS.soka.color,4.0,1.15);
  for(let i=0;i<14;i++){const a=i*Math.PI/7;addLightningBolt(x,y,x+Math.cos(a)*150,y+Math.sin(a)*150,i%2?CHARACTERS.soka.color:CHARACTERS.soka.accent,3.1,.40,2)}
  burst(x,y,"#71ddff",78);burst(x,y,"#ffffff",44);flash=Math.max(flash,.30);shake=Math.max(shake,12);
  if(target){addLightningBolt(x,y,target.x,target.y,"#dffaff",5.6,.56,4);addVfx(target.x,target.y,"thunderCrest",CHARACTERS.soka.color,2.25,.78)}
 }
 sfx("combo");return true;
}

function damageArea(x,y,radius,damage,color,source="special"){
 for(const e of enemies){if(!e.dead&&Math.hypot(e.x-x,e.y-y)<=radius+e.r)hurtEnemy(e,damage,source)}
 const impactScale=Math.max(.8,radius/78),motif=selected==="suzune"?"flowerSeal":"thunderCrest";
 burst(x,y,color,Math.min(42,12+Math.floor(radius/10)));
 addVfx(x,y,"nova",color,impactScale*1.18,.62);
 addVfx(x,y,"ring",color,impactScale*1.12,.54);
 addVfx(x,y,motif,CHARACTERS[selected].accent||color,impactScale*.88,.48);
 flash=Math.max(flash,.07);shake=Math.max(shake,2.2);
}
function nearestOther(from,exclude=null,maxDist=190){
 let best=null,bestD=maxDist;
 for(const e of enemies){if(e.dead||e===exclude)continue;const d=Math.hypot(e.x-from.x,e.y-from.y);if(d<bestD){best=e;bestD=d}}
 return best;
}
const SUMMON_ABILITY_DEFS={
 summonWisp:{color:"#84eaff",accent:"#ffffff",speed:132,range:205,power:.56,shape:"wisp",role:"回復・支援",skillName:"蒼灯の加護",skillDesc:"一定間隔でプレイヤーのHPと血液を回復し、遠距離から蒼い追尾光弾を放つ"},
 summonHound:{color:"#d86b87",accent:"#ffe1e8",speed:176,range:54,power:.88,shape:"hound",role:"突撃・継続攻撃",skillName:"獄炎の咆哮",skillDesc:"敵へ高速突進し、噛みつきと裂傷を与えて短時間の継続ダメージを発生させる"},
 summonGolem:{color:"#b7a58a",accent:"#f6e4be",speed:78,range:70,power:.92,shape:"golem",role:"防御・守護",skillName:"守護の壁",skillDesc:"地面を叩いて周囲を攻撃・減速させ、定期的にプレイヤーへ防壁を付与する"},
 summonCrow:{color:"#8795b2",accent:"#eef2ff",speed:124,range:220,power:.66,shape:"crow",role:"偵察・弱体化",skillName:"闇影の羽",skillDesc:"上空から羽根刃を降らせ、複数の敵へ被ダメージ増加の刻印を付与する"},
 summonKnight:{color:"#b7d8f4",accent:"#ffffff",speed:148,range:170,power:1.02,shape:"knight",role:"直線斬撃・迎撃",skillName:"聖影の刃",skillDesc:"敵陣を横切る霊刃を放ち、直線上の敵をまとめて斬り払う"},
 summonMimic:{color:"#d9a56c",accent:"#fff0c8",speed:116,range:68,power:.82,shape:"mimic",role:"奇襲・補給",skillName:"喰らいつく宝箱",skillDesc:"敵の近くへ跳び込んで周囲を噛み砕き、ときどき血晶を生み出す"}
};
function applySpecialBurn(e,duration,damageScale){
 if(!e||e.dead)return;
 e.burn=Math.max(e.burn||0,duration);e.burnTick=Math.min(e.burnTick||.12,.12);
 e.specialBurnDamage=Math.max(e.specialBurnDamage||0,player.damage*damageScale);
}
function damageAlongLine(angle,length,width,damage,color,source="arc"){
 const ux=Math.cos(angle),uy=Math.sin(angle);let hits=0;
 for(const e of enemies){if(e.dead)continue;const vx=e.x-player.x,vy=e.y-player.y,along=vx*ux+vy*uy,side=Math.abs(vx*uy-vy*ux);if(along>0&&along<length&&side<width+e.r){hurtEnemy(e,damage,source);hits++}}
 addBeam(player.x,player.y,player.x+ux*length,player.y+uy*length,color,Math.max(2,width*.16),.20);
 return hits;
}
function tickAdvancedAbilities(dt,moveX=0,moveY=0){
 const moving=Math.hypot(moveX,moveY)>.10;
 const run=(id,base,action,cut=.10,min=.9)=>{
  const rank=upgrades[id]||0;if(rank<=0)return;
  const t=(advancedAbilityTimers[id]===undefined?base:advancedAbilityTimers[id])-dt;
  if(t<=0){action(rank);advancedAbilityTimers[id]=Math.max(min,base-rank*cut)}else advancedAbilityTimers[id]=t;
 };
 const target=nearest();
 run("firestorm",5.6,r=>{if(!target)return;activateAbilityVfx("firestorm",target.x,target.y,0,1.1);const radius=66+r*7;damageArea(target.x,target.y,radius,player.damage*(.48+r*.10),"#ff793e","fire");for(const e of enemies)if(Math.hypot(e.x-target.x,e.y-target.y)<radius+e.r)applySpecialBurn(e,2.2, .055+r*.012)},.14,2.6);
 run("phoenix",22,r=>{if(player.hp/player.maxHp<.30){activateAbilityVfx("phoenix",player.x,player.y,0,1.4);addVfx(player.x,player.y,"starBurst","#fff0b4",3.7,.82);damageArea(player.x,player.y,86+r*7,player.damage*(.7+r*.16),"#ff9b4a","fire");player.invuln=Math.max(player.invuln,.62);player.hp=Math.min(player.maxHp,player.hp+player.maxHp*.025)}},.15,10);
 run("hellfire",6.4,r=>{if(!target)return;const angle=Math.atan2(target.y-player.y,target.x-player.x);activateAbilityVfx("hellfire",player.x,player.y,angle,1.15);damageAlongLine(angle,Math.min(player.range,390),13+r*2,player.damage*(.72+r*.18),"#ff6744","fire");for(const e of enemies){const dx=e.x-player.x,dy=e.y-player.y;if(Math.hypot(dx,dy)<player.range&&Math.abs(dx*Math.sin(angle)-dy*Math.cos(angle))<18+r*2)applySpecialBurn(e,1.8,.045+r*.01)}},.12,3);
 run("bloodMine",5.8,r=>{if(!target||fields.length>=SIM_LIMITS.fields)return;activateAbilityVfx("bloodMine",target.x,target.y,0,1.05);fields.push({x:target.x,y:target.y,r:58+r*5,life:.68,arm:.58,damage:player.damage*(.68+r*.18),tick:.58,kind:"bloodMine",color:"#dc527b"})},.13,3);
 run("timeSnare",7.2,r=>{if(!target||fields.length>=SIM_LIMITS.fields)return;activateAbilityVfx("timeSnare",target.x,target.y,0,.95);fields.push({x:target.x,y:target.y,r:118+r*7,life:2.8,damage:player.damage*(.08+r*.02),tick:.55,kind:"timeSnare",color:"#a899e8"})},.15,3.2);
 run("voidRift",7.6,r=>{if(!target||fields.length>=SIM_LIMITS.fields)return;activateAbilityVfx("voidRift",target.x,target.y,0,1.1);fields.push({x:target.x,y:target.y,r:80+r*7,life:2.5,damage:player.damage*(.21+r*.04),tick:.4,kind:"voidRift",color:"#9d76e8"})},.16,3.4);
 run("crystalLattice",4.8,r=>{if(!target)return;activateAbilityVfx("crystalLattice",player.x,player.y,0,.95);const a=Math.atan2(target.y-player.y,target.x-player.x);for(let i=-1;i<=1;i++)launchBullet(player.x,player.y,a+i*.20,player.damage*(.34+r*.12),"#9cecff",3.2,{speed:340,life:1.1,pierce:1})},.12,2.4);
 run("runeSpear",6.1,r=>{if(!target)return;const a=Math.atan2(target.y-player.y,target.x-player.x);activateAbilityVfx("runeSpear",player.x,player.y,a,1.05);damageAlongLine(a,Math.min(player.range+90,440),17+r*2,player.damage*(.82+r*.20),"#c2a4ff","rune")},.14,2.7);
 run("starfall",6.6,r=>{const victims=enemies.filter(e=>!e.dead).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y)).slice(0,Math.min(4,2+Math.floor(r/2)));if(!victims.length)return;activateAbilityVfx("starfall",player.x,player.y,0,1.05);for(const e of victims){addBeam(e.x,e.y-100,e.x,e.y,"#ffe18b",3.6,.22);damageArea(e.x,e.y,35+r*3,player.damage*(.45+r*.10),"#ffe18b","star")}},.14,3.2);
 run("sanguinePact",5.1,r=>{const cost=1.8+r*.30;if(player.blood>=cost){player.blood-=cost;attackBuffTimer=Math.max(attackBuffTimer,2.4+r*.20);activateAbilityVfx("sanguinePact",player.x,player.y,0,.92);floatText(player.x,player.y-24,"BLOOD PACT","#ff9bb4")}},.07,3.1);
 run("counterCurrent",1.7,r=>{const close=enemies.filter(e=>!e.dead&&Math.hypot(e.x-player.x,e.y-player.y)<92+r*5);if(!close.length)return;activateAbilityVfx("counterCurrent",player.x,player.y,0,.9);for(const e of close){const d=Math.hypot(e.x-player.x,e.y-player.y)||1;e.x+=((e.x-player.x)/d)*(22+r*5);e.y+=((e.y-player.y)/d)*(22+r*5);hurtEnemy(e,player.damage*(.25+r*.075),"counter")}addVfx(player.x,player.y,"sonicWave","#9edfff",1.5,.35)},.06,.9);
 run("bloomRain",5.5,r=>{if(!target)return;activateAbilityVfx("bloomRain",target.x,target.y,0,1.0);const victims=enemies.filter(e=>!e.dead).sort((a,b)=>Math.hypot(a.x-target.x,a.y-target.y)-Math.hypot(b.x-target.x,b.y-target.y)).slice(0,3+Math.floor(r));for(const e of victims){addVfx(e.x,e.y,"petalStorm","#e9a7c9",.95,.34);hurtEnemy(e,player.damage*(.42+r*.10),"flower")}},.13,2.7);
 run("ancientTree",7.4,r=>{if(!target)return;activateAbilityVfx("ancientTree",player.x-34,player.y-28,.0,.92);addBeam(player.x-34,player.y-28,target.x,target.y,"#a4d47b",3.6,.28);hurtEnemy(target,player.damage*(.7+r*.19),"tree")},.14,3.8);
 run("thunderclap",6.3,r=>{activateAbilityVfx("thunderclap",player.x,player.y,0,1.22);for(const e of enemies){const d=Math.hypot(e.x-player.x,e.y-player.y);if(!e.dead&&d<120+r*8){addLightningBolt(player.x,player.y,e.x,e.y,"#75ddff",2.9,.28,2);hurtEnemy(e,player.damage*(.48+r*.13),"thunder")}}},.14,2.8);
 run("railgun",6.8,r=>{if(!target)return;const a=Math.atan2(target.y-player.y,target.x-player.x);activateAbilityVfx("railgun",player.x,player.y,a,1.08);damageAlongLine(a,Math.min(player.range+140,500),8+r*1.4,player.damage*(1.05+r*.23),"#7de7ff","railgun")},.12,3.0);
 run("staticField",5.5,r=>{if(fields.length>=SIM_LIMITS.fields)return;activateAbilityVfx("staticField",player.x,player.y,0,.88);fields.push({x:player.x,y:player.y,r:104+r*8,life:2.7,damage:player.damage*(.13+r*.03),tick:.55,kind:"static",color:"#78dcff"})},.14,2.9);
 run("vinewall",6.0,r=>{if(!target||fields.length>=SIM_LIMITS.fields)return;activateAbilityVfx("vinewall",target.x,target.y,0,.95);fields.push({x:target.x,y:target.y,r:88+r*7,life:2.8,damage:player.damage*(.14+r*.035),tick:.4,kind:"vine",color:"#9fc878"})},.14,3.0);

 if(moving){
  run("magmaTrail",1.9,r=>{const d=Math.hypot(moveX,moveY)||1,x=player.x-moveX/d*28,y=player.y-moveY/d*28;if(fields.length<SIM_LIMITS.fields)fields.push({x,y,r:44+r*5,life:2.4,damage:player.damage*(.20+r*.05),tick:.35,kind:"magma",color:"#ed783e"});activateAbilityVfx("magmaTrail",x,y,Math.atan2(moveY,moveX),.9)},.08,.82);
  run("phaseStep",4.6,r=>{player.invuln=Math.max(player.invuln,.20+r*.035);activateAbilityVfx("phaseStep",player.x,player.y,Math.atan2(moveY,moveX),.92);damageArea(player.x-moveX*28,player.y-moveY*28,36+r*4,player.damage*(.20+r*.06),"#c8d8ff","phase")},.08,2.2);
  run("windShear",2.55,r=>{const x=player.x-moveX*42,y=player.y-moveY*42;activateAbilityVfx("windShear",x,y,Math.atan2(moveY,moveX),.85);damageArea(x,y,52+r*5,player.damage*(.27+r*.065),"#bcecff","wind")},.08,1.05);
  run("afterimage",2.9,r=>{const x=player.x-moveX*50,y=player.y-moveY*50;activateAbilityVfx("afterimage",x,y,Math.atan2(moveY,moveX),.92);damageArea(x,y,54+r*5,player.damage*(.32+r*.075),"#a4eaff","afterimage")},.08,1.2);
 }
}
const SUMMON_PIXEL_PALETTES={
 summonWisp:{body:"#75eaff",shade:"#287dba",light:"#eaffff",shape:"wisp"},
 summonHound:{body:"#d96d91",shade:"#71384f",light:"#ffe3eb",shape:"hound"},
 summonGolem:{body:"#b9a58b",shade:"#66594d",light:"#fff0c9",shape:"golem"},
 summonCrow:{body:"#8798ba",shade:"#3b4562",light:"#f2f5ff",shape:"crow"},
 summonKnight:{body:"#b9d8ee",shade:"#526b91",light:"#ffffff",shape:"knight"},
 summonMimic:{body:"#d9a56c",shade:"#6c452c",light:"#fff0c8",shape:"mimic"},
 fusionSummonKing:{body:"#d7b7ff",shade:"#4b326e",light:"#ffffff",shape:"king"}
};
const SUMMON_SPRITE_CELLS={summonWisp:0,summonHound:1,summonGolem:2,summonCrow:3,summonKnight:4,summonMimic:5,fusionSummonKing:6};
const FUSION_SUMMON_ALLIES=["summonWisp","summonHound","summonGolem","summonCrow","summonKnight"];
function nearestFrom(from){
 let best=null,bestD=Infinity;
 for(const e of enemies){if(e.dead)continue;const d=Math.hypot(e.x-from.x,e.y-from.y);if(d<bestD){best=e;bestD=d}}
 return best;
}
function ensureSummonEntity(id,rank=1){
 const count=id==="fusionSummonKing"?1:Math.min(3,1+Math.floor((rank-1)/2));
 const existing=summonEntities.filter(e=>e.summonId===id&&!e.temporary);
 for(const e of existing)e.rank=rank;
 while(existing.length<count&&summonEntities.length<18){
  const a=Math.random()*Math.PI*2;
  const e={summonId:id,x:player.x+Math.cos(a)*rand(65,125),y:player.y+Math.sin(a)*rand(65,125),vx:0,vy:0,attack:rand(.2,1.1),supportTimer:rand(1.5,3.5),treasureTimer:rand(3,6),wander:rand(0,Math.PI*2),formationAngle:rand(0,Math.PI*2),targetEnemyRef:null,rank,kingPattern:0,temporary:false};
  summonEntities.push(e);existing.push(e);
 }
}
function spawnSummonEcho(id,rank,x,y,duration=11){
 if(summonEntities.filter(e=>e.temporary).length>=12)return false;
 const a=rand(0,Math.PI*2),r=rand(18,52);
 summonEntities.push({summonId:id,x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,vx:0,vy:0,attack:rand(.25,.9),supportTimer:rand(1,3),treasureTimer:rand(4,7),wander:rand(0,Math.PI*2),formationAngle:rand(0,Math.PI*2),targetEnemyRef:null,rank,temporary:true,tempLife:duration,kingPattern:0});
 return true;
}
function summonLineStrike(summon,target,length,width,damage,color){
 const angle=Math.atan2(target.y-summon.y,target.x-summon.x),ux=Math.cos(angle),uy=Math.sin(angle);
 let hits=0;
 for(const enemy of enemies){
  if(enemy.dead)continue;
  const vx=enemy.x-summon.x,vy=enemy.y-summon.y,along=vx*ux+vy*uy,side=Math.abs(vx*uy-vy*ux);
  if(along>0&&along<length&&side<width+enemy.r){hurtEnemy(enemy,damage,"summon");hits++}
 }
 addBeam(summon.x,summon.y,summon.x+ux*length,summon.y+uy*length,color,Math.max(3,width*.22),.28);
 return hits;
}
function triggerKingPattern(e,target,rank){
 const pattern=(e.kingPattern||0)%5;
 const power=player.damage*(2.2+rank*.55)*(1+rank*.10);
 const center=target?{x:target.x,y:target.y}:{x:player.x,y:player.y};
 if(pattern===0){
  // Pattern 1: chained all-target barrage.
  const victims=enemies.filter(v=>!v.dead).sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y)).slice(0,Math.min(18,8+rank*2));
  for(let i=0;i<victims.length;i++){const v=victims[i];addBeam(e.x,e.y,v.x,v.y,i%2?"#b99aff":"#8ceeff",3.2+rank*.25,.34);hurtEnemy(v,power*(.78+(i%3)*.08),"summon");addVfx(v.x,v.y,"starBurst",i%2?"#c59bff":"#b4f7ff",.95,.25)}
  addVfx(e.x,e.y,"nova","#b3eaff",2.3,.55);floatText(e.x,e.y-48,"万象連続攻撃","#d8f7ff");
 }else if(pattern===1){
  // Pattern 2: summon a complete allied vanguard from the five ingredients.
  for(const id of FUSION_SUMMON_ALLIES)spawnSummonEcho(id,5,e.x,e.y,16);
  // The five manifested allies always arrive as evolved RANK 5 summons.
  if(rank>=5)spawnSummonEcho("summonMimic",5,e.x,e.y,16);
  addVfx(e.x,e.y,"abilitySigil","#9c82ff",3.4,.85);addVfx(e.x,e.y,"nova","#a8edff",2.8,.68);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5,x=e.x+Math.cos(a)*82,y=e.y+Math.sin(a)*82;addVfx(x,y,"ring",i%2?"#c29aff":"#8deaff",1.4,.5)}
  floatText(e.x,e.y-48,"五眷属・召集","#e1d2ff");
 }else if(pattern===2){
  // Pattern 3: a broad ritual circle that damages and slows the enemy group.
  const radius=210+rank*30;damageArea(center.x,center.y,radius,power*1.18,"#9d7dff","summon");
  for(const v of enemies){if(!v.dead&&Math.hypot(v.x-center.x,v.y-center.y)<radius+v.r)v.slow=Math.max(v.slow||0,.85+rank*.18)}
  addVfx(center.x,center.y,"abilitySigil","#c8a7ff",3.8,.9);floatText(center.x,center.y-radius*.55,"虚空召喚陣","#e2d3ff");
 }else if(pattern===3){
  // Pattern 4: concentrated execution beam against the toughest nearby target.
  if(target){addVfx(target.x,target.y,"thunderCrest","#d6faff",3.0,.75);addBeam(e.x,e.y,target.x,target.y,"#ffffff",15,.58);hurtEnemy(target,power*5.6,"summon");damageArea(target.x,target.y,86+rank*9,power*.9,"#a9dfff","summon");floatText(target.x,target.y-36,"終極断罪","#ffffff")}
 }else{
  // Pattern 5: enormous end-of-world area attack.
  const radius=350+rank*55;damageArea(center.x,center.y,radius,power*3.4,"#8964f0","summon");
  for(let i=0;i<12;i++){const a=i*Math.PI/6,x=center.x+Math.cos(a)*radius*.78,y=center.y+Math.sin(a)*radius*.78;addVfx(x,y,"nova",i%2?"#bd8aff":"#8ceeff",1.55,.46);}
  addVfx(center.x,center.y,"starBurst","#f4ecff",4.2,1.0);addVfx(center.x,center.y,"nova","#87eaff",3.8,.95);shake=Math.max(shake,10+rank*1.3);floatText(center.x,center.y-radius*.62,"終焉の領域","#f0deff");
 }
 e.kingPattern=(pattern+1)%5;
 e.attack=pattern===4?4.0:1.75;
}
function performSummonAttack(e,target,def){
 const rank=e.rank||1,power=player.damage*def.power*(1+rank*.19)*(rank>=5?1.55:1),dx=target.x-e.x,dy=target.y-e.y,d=Math.hypot(dx,dy)||1;
 if(e.summonId==="summonWisp"){
  addBeam(e.x,e.y,target.x,target.y,"#7feaff",3.5,.24);hurtEnemy(target,power,"summon");addVfx(target.x,target.y,"crystalBurst","#a8f5ff",1.0,.3);e.attack=1.35;
 }else if(e.summonId==="summonHound"){
  // Pounce and leave a short-lived allied wound mark.
  e.x=clamp(target.x-dx/d*26,18,WORLD_W-18);e.y=clamp(target.y-dy/d*26,18,WORLD_H-18);
  hurtEnemy(target,power*1.35,"summon");target.summonBleedUntil=Math.max(target.summonBleedUntil||0,elapsed+(rank>=5?4.2:2.8));target.summonBleedDamage=Math.max(target.summonBleedDamage||0,power*(rank>=5?.25:.17));target.summonBleedTick=Math.min(target.summonBleedTick||.12,.12);
  addVfx(target.x,target.y,"bloodBurst","#e54c70",1.15,.33);addBeam(e.x,e.y,target.x,target.y,"#d94f78",4,.23);e.attack=1.65;
 }else if(e.summonId==="summonGolem"){
  const radius=58+rank*9;damageArea(target.x,target.y,radius,power,"#b9a58b","summon");
  for(const enemy of enemies){if(!enemy.dead&&Math.hypot(enemy.x-target.x,enemy.y-target.y)<radius+enemy.r)enemy.slow=Math.max(enemy.slow||0,.45+rank*.08)}
  addVfx(target.x,target.y,"shockwave","#dcecff",1.2,.4);e.attack=2.35;
 }else if(e.summonId==="summonCrow"){
  const radius=120+rank*12+(rank>=5?42:0);
  for(const enemy of enemies){if(enemy.dead)continue;const dd=Math.hypot(enemy.x-target.x,enemy.y-target.y);if(dd<radius){enemy.weakUntil=Math.max(enemy.weakUntil||0,elapsed+(rank>=5?4.2:3.1));enemy.weakBonus=Math.max(enemy.weakBonus||0,rank>=5?.38:.18+rank*.025);if(enemy!==target)hurtEnemy(enemy,power*.28,"summon")}}
  hurtEnemy(target,power,"summon");addVfx(target.x,target.y,"windShear","#aaa6ff",1.5,.4);addVfx(target.x-18,target.y-28,"starBurst","#eff5ff",.9,.3);e.attack=2.55;
 }else if(e.summonId==="summonKnight"){
  const hits=summonLineStrike(e,target,190+rank*22,17+rank*2,power*1.32,"#d6f4ff");
  addVfx(target.x,target.y,"slash","#d9f4ff",1.35,.4);e.attack=2.05;
 }else if(e.summonId==="summonMimic"){
  e.x=clamp(target.x-dx/d*22,18,WORLD_W-18);e.y=clamp(target.y-dy/d*22,18,WORLD_H-18);
  damageArea(target.x,target.y,72+rank*9,power*1.16,"#dfa96d","summon");
  if((e.treasureTimer||0)<=0&&gems.length<SIM_LIMITS.gems){gems.push({x:player.x+rand(-28,28),y:player.y+rand(-28,28),value:rank>=5?6+rank*2:4+rank,r:4,type:"blood",phase:rand(0,6)});e.treasureTimer=rank>=5?5.8:8.5;floatText(player.x,player.y-30,"血晶を発見","#ffc78f")}
  addVfx(target.x,target.y,"bloodBurst","#ffc78f",1.5,.4);e.attack=2.7;
 }
 if(rank>=5)e.attack=Math.max(.72,e.attack*.82);
}
function assignSummonTargets(units=summonEntities){
 const living=enemies.filter(e=>!e.dead),normal=living.filter(e=>!e.boss),bosses=living.filter(e=>e.boss),claimed=new Set(),result=new Map();
 const distance=(unit,target)=>Math.hypot(target.x-unit.x,target.y-unit.y);
 for(const unit of units){
  let target=null,current=unit.targetEnemyRef;
  if(current&&!current.dead&&living.includes(current)){
   if(current.boss||!claimed.has(current))target=current;
  }
  if(!target){
   const free=normal.filter(e=>!claimed.has(e));
   if(free.length)target=free.sort((a,b)=>distance(unit,a)-distance(unit,b))[0];
  }
  if(!target&&bosses.length)target=bosses.slice().sort((a,b)=>distance(unit,a)-distance(unit,b))[0];
  if(!target&&normal.length)target=normal.slice().sort((a,b)=>distance(unit,a)-distance(unit,b))[0];
  unit.targetEnemyRef=target||null;
  if(target&&!target.boss)claimed.add(target);
  result.set(unit,target||null);
 }
 return result;
}
function tickSummons(dt){
 if(!player)return;
 for(const [id] of Object.entries(SUMMON_ABILITY_DEFS)){const rank=upgrades[id]||0;if(rank>0)ensureSummonEntity(id,rank)}
 if(upgrades.fusionSummonKing>0)ensureSummonEntity("fusionSummonKing",upgrades.fusionSummonKing);
 const aliveIds=new Set(Object.entries(SUMMON_ABILITY_DEFS).filter(([id])=>(upgrades[id]||0)>0).map(([id])=>id));
 if(upgrades.fusionSummonKing>0)aliveIds.add("fusionSummonKing");
 summonEntities=summonEntities.filter(e=>e.temporary?e.tempLife>0:aliveIds.has(e.summonId));
 const targetAssignments=assignSummonTargets(summonEntities);
 for(let summonIndex=0;summonIndex<summonEntities.length;summonIndex++){
  const e=summonEntities[summonIndex];
  const def=SUMMON_ABILITY_DEFS[e.summonId]||{speed:140,range:100,power:1,role:"召喚",skillName:"召喚技",skillDesc:""};
  const rank=e.rank||1,target=targetAssignments.get(e)||null,isKing=e.summonId==="fusionSummonKing";
  if(e.temporary)e.tempLife-=dt;
  if(!isKing&&e.summonId==="summonWisp"){
   e.supportTimer-=dt;
   if(e.supportTimer<=0){const heal=Math.max(.35,player.maxHp*(rank>=5?.026:.006+rank*.0022));const before=player.hp;player.hp=Math.min(player.maxHp,player.hp+heal);player.blood=Math.min(player.maxBlood,player.blood+(rank>=5?1.7:.35+rank*.16));if(player.hp>before){addVfx(player.x,player.y,"ring","#7ceaff",rank>=5?1.6:1.15,.34);floatText(player.x,player.y-28,rank>=5?"蒼灯・極大回復":"蒼灯回復","#b9f6ff")}e.supportTimer=5.2;}
  }else if(!isKing&&e.summonId==="summonGolem"){
   e.supportTimer-=dt;
   if(e.supportTimer<=0){const add=rank>=5?2:1;if((upgrades.shield||0)<5){upgrades.shield=Math.min(5,(upgrades.shield||0)+add);addVfx(player.x,player.y,"shieldFlash","#bdeaff",rank>=5?2.1:1.6,.54);floatText(player.x,player.y-34,rank>=5?"城塞・絶対防壁":"守護の壁","#d7efff")}e.supportTimer=rank>=5?9.0:13.5;}
  }
  if(e.summonId==="summonMimic")e.treasureTimer-=dt;
  let tx=player.x+Math.cos(e.wander||0)*48,ty=player.y+Math.sin(e.wander||0)*48;
  if(target){
   const angle=Number.isFinite(e.formationAngle)?e.formationAngle:(e.formationAngle=Math.random()*Math.PI*2);
   const ring=(target.r||18)+(isKing?44:24+(summonIndex%3)*7);
   tx=target.x+Math.cos(angle)*ring;ty=target.y+Math.sin(angle)*ring;
  }
  const dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy)||1;
  const attackRange=isKing?180:def.range||48;
  const speed=(isKing?205:Math.max(118,def.speed*1.35))*(1+rank*.035)*(rank>=5?1.08:1);
  const wanted=target?Math.max(10,(target.r||18)*.32):30;
  if(d>wanted){e.vx+=(dx/d*speed-e.vx)*Math.min(1,dt*6.2);e.vy+=(dy/d*speed-e.vy)*Math.min(1,dt*6.2)}
  else{e.vx*=Math.max(0,1-dt*6.5);e.vy*=Math.max(0,1-dt*6.5)}
  e.x=clamp(e.x+e.vx*dt,18,WORLD_W-18);e.y=clamp(e.y+e.vy*dt,18,WORLD_H-18);e.attack-=dt;
  const targetDistance=target?Math.hypot(target.x-e.x,target.y-e.y):Infinity;
  if(isKing){if(e.attack<=0)triggerKingPattern(e,target,rank);continue}
  if(target&&targetDistance<attackRange+(target.r||18)+18&&e.attack<=0)performSummonAttack(e,target,def);
 }
}
function drawSummonSprite(e){
 const p=SUMMON_PIXEL_PALETTES[e.summonId]||SUMMON_PIXEL_PALETTES.summonWisp;
 const x=Math.round(e.x),y=Math.round(e.y+Math.sin(elapsed*7+e.x*.01)*1.5),isKing=e.summonId==="fusionSummonKing";
 const idx=SUMMON_SPRITE_CELLS[e.summonId]??0,cellX=(idx%4)*128,cellY=Math.floor(idx/4)*128;
 const evolved=e.rank>=5&&!isKing&&summonEvolvedSpriteAtlas.complete&&summonEvolvedSpriteAtlas.naturalWidth>0;
 ctx.save();ctx.translate(x,y);
 ctx.fillStyle="#02050b99";ctx.fillRect(isKing?-42:-13,15,isKing?84:26,isKing?12:5);
 ctx.globalAlpha=e.temporary ? .88 : 1;
 if(evolved||summonSpriteAtlas.complete&&summonSpriteAtlas.naturalWidth){
  const size=isKing?148:evolved?(e.summonId==="summonGolem"?96:e.summonId==="summonHound"||e.summonId==="summonCrow"?94:90):e.summonId==="summonGolem"?68:e.summonId==="summonHound"||e.summonId==="summonCrow"?72:64;
  if(evolved){ctx.globalAlpha*=.34;ctx.strokeStyle="#88dfff";ctx.lineWidth=2.2;ctx.beginPath();ctx.ellipse(0,-size*.13,size*.55,size*.48,Math.sin(elapsed*1.3)*.08,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=e.temporary?.88:1;}
  ctx.imageSmoothingEnabled=false;
  const atlas=evolved?summonEvolvedSpriteAtlas:summonSpriteAtlas;
  ctx.drawImage(atlas,cellX,cellY,128,128,-size/2,-size*.66,size,size);
 }else{
  ctx.fillStyle=p.shade;ctx.fillRect(-7,-7,14,15);ctx.fillStyle=p.body;
  if(p.shape==="wisp"){ctx.fillRect(-5,-8,10,13);ctx.fillRect(-8,-3,3,7);ctx.fillRect(5,-3,3,7);ctx.fillRect(-3,5,6,4)}
  else if(p.shape==="hound"){ctx.fillRect(-9,-3,14,8);ctx.fillRect(3,-8,7,8);ctx.fillRect(-7,5,3,5);ctx.fillRect(2,5,3,5);ctx.fillRect(7,-5,4,3);ctx.fillRect(-8,-7,3,4)}
  else if(p.shape==="golem"){ctx.fillRect(-8,-9,16,17);ctx.fillRect(-12,-4,4,9);ctx.fillRect(8,-4,4,9);ctx.fillRect(-6,8,4,5);ctx.fillRect(2,8,4,5)}
  else if(p.shape==="crow"){ctx.fillRect(-8,-3,16,7);ctx.fillRect(-4,-8,8,7);ctx.fillRect(-12,-1,5,4);ctx.fillRect(7,-1,5,4);ctx.fillRect(5,-7,5,3)}
  else if(p.shape==="knight"){ctx.fillRect(-7,-8,14,17);ctx.fillRect(-6,-13,12,6);ctx.fillRect(5,-4,4,14);ctx.fillRect(-5,8,4,5);ctx.fillRect(2,8,4,5)}
  else if(p.shape==="mimic"){ctx.fillRect(-10,-5,20,13);ctx.fillRect(-8,-9,16,4);ctx.fillRect(-7,1,14,3)}
  else{ctx.fillRect(-11,-9,22,19);ctx.fillRect(-7,-14,14,6);ctx.fillRect(-15,-4,4,10);ctx.fillRect(11,-4,4,10);ctx.fillRect(-7,10,5,5);ctx.fillRect(2,10,5,5)}
  ctx.fillStyle=p.light;ctx.fillRect(2,-4,3,3);ctx.fillRect(-5,-4,3,3);ctx.fillRect(-2,3,4,2);
  if(isKing){ctx.fillRect(-8,-17,3,6);ctx.fillRect(-2,-20,4,9);ctx.fillRect(5,-17,3,6)}
 }
 if(e.temporary){ctx.globalAlpha=.75;ctx.strokeStyle="#8eeaff";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,4,17+Math.sin(elapsed*6)*2,0,Math.PI*2);ctx.stroke()}
 if(isKing){ctx.globalAlpha=.5;ctx.strokeStyle="#b58cff";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,18,76+Math.sin(elapsed*2.4)*5,30,elapsed*.18,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=.28;ctx.strokeStyle="#91eaff";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,18,96,43,-elapsed*.14,0,Math.PI*2);ctx.stroke()}
 ctx.restore();
}
function drawSummonFollowers(){
 if(!player)return;
 for(const e of summonEntities)drawSummonSprite(e);
 if(upgrades.ancientTree>0){const x=Math.round(player.x-56),y=Math.round(player.y+42);ctx.save();ctx.fillStyle="#172317";ctx.fillRect(x-5,y-4,10,24);ctx.fillStyle="#5d9a59";ctx.fillRect(x-17,y-22,34,21);ctx.fillRect(x-11,y-31,22,12);ctx.fillStyle="#c8e78b";ctx.fillRect(x-3,y-21,6,5);ctx.restore()}
 if(upgrades.crystalLattice>0){const count=3+Math.min(3,Math.floor(upgrades.crystalLattice)),spin=elapsed*1.7;ctx.save();ctx.fillStyle="#a8efff";for(let i=0;i<count;i++){const a=spin+i*Math.PI*2/count,x=player.x+Math.cos(a)*30,y=player.y+Math.sin(a)*30;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,0);ctx.lineTo(0,6);ctx.lineTo(-4,0);ctx.closePath();ctx.fill();ctx.restore()}ctx.restore()}
}
function procAttackTimers(dt){
 for(const k of Object.keys(specialTimers))specialTimers[k]-=dt;
 if(upgrades.meteor&&specialTimers.meteor<=0){const t=nearest();if(t){const x=t.x,y=t.y;activateAbilityVfx("meteor",x,y,0,1.25);addBeam(x-22,y-120,x,y,"#ffc27a",5,.32);addVfx(x,y,"nova","#ffb36c",1.9,.55);damageArea(x,y,54+upgrades.meteor*7,player.damage*(1.2+upgrades.meteor*.3),"#ffb36c")}specialTimers.meteor=Math.max(2.2,5.5-upgrades.meteor*.16)}
 if(upgrades.stormFan&&specialTimers.stormFan<=0){const t=nearest();if(t){activateAbilityVfx("stormFan",t.x,t.y,0,1.05);const a=Math.atan2(t.y-player.y,t.x-player.x);for(let i=-2;i<=2;i++)launchBullet(player.x,player.y,a+i*.18,player.damage*.75,"#8ceaff",4,{speed:400,life:1.0})}specialTimers.stormFan=Math.max(2.8,6.8-upgrades.stormFan*.2)}
 if(upgrades.seekerSwarm&&specialTimers.seekerSwarm<=0){const t=nearest();if(t){activateAbilityVfx("seekerSwarm",t.x,t.y,0,1.05);const a=Math.atan2(t.y-player.y,t.x-player.x);for(let i=-1;i<=1;i++)launchBullet(player.x,player.y,a+i*.24,player.damage*.62,"#a8e9ff",3.5,{speed:270,life:1.5,homing:8})}specialTimers.seekerSwarm=Math.max(3.4,7.6-upgrades.seekerSwarm*.22)}
 if(upgrades.arcCannon&&specialTimers.arcCannon<=0){activateAbilityVfx("arcCannon",player.x,player.y,0,1.12);const targets=enemies.filter(e=>!e.dead).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y)).slice(0,Math.min(3,2+Math.floor(upgrades.arcCannon)));let from={x:player.x,y:player.y};for(const e of targets){addBeam(from.x,from.y,e.x,e.y,"#9cecff",4,.22);hurtEnemy(e,player.damage*(.72+upgrades.arcCannon*.28),"arc");from=e}specialTimers.arcCannon=Math.max(1.8,4.8-upgrades.arcCannon*.14)}
 if(upgrades.pulseMissile&&specialTimers.pulseMissile<=0){const t=nearest();if(t){activateAbilityVfx("pulseMissile",player.x,player.y,0,1.12);const a=Math.atan2(t.y-player.y,t.x-player.x);launchBullet(player.x,player.y,a,player.damage*(1.0+upgrades.pulseMissile*.35),"#e5aaff",6,{speed:230,life:2,homing:12,ricochet:1})}specialTimers.pulseMissile=Math.max(2.3,5.8-upgrades.pulseMissile*.18)}
 if(upgrades.seismicWave&&specialTimers.seismicWave<=0){activateAbilityVfx("seismicWave",player.x,player.y,0,1.15);damageArea(player.x,player.y,125+upgrades.seismicWave*10,player.damage*(.7+upgrades.seismicWave*.15),"#d7bf8a");specialTimers.seismicWave=Math.max(2.0,4.7-upgrades.seismicWave*.16)}
}
function getUnlockedEnemyTypes(){
 let available;
 if(mode==="stage")available=Object.values(ENEMY_TYPES).filter(def=>def.unlockStage?def.unlockStage<=stageCampaign.stage:level>=(def.unlockLevel||1));
 else if(mode==="endless"){
  // Stage-exclusive monsters are introduced gradually in Endless instead of appearing at Lv.1.
  const endlessUnlockLevel=def=>def.unlockStage?9+(def.unlockStage-1)*4:(def.unlockLevel||1);
  available=Object.values(ENEMY_TYPES).filter(def=>level>=endlessUnlockLevel(def));
 }else if(mode==="story"){
  // Story Route 01 introduces stage-exclusive enemy families in five-level bands.
  const storyUnlockLevel=def=>def.unlockStage?1+(def.unlockStage-1)*5:(def.unlockLevel||1);
  available=Object.values(ENEMY_TYPES).filter(def=>level>=storyUnlockLevel(def));
 }else available=Object.values(ENEMY_TYPES).filter(def=>level>=(def.unlockLevel||1));
 // Stage 1 is a close-combat tutorial arena: ranged enemy archetypes are completely excluded.
 if(mode==="stage"&&stageCampaign.stage===1)available=available.filter(def=>def.behavior!=="ranged");
 return available;
}
function getEnemyScaling(){
 if(mode==="story"){
  // Story-route enemies begin noticeably weaker, then grow with the player's level.
  // By Lv.20 they are still lighter than standard enemies; by Lv.40 they approach
  // the normal baseline so the second road does not become trivial.
  const lvProgress=Math.max(0,Math.min(39,level-1));
  return {
   tier:lvProgress/10,levelTier:lvProgress/10,timeTier:0,
   hp:.45+lvProgress*.0135,
   damage:.50+lvProgress*.0088,
   speed:.82+lvProgress*.0035,
   xp:1+lvProgress*.045
  };
 }
 if(mode==="endless"){
  // Endless remains challenging, but its stat curve is deliberately gradual over long sessions.
  const lv=Math.max(0,level-1),tier=lv/8;
  const hp=1+lv*.028+Math.pow(lv,1.13)*.00115;
  return {tier,levelTier:tier,timeTier:0,hp,lateLevelHp:1,damage:1+lv*.013,speed:1+Math.min(.32,lv*.0045),xp:1+lv*.035};
 }
 const complete=level>=25;
 // Keep pressure continuous instead of stepping every five levels / three minutes.
 const levelTier=complete?Math.max(0,(level-25)/5):0;
 const timeTier=complete?Math.max(0,(elapsed-180)/180):0;
 const tier=levelTier+timeTier;
 const baseHp=1+tier*.16+tier*tier*.006;
 const beyond40=Math.max(0,level-40);
 // After level 40, enemy durability keeps accelerating with every level.
 const lateLevelHp=1+beyond40*.035+Math.pow(beyond40,1.20)*.006;
 return {tier,levelTier,timeTier,hp:baseHp*lateLevelHp,lateLevelHp,damage:1,speed:1+Math.min(.65,tier*.025),xp:1+tier*.38+tier*tier*.014};
}
function enemyAttackDamage(baseDamage,difficultyMultiplier=1){
 // Endless enemy damage follows player level; other modes retain their existing time pressure.
 const timePressure=(mode==="endless"||mode==="story")?0:elapsed/45;
 // A single enemy hit can never exceed 50 HP.
 return Math.min(50,Math.max(1,baseDamage*difficultyMultiplier+timePressure));
}
function pickWeightedEnemy(pool){
 if(!pool.length)return ENEMY_TYPES.shade;
 const total=pool.reduce((sum,def)=>sum+def.weight,0);
 let roll=Math.random()*total;
 for(const def of pool){roll-=def.weight;if(roll<=0)return def}
 return pool[pool.length-1];
}
function spawnEnemy(forceElite=false,forceType=null){
 if(mode==="story"&&storyRun&&["maruti","nitro"].includes(storyRun.phase))return null;
 if(enemies.length>=SIM_LIMITS.enemies)return null;
 const margin=92,side=Math.floor(rand(0,4));let x,y;
 if(side===0){x=cameraX-margin;y=cameraY+rand(0,H)}
 else if(side===1){x=cameraX+W+margin;y=cameraY+rand(0,H)}
 else if(side===2){x=cameraX+rand(0,W);y=cameraY-margin}
 else{x=cameraX+rand(0,W);y=cameraY+H+margin}
 x=clamp(x,24,WORLD_W-24);y=clamp(y,24,WORLD_H-24);
 const pool=getUnlockedEnemyTypes();
 let candidates=pool;
 if(forceElite){
  const topThreat=Math.max(...pool.map(def=>def.threat));
  const elitePool=pool.filter(def=>def.elite||def.threat>=Math.max(3,topThreat-1));
  if(elitePool.length)candidates=elitePool;
 }
 const forcedDef=forceType?pool.find(def=>def.id===forceType)||null:null;
 const def=forcedDef||pickWeightedEnemy(candidates),scaling=getEnemyScaling();
 const difficulty=(mode==="endless"||mode==="story")?1:mode==="stage"?1+elapsed/420:1+elapsed/900;
 const difficultyConfig=getDifficultyConfig();
 const timePressure=(mode==="endless"||mode==="story")?1:1+Math.min(.5,elapsed/1200*.36);
 const stageBaseFactor=mode==="stage"?.46:1;
 const stagePower=mode==="stage"?Math.pow(5,Math.max(0,stageCampaign.stage-1))*stageBaseFactor:1;
 const stageTempo=mode==="stage"?(stageCampaign.stage===1?.86:1+(stageCampaign.stage-1)*.035):1;
 const endlessSpeedPressure=(mode==="endless"||mode==="story")?1:1+Math.min(.28,elapsed/2200*.35);
 const endlessDamageScale=(mode==="endless"||mode==="story")?scaling.damage:1;
 const hp=def.hp*difficulty*difficultyConfig.enemyHp*timePressure*scaling.hp*stagePower*(1-Math.min(.28,upgrades.enemyWeaken||0));
 const speed=def.speed*difficultyConfig.enemySpeed*endlessSpeedPressure*((mode==="endless"||mode==="story")?1:1+Math.min(.28,elapsed/2200*.35))*scaling.speed*stageTempo;
 const baseEnemyDamage=def.damage*(mode==="stage"?Math.pow(1.16,stageCampaign.stage-1):endlessDamageScale)*difficultyConfig.enemyDamage;
 const damage=mode==="stage"&&stageCampaign.stage===1?enemyAttackDamage(def.damage*difficultyConfig.enemyDamage,1)*.68:enemyAttackDamage(baseEnemyDamage,1);
 const xpPressure=(mode==="endless"||mode==="story")?1:1+elapsed/900*.10;
 const xpValue=Math.max(1,Math.round(def.xp*xpPressure*scaling.xp*difficultyConfig.xp*(mode==="stage"?1+(stageCampaign.stage-1)*.28:1)));
 const enemy={x,y,r:def.radius,hp,maxHp:hp,speed,damage,hit:0,type:def.id,behavior:def.behavior,threat:def.threat,
  color:def.color,light:def.light,dark:def.dark,visual:def.visual,scale:def.scale,xpValue,armor:def.armor||0,
  slow:0,burn:0,poison:0,dead:false,phase:Math.random()*6.28,anim:Math.random()*6,
  dashCooldown:rand(2.4,4.6),dashTime:0,dashCharge:0,dashX:0,dashY:0,flankDir:Math.random()<.5?-1:1,flankSwapCooldown:rand(2.2,4.8),aimWindup:0,aimTargetX:x,aimTargetY:y,shotCooldown:rand(1.0,2.2),healCooldown:rand(1.4,2.8),thornTimer:0,zapTimer:0};
 enemies.push(enemy);return enemy;
}
function getBossScaling(){
 if(mode==="endless"){
  const lv=Math.max(0,level-1);
  return {hp:1+lv*.030+Math.pow(lv,1.10)*.0010,damage:1+lv*.012,xp:1+lv*.030};
 }
 const levelFactor=1+Math.max(0,level-1)*.055;
 const timeFactor=1+Math.max(0,elapsed-600)/600*.16;
 return {hp:levelFactor*timeFactor,damage:1,xp:1+Math.max(0,level-1)*.035+Math.max(0,elapsed-600)/600*.08};
}
function spawnBoss(){
 if(!BOSS_TYPES.length||enemies.some(e=>e.boss&&!e.dead))return null;
 if(enemies.length>=SIM_LIMITS.enemies){const replaceIndex=enemies.findIndex(e=>!e.boss);if(replaceIndex>=0)enemies.splice(replaceIndex,1);else return null}
 let def;
 if(mode==="stage"&&stageCampaign.stage===10){
  const rivalId=selected==="suzune"?"soka":"suzune",r=CHARACTERS[rivalId];
  const rivalActions=rivalId==="suzune"?[
   {id:"thorn_ring",cooldown:5.4,initial:1.7,count:18},{id:"root_mark",cooldown:7.2,initial:3.8},{id:"regrowth",cooldown:12.0,initial:6.5},{id:"petal_lance",cooldown:7.8,initial:4.6},{id:"flower_cage",cooldown:11.0,initial:8.0,count:5,radius:57,delay:1.0,damageScale:.92}
  ]:[
   {id:"lightning_mark",cooldown:4.8,initial:1.5},{id:"chain_bolts",cooldown:4.5,initial:3.2},{id:"overcharge_dash",cooldown:7.4,initial:5.2},{id:"cross_strike",cooldown:8.4,initial:6.0},{id:"storm_pillars",cooldown:10.5,initial:7.5,count:6,radius:59,delay:.8,damageScale:.95}
  ];
  const rivalBase=BOSS_TYPES.find(b=>b.id==="mirror_rival");
  def={...rivalBase,id:`rival_${rivalId}`,name:r.name+"／最終対抗者",title:"FINAL RIVAL · MIRROR MATCH",color:r.color,light:r.accent,dark:rivalId==="suzune"?"#3b2638":"#142b43",hp:r.hp*18,speed:r.speed*.78,damage:r.damage*1.35,xp:820,radius:34,scale:3.0,art:rivalId==="suzune"?"rival_suzune":"rival_soka",actions:rivalActions};
 }else if(mode==="stage")def=BOSS_TYPES[Math.max(0,Math.min(8,stageCampaign.stage-1))];
 else def=BOSS_TYPES[bossSpawnCount%BOSS_TYPES.length];
 const side=(mode==="stage"?stageCampaign.stage-1:bossSpawnCount)%4,margin=125;let x,y;
 if(side===0){x=cameraX-margin;y=cameraY+H*.5}else if(side===1){x=cameraX+W+margin;y=cameraY+H*.5}else if(side===2){x=cameraX+W*.5;y=cameraY-margin}else{x=cameraX+W*.5;y=cameraY+H+margin}
 x=clamp(x,40,WORLD_W-40);y=clamp(y,40,WORLD_H-40);
 const sc=getBossScaling(),difficultyConfig=getDifficultyConfig();
 const stageBaseFactor=mode==="stage"?.55:1;
 const stagePower=mode==="stage"?Math.pow(5,Math.max(0,stageCampaign.stage-1))*stageBaseFactor:1;
 const firstEndlessBoss=mode==="endless"&&bossSpawnCount===0;
 const firstBossPower=firstEndlessBoss ? .68 : 1;
 const hp=def.hp*sc.hp*difficultyConfig.bossHp*stagePower*firstBossPower;
 const bossSpeed=def.speed*difficultyConfig.enemySpeed*(mode==="stage"?(stageCampaign.stage===1?.86:1+(stageCampaign.stage-1)*.025):1)*(firstEndlessBoss ? .90 : 1);
 const baseBossDamage=mode==="stage"&&stageCampaign.stage===1?enemyAttackDamage(def.damage*difficultyConfig.bossDamage,1)*.72:enemyAttackDamage(def.damage*(mode==="stage"?Math.pow(1.16,stageCampaign.stage-1):mode==="endless"?sc.damage:1)*difficultyConfig.bossDamage,1);
 const bossDamage=baseBossDamage*(firstEndlessBoss ? .72 : 1);
 const bossActions=def.actions.map((a,i)=>{
  if(!firstEndlessBoss)return {...a,timer:a.initial??(i*2+2)};
  return {...a,cooldown:(a.cooldown||6)*1.22,initial:(a.initial??(i*2+2))*1.28,
   count:a.count?Math.max(3,Math.round(a.count*.78)):a.count,
   damageScale:a.damageScale===undefined?undefined:a.damageScale*.78,
   speed:a.speed===undefined?undefined:a.speed*.90,
   radius:a.radius===undefined?undefined:a.radius*.90,
   timer:(a.initial??(i*2+2))*1.28};
 }).map(a=>({...a,cooldown:(a.cooldown||6)*difficultyConfig.bossCooldown,initial:(a.initial??2)*difficultyConfig.bossCooldown,timer:(a.timer??a.initial??2)*difficultyConfig.bossCooldown}));
 const boss={x,y,r:def.radius,hp,maxHp:hp,speed:bossSpeed,damage:bossDamage,hit:0,type:def.id,behavior:"boss",threat:10,
  color:def.color,light:def.light,dark:def.dark,visual:"boss",scale:def.scale,xpValue:Math.round(def.xp*sc.xp*difficultyConfig.xp*(mode==="stage"?1+(stageCampaign.stage-1)*.35:1)),armor:firstEndlessBoss ? .06 : .12,slow:0,burn:0,poison:0,dead:false,phase:Math.random()*6.28,anim:0,
  boss:true,firstEndlessBoss,bossId:def.id,name:def.name,title:def.title,bossArt:def.art,bossDashTime:0,bossDashX:0,bossDashY:0,actionsTotal:5,
  bossActions};
 enemies.push(boss);bossSpawnCount++;stageBossSpawned=true;sfx("wave");flash=.34;shake=14;toast(`WARNING：${def.name} 接近！`);return boss;
}
const BOSS_BULLET_SHAPES={
 fan:"crescent",blood_rain:"drop",dash:"star",summon:"orb",radial:"flare",thorn_ring:"spiral",root_mark:"ring",regrowth:"orb",vine_lance:"sword",seed_burst:"drop",
 lightning_mark:"rune",chain_bolts:"bolt",overcharge_dash:"bolt",cross_strike:"sword",thunderstorm:"flare",stomp:"star",colossus_charge:"shard",rubble_burst:"shard",seismic_line:"beam",armor_burst:"ring",
 gravity_pull:"spiral",phase_shift:"crescent",void_volley:"orb",singularity:"ring",rift_burst:"flare",shard_fan:"diamond",mirror_split:"star",prism_lance:"beam",crystal_mine:"rune",mirror_burst:"diamond",
 tidal_wave:"crescent",abyss_mine:"ring",tentacle_slam:"drop",ink_burst:"orb",undertow:"spiral",gear_volley:"ring",pendulum_sweep:"sword",gear_swarm:"diamond",clock_mine:"rune",piston_charge:"shard",choir_blast:"flare",wailing_mark:"ring",chorus_echo:"orb",halo_sweep:"crescent",requiem_rain:"drop",
 maruti_compressed:"diamond",maruti_ghost:"star",maruti_line_drive:"sword",maruti_burst:"flare",maruti_clone:"orb",maruti_adversity:"ring",
 nitro_spring_field:"rune",nitro_stun_rush:"shard",nitro_support_laser:"beam",nitro_smoke_step:"orb",nitro_aerosol_fan:"drop",nitro_hoverjet:"crescent",nitro_malfunction:"spark"
};
function bossShot(e,angle,speed=210,damageScale=.7,color=e.light||"#ff7b9f",r=7,homing=0){
 if(enemyShots.length>=SIM_LIMITS.enemyShots)return;
 if((e.miscastUntil||0)>elapsed&&Math.random()<.42){burst(e.x,e.y,color,6);return}
 if((e.gachaBlindUntil||0)>elapsed)angle+=rand(-(e.gachaBlindSpread||.4),(e.gachaBlindSpread||.4));
 enemyShots.push({x:e.x,y:e.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r,damage:Math.min(e.storyBoss?200:50,e.damage*damageScale),life:4,color,dead:false,homing,boss:true,storyBoss:!!e.storyBoss,shape:e.currentBulletShape||"diamond",phase:rand(0,Math.PI*2)});
}
function bossFan(e,count=11,spread=1.15,speed=205,damageScale=.72,homing=0){
 const base=Math.atan2(player.y-e.y,player.x-e.x);
 for(let i=0;i<count;i++){const t=count===1?0:(i/(count-1)-.5);bossShot(e,base+t*spread,speed,damageScale,e.light,7,homing)}
 burst(e.x,e.y,e.light,18);
}
function bossRadial(e,count=12,speed=175,damageScale=.58){
 for(let i=0;i<count;i++)bossShot(e,Math.PI*2*i/count+elapsed*.18,speed,damageScale,e.color,6);
 burst(e.x,e.y,e.light,22);
}
function spawnBossHazard(x,y,r,delay,damage,color,storyBoss=false){
 if(bossHazards.length>=18)bossHazards.shift();
 bossHazards.push({x,y,r,delay,life:delay+.18,damage:Math.min(storyBoss?200:50,Math.max(1,damage)),color,triggered:false,storyBoss:!!storyBoss});
}
function summonBossMinions(e,count=3){
 if(mode==="story")return;
 for(let i=0;i<count&&enemies.length<SIM_LIMITS.enemies;i++){
  const minion=spawnEnemy(false,i%2?"runner":"shade");if(!minion)continue;
  const a=Math.PI*2*i/count+e.phase;minion.x=clamp(e.x+Math.cos(a)*(e.r+24),18,WORLD_W-18);minion.y=clamp(e.y+Math.sin(a)*(e.r+24),18,WORLD_H-18);
 }
 burst(e.x,e.y,e.light,20);
}
function bossTargetHazards(e,action,defaultCount=4){
 const count=Math.max(1,Math.min(10,action.count||defaultCount)),r=action.radius||58,delay=action.delay||1.0,scale=action.damageScale||.82;
 for(let i=0;i<count;i++){
  const a=Math.PI*2*i/count+elapsed*.07,dist=48+(i%2)*58;
  const x=clamp(player.x+Math.cos(a)*dist,35,WORLD_W-35),y=clamp(player.y+Math.sin(a)*dist,35,WORLD_H-35);
  spawnBossHazard(x,y,r,delay+(i%3)*.08,e.damage*scale,e.light,!!e.storyBoss);
 }
 burst(e.x,e.y,e.light,18);
}
function bossLineHazards(e,dx,dy,count=4,radius=62,delay=1.0,scale=.9,color=e.light){
 const d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
 for(let i=1;i<=count;i++){const t=i/(count+1),x=e.x+ux*d*t,y=e.y+uy*d*t;spawnBossHazard(x,y,radius,delay+i*.07,e.damage*scale,color,!!e.storyBoss)}
 addBeam(e.x,e.y,player.x,player.y,color,5,.5);
}
function updateBossAction(e,action,dx,dy,d,ux,uy){
 e.currentBulletShape=BOSS_BULLET_SHAPES[action.id]||"diamond";
 const count=action.count||12,spread=action.spread||1.2,speed=action.speed||190,scale=action.damageScale||.58;
 switch(action.id){
  case "fan":case "shard_fan":case "tidal_wave":case "gear_volley":case "choir_blast":
   bossFan(e,count,spread,speed,scale,action.id==="shard_fan"?1.6:0);break;
  case "dash":case "overcharge_dash":case "colossus_charge":case "piston_charge":
   e.bossDashTime=action.id==="colossus_charge"||action.id==="piston_charge"?1.0:.72;e.bossDashX=ux;e.bossDashY=uy;burst(e.x,e.y,e.light,28);addVfx(e.x,e.y,"ring",e.light,2.1,.45);break;
  case "summon":case "mirror_split":case "chorus_echo":summonBossMinions(e,action.count||3);break;
  case "thorn_ring":bossRadial(e,action.count||16,155,.42);for(let i=0;i<4;i++){const a=i*Math.PI/2;spawnBossHazard(e.x+Math.cos(a)*118,e.y+Math.sin(a)*118,58,.9,e.damage*1.0,e.light)}break;
  case "root_mark":case "lightning_mark":case "vine_lance":case "prism_lance":case "petal_lance":case "wailing_mark":
   spawnBossHazard(player.x,player.y,action.id==="lightning_mark"?78:92,1.05,e.damage*(action.id==="lightning_mark"?1.15:1.0),e.light);addBeam(e.x,e.y,player.x,player.y,e.light,action.id==="prism_lance"?8:5,.5);burst(player.x,player.y,e.light,16);break;
  case "regrowth":e.hp=Math.min(e.maxHp,e.hp+e.maxHp*.12);floatText(e.x,e.y-e.r-20,"REGEN +12%",e.light);burst(e.x,e.y,e.light,28);break;
  case "chain_bolts":bossFan(e,9,.86,300,.66,3.2);break;
  case "stomp":spawnBossHazard(e.x,e.y,170,1.0,e.damage*1.05,"#e6bf8c");bossRadial(e,12,145,.42);break;
  case "rubble_burst":case "radial":case "ink_burst":case "mirror_burst":case "gear_swarm":bossRadial(e,action.count||18,action.speed||180,scale);break;
  case "gravity_pull":case "undertow":case "singularity":
   e.gravityTime=2.6;spawnBossHazard(player.x,player.y,action.id==="singularity"?120:90,1.0,e.damage*1.05,e.light);floatText(e.x,e.y-e.r-16,action.id==="undertow"?"UNDERTOW":"GRAVITY FIELD",e.light);burst(e.x,e.y,e.light,28);break;
  case "phase_shift":case "rift_burst":
   e.x=clamp(player.x-ux*220+rand(-65,65),40,WORLD_W-40);e.y=clamp(player.y-uy*220+rand(-65,65),40,WORLD_H-40);bossRadial(e,14,205,.48);addVfx(e.x,e.y,"nova",e.light,2.4,.6);break;
  case "void_volley":bossFan(e,11,1.15,195,.58,5.5);break;
  case "blood_rain":case "seed_burst":case "thunderstorm":case "crystal_mine":case "abyss_mine":case "clock_mine":case "storm_pillars":case "flower_cage":case "requiem_rain":
   bossTargetHazards(e,action,5);if(action.id==="flower_cage"||action.id==="storm_pillars")bossRadial(e,8,125,.28);break;
  case "cross_strike":
   bossLineHazards(e,dx,dy,3,58,.95,1.0,e.light);spawnBossHazard(player.x,player.y,72,1.15,e.damage*1.05,e.light);break;
  case "seismic_line":bossLineHazards(e,dx,dy,5,74,1.05,1.0,"#e3c79a");break;
  case "armor_burst":e.armor=Math.min(.55,(e.armor||.12)+.16);bossRadial(e,16,155,.42);floatText(e.x,e.y-e.r-18,"IRON VEIL",e.light);break;
    case "pendulum_sweep":bossFan(e,19,2.05,170,.52);bossFan(e,13,1.4,190,.42);break;
    case "tentacle_slam":spawnBossHazard(player.x,player.y,135,1.0,e.damage*1.12,e.light);for(let i=0;i<3;i++)spawnBossHazard(player.x+rand(-150,150),player.y+rand(-150,150),48,1.1+i*.08,e.damage*.62,e.light);break;
  case "halo_sweep":bossFan(e,21,2.2,185,.48);break;
  case "maruti_compressed":
   addVfx(e.x,e.y,"nova",e.light,2.65,.58);addVfx(e.x,e.y,"abilitySigil",e.light,2.05,.52);addVfx(e.x,e.y,"ring","#fff1c8",3.15,.66);addVfx(e.x,e.y,"shockwave","#fff8df",2.1,.5);addBeam(e.x,e.y,player.x,player.y,"#fff0c4",7,.34);burst(e.x,e.y,"#ffe0a4",38);flash=Math.max(flash,.07);shake=Math.max(shake,6);bossFan(e,action.count||7,action.spread||.48,action.speed||285,action.damageScale||.54);break;
  case "maruti_ghost":
   {const oldX=e.x,oldY=e.y;e.x=clamp(player.x-ux*190+rand(-55,55),42,WORLD_W-42);e.y=clamp(player.y-uy*190+rand(-55,55),42,WORLD_H-42);e.storyGhostUntil=elapsed+1.25;addVfx(oldX,oldY,"phaseStep",e.light,2.15,.48);addVfx(oldX+26,oldY-12,"mirror",e.light,1.5,.4);addVfx(oldX-24,oldY+15,"slash","#fff0cc",1.55,.34);addVfx(e.x,e.y,"nova",e.light,2.35,.54);addVfx(e.x-18,e.y+12,"phaseStep","#fff0cc",1.35,.32);addVfx(e.x,e.y,"shockwave","#fff0cc",1.5,.38);burst(oldX,oldY,e.light,34);burst(e.x,e.y,e.light,34);shake=Math.max(shake,7);flash=Math.max(flash,.055)}break;
  case "maruti_line_drive":
   bossLineHazards(e,dx,dy,4,66,.88,.82,e.light);e.bossDashTime=.52;e.bossDashX=ux;e.bossDashY=uy;addBeam(e.x-ux*36,e.y-uy*36,e.x+ux*225,e.y+uy*225,"#fff0c4",10,.48);addBeam(e.x-uy*12,e.y+ux*12,e.x+ux*205-uy*12,e.y+uy*205+ux*12,e.light,4,.38);addVfx(e.x,e.y,"slash",e.light,3.15,.68,Math.atan2(dy,dx));addVfx(e.x+ux*90,e.y+uy*90,"shockwave","#fff4d7",1.8,.38);burst(e.x+ux*90,e.y+uy*90,"#fff0c4",22);floatText(e.x,e.y-38,"LINE DRIVE",e.light);shake=Math.max(shake,8);flash=Math.max(flash,.07);break;
  case "maruti_burst":
   bossFan(e,action.count||5,action.spread||.82,action.speed||230,action.damageScale||.46);addVfx(e.x,e.y,"ring",e.light,2.5,.48);addVfx(e.x,e.y,"nova","#ffe3b0",2.0,.42);addVfx(e.x,e.y,"shockwave","#fff2d7",1.8,.4);addBeam(e.x-110,e.y,e.x+110,e.y,e.light,4,.3);addBeam(e.x,e.y-110,e.x,e.y+110,"#fff1d3",4,.3);burst(e.x,e.y,e.light,32);shake=Math.max(shake,5);break;
  case "maruti_clone":
   e.storyCloneUntil=elapsed+4.2;addVfx(e.x,e.y,"mirror",e.light,2.65,.7);addVfx(e.x-52,e.y+22,"phaseStep","#fff0c9",1.75,.45);addVfx(e.x+52,e.y-22,"phaseStep",e.light,1.75,.45);addVfx(e.x-30,e.y-42,"mirror","#fff6dc",1.25,.34);addVfx(e.x+30,e.y+42,"mirror",e.light,1.25,.34);addVfx(e.x,e.y,"ring","#fff2d8",2.2,.48);burst(e.x,e.y,e.light,42);floatText(e.x,e.y-38,"分身",e.light);shake=Math.max(shake,4);break;
  case "maruti_adversity":
   e.storyAdversityUntil=elapsed+5;addVfx(e.x,e.y,"nova","#fff0c2",3.25,.72);addVfx(e.x,e.y,"shockwave",e.light,3.0,.66);addVfx(e.x,e.y,"ring","#fff4d9",4.0,.82);addVfx(e.x,e.y,"abilitySigil","#fff6df",2.4,.62);addVfx(e.x,e.y,"ring",e.light,2.55,.58);burst(e.x,e.y,"#fff0c2",48);floatText(e.x,e.y-40,"逆境", "#ffe0a2");shake=Math.max(shake,9);flash=Math.max(flash,.09);break;
  case "nitro_spring_field":
   bossTargetHazards(e,action,4);addVfx(e.x,e.y,"abilitySigil",e.light,2.05,.48);addVfx(player.x,player.y,"ring","#e3f6ff",2.35,.58);addVfx(player.x,player.y,"shockwave",e.light,1.7,.42);for(let i=0;i<4;i++){const px=player.x+Math.cos(i*Math.PI/2)*54,py=player.y+Math.sin(i*Math.PI/2)*54;addVfx(px,py,"spark",e.light,1.35,.38);addVfx(px,py,"ring","#e3f6ff",.75,.24);addBeam(e.x,e.y,px,py,"#dff7ff",2.5,.3)}burst(e.x,e.y,e.light,24);floatText(e.x,e.y-36,"SPRING FIELD",e.light);shake=Math.max(shake,5);break;
  case "nitro_stun_rush":
   bossLineHazards(e,dx,dy,3,72,.95,.78,"#b9eaff");e.bossDashTime=.46;e.bossDashX=ux;e.bossDashY=uy;addVfx(e.x,e.y,"spark","#dff7ff",2.55,.46);addVfx(e.x,e.y,"shockwave","#dff7ff",2.0,.4);addBeam(e.x,e.y,e.x+ux*205,e.y+uy*205,"#dff7ff",8,.42);addBeam(e.x-uy*12,e.y+ux*12,e.x+ux*175-uy*12,e.y+uy*175+ux*12,e.light,3.5,.34);burst(e.x,e.y,"#b9eaff",30);shake=Math.max(shake,7);flash=Math.max(flash,.055);break;
  case "nitro_support_laser":
   {const offsets=[-.22,0,.22];for(const off of offsets){const a=Math.atan2(dy,dx)+off;const tx=clamp(player.x+Math.cos(a)*rand(10,55),35,WORLD_W-35),ty=clamp(player.y+Math.sin(a)*rand(10,55),35,WORLD_H-35);spawnBossHazard(tx,ty,42,.92,e.damage*.66,"#b6dfff",!!e.storyBoss);addBeam(e.x,e.y,tx,ty,"#b6dfff",7,.62);addVfx(tx,ty,"ring","#e9f8ff",1.5,.35);addVfx(tx,ty,"spark",e.light,1.1,.28)}for(let i=-1;i<=1;i++)addBeam(e.x,e.y,e.x+ux*210-i*dy*18,e.y+uy*210+i*dx*18,"#e9f8ff",2,.32);burst(e.x,e.y,e.light,24);floatText(e.x,e.y-36,"SUPPORT SIGNAL",e.light);shake=Math.max(shake,5)}break;
  case "nitro_smoke_step":
   {const ox=e.x,oy=e.y;e.x=clamp(player.x-ux*225+rand(-70,70),42,WORLD_W-42);e.y=clamp(player.y-uy*225+rand(-70,70),42,WORLD_H-42);addVfx(ox,oy,"smoke", "#aeb8c5",2.8,.78);addVfx(ox,oy,"ring","#d7e2ec",2.1,.52);addVfx(ox+rand(-20,20),oy+rand(-20,20),"smoke","#c4ced8",1.8,.48);addVfx(e.x,e.y,"ring",e.light,2.25,.5);addVfx(e.x,e.y,"phaseStep","#e5f7ff",1.65,.42);burst(ox,oy,"#9aa6b3",30);burst(e.x,e.y,e.light,18);shake=Math.max(shake,4)}break;
  case "nitro_aerosol_fan":
   bossFan(e,action.count||9,action.spread||1.5,action.speed||148,action.damageScale||.34);addVfx(e.x,e.y,"smoke","#b6d2b4",3.0,.58);addVfx(e.x,e.y,"ring","#d8eddb",2.35,.44);addVfx(e.x,e.y,"nova","#d8eddb",1.5,.3);for(let i=0;i<22;i++)burst(e.x+rand(-42,42),e.y+rand(-42,42),"#b6d2b4",2);shake=Math.max(shake,4);break;
  case "nitro_hoverjet":
   e.bossDashTime=.82;e.bossDashX=ux;e.bossDashY=uy;addVfx(e.x,e.y,"phaseStep","#b8e2ff",2.85,.62);addVfx(e.x,e.y,"nova","#e7f8ff",1.8,.34);addBeam(e.x-ux*18,e.y-uy*18,e.x-ux*145,e.y-uy*145,"#d9f5ff",9,.48);addBeam(e.x-ux*10-uy*15,e.y-uy*10+ux*15,e.x-ux*118-uy*15,e.y-uy*118+ux*15,"#9edcff",3.5,.4);addBeam(e.x-ux*10+uy*15,e.y-uy*10-ux*15,e.x-ux*118+uy*15,e.y-uy*118-ux*15,"#9edcff",3.5,.4);burst(e.x-ux*58,e.y-uy*58,"#d9f5ff",30);bossFan(e,5,.56,188,.34);shake=Math.max(shake,6);break;
  case "nitro_malfunction":
   e.abilityStunUntil=elapsed+.62;addVfx(e.x,e.y,"spark","#ffe7a7",3.0,.72);addVfx(e.x,e.y,"nova","#fff1c2",1.8,.42);addVfx(e.x,e.y,"ring",e.light,1.7,.4);for(let i=0;i<3;i++)addBeam(e.x+rand(-20,20),e.y+rand(-20,20),e.x+rand(-100,100),e.y+rand(-100,100),i%2?"#b9e8ff":"#ffe7a7",2,.28);burst(e.x,e.y,"#cbd7e3",36);floatText(e.x,e.y-36,"...あれ？", "#ffe7a7");shake=Math.max(shake,5);break;
  case "nitro_repair":
   if(!e.storyRepairUsed&&e.hp/e.maxHp<.62){e.storyRepairUsed=true;e.hp=Math.min(e.maxHp,e.hp+e.maxHp*.085);addVfx(e.x,e.y,"healPulse","#9eeaff",3.0,.88);addVfx(e.x,e.y,"abilitySigil","#b9e8ff",2.15,.58);addVfx(e.x,e.y,"ring","#e2f8ff",3.2,.68);addVfx(e.x,e.y,"shieldFlash","#9db9d1",2.1,.54);burst(e.x,e.y,"#c6eeff",38);floatText(e.x,e.y-42,"FIELD REPAIR +8.5%","#bfeaff");shake=Math.max(shake,4);}else{addVfx(e.x,e.y,"shieldFlash","#9db9d1",1.8,.42);addVfx(e.x,e.y,"ring",e.light,1.55,.35);floatText(e.x,e.y-36,"SYSTEM CHECK","#bfeaff");}break;
   }
}
function dtSafePull(d){return clamp((420-d)/420,0,1)}
function storyBossActionWarning(e,action){
 if(!e.storyBoss||!player)return;
 const maruti=e.storyBoss==="maruti",color=e.light||(maruti?"#ffad58":"#b9e8ff");
 const names={maruti_compressed:"弾丸圧縮",maruti_ghost:"幽霊師団",maruti_line_drive:"LINE DRIVE",maruti_burst:"弾幕展開",maruti_clone:"分身",maruti_adversity:"逆境",nitro_spring_field:"SPRING FIELD",nitro_stun_rush:"STUN RUSH",nitro_support_laser:"SUPPORT LASER",nitro_smoke_step:"SMOKE STEP",nitro_aerosol_fan:"AEROSOL FAN",nitro_hoverjet:"HOVERJET",nitro_malfunction:"MALFUNCTION",nitro_repair:"FIELD REPAIR"};
 addVfx(e.x,e.y,"abilitySigil",color,1.72,.42);addVfx(e.x,e.y,"ring",maruti?"#fff0c8":"#e1f6ff",2.05,.46);addVfx(player.x,player.y,"ring",color,1.72,.42);
 if(action.id.includes("line")||action.id.includes("rush")||action.id.includes("laser")){addBeam(e.x,e.y,player.x,player.y,color,4.2,.48);addBeam(e.x-10,e.y+8,player.x-10,player.y+8,color,1.8,.32)}
 floatText(e.x,e.y-e.r-25,names[action.id]||"WARNING",color);burst(e.x,e.y,maruti?"#f8d39a":"#c9efff",14);shake=Math.max(shake,2.8);
}
function tickBoss(e,dt,dx,dy,d,ux,uy){
 e.bossDashTime=Math.max(0,e.bossDashTime-dt);e.gravityTime=Math.max(0,(e.gravityTime||0)-dt);
 for(const action of e.bossActions){action.timer-=dt;if(e.storyBoss&&action.timer>0&&action.timer<=.62&&!action.warned){action.warned=true;storyBossActionWarning(e,action)}if(action.timer<=0){updateBossAction(e,action,dx,dy,d,ux,uy);action.timer=action.cooldown;action.warned=false}}
}
function bossDefeated(e){
 if(e.rewardTriggered)return;e.rewardTriggered=true;bossKillCount++;
 if(mode==="stage"){const bossXp=Math.max(1,Math.round(e.xpValue||180));xp+=bossXp;floatText(e.x,e.y-e.r-24,`BOSS EXP +${bossXp.toLocaleString()}`,"#ffe49b");completeStage(e);return}
 const bossDef=BOSS_TYPES.find(b=>b.id===e.bossId);bossHazards=[];releaseAllInputs();state="bossReward";bossRewardLock=true;
 const bossXp=Math.max(1,Math.round(e.xpValue||180));xp+=bossXp;floatText(e.x,e.y-e.r-24,`BOSS EXP +${bossXp.toLocaleString()}`,"#ffe49b");
 show(ui.bossReward,true);show($("bossHud"),false);
 $("bossRewardSub").textContent=`${e.name} を討伐。経験値 +${bossXp.toLocaleString()}。5種類のボス専用能力から1つ選択できる。`;
 const wrap=$("bossRewardChoices");wrap.replaceChildren();
 for(const reward of BOSS_REWARDS){
  const btn=document.createElement("button");btn.type="button";btn.className="boss-reward-card";
  const owned=bossRewardOwned[reward.id]||0;btn.innerHTML=`<span class="boss-reward-icon">${reward.icon}</span><span><b>${reward.name}${owned?`（所持 ${owned}）`:""}</b><small>${reward.desc}</small></span>`;
  btn.addEventListener("click",()=>resolveBossReward(reward),{once:true});wrap.append(btn);
 }
 sfx("combo");
}
function resolveBossReward(reward){
 if(state!=="bossReward"||!bossRewardLock)return;bossRewardLock=false;
 const count=bossRewardOwned[reward.id]||0;bossRewardOwned[reward.id]=count+1;
 if(reward.kind==="damage")player.damage*=1.18;
 else if(reward.kind==="rate")player.rate=Math.max(.075,player.rate*.88);
 else if(reward.kind==="hp"){player.maxHp+=45;player.hp=Math.min(player.maxHp,player.hp+45)}
 else if(reward.kind==="multishot")upgrades.multishot=Math.min(5,(upgrades.multishot||0)+1);
 else if(reward.kind==="magnet")upgrades.magnet=(upgrades.magnet||0)+110;
 show(ui.bossReward,false);toast(`BOSS REWARD：${reward.name}`);addVfx(player.x,player.y,"nova","#ffe49b",2.9,.88);flash=.22;shake=7;
 state="playing";updateHud();draw();startGameLoop();
}
function fireEnemyShot(e){
 if(enemyShots.length>=SIM_LIMITS.enemyShots||!player)return;
 if((e.miscastUntil||0)>elapsed&&Math.random()<.42){burst(e.x,e.y,e.light||"#b9a4ff",6);addVfx(e.x,e.y,"rune",e.light||"#b9a4ff",.9,.2);return}
 let aimX=(!e.boss&&(player.afterimageUntil||0)>elapsed)?player.afterimageX:player.x,aimY=(!e.boss&&(player.afterimageUntil||0)>elapsed)?player.afterimageY:player.y;
 const speed=178+Math.min(48,elapsed*.035);
 if(e.behavior==="ranged"&&(player.afterimageUntil||0)<=elapsed){const travel=clamp(Math.hypot(aimX-e.x,aimY-e.y)/speed,0,.38);aimX+=(player.lastMoveX||0)*player.speed*travel*1.08;aimY+=(player.lastMoveY||0)*player.speed*travel*1.08}
 let a=Math.atan2(aimY-e.y,aimX-e.x);if((e.gachaBlindUntil||0)>elapsed)a+=rand(-(e.gachaBlindSpread||.4),(e.gachaBlindSpread||.4));
 enemyShots.push({x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r:6,damage:Math.min(50,e.damage*.72),life:3,color:e.light||e.color,dead:false,homing:e.behavior==="ranged"&&e.threat>=6?.20:0,shape:e.behavior==="ranged"?"orb":e.behavior==="medic"?"ring":"drop",phase:rand(0,Math.PI*2)});
 burst(e.x,e.y,e.light||e.color,5);
 // BWFX: boss-only decorative danmaku telegraph. These visual particles do not add hitboxes or damage.
 if(e.boss&&window.BWBullets){
  window.__bwfxBossPatternCursor=(window.__bwfxBossPatternCursor||0)+1;
  if(window.__bwfxBossPatternCursor%3===0){
   const sx=Math.max(0,Math.min(1,(e.x-cameraX)/W)),sy=Math.max(0,Math.min(1,(e.y-cameraY)/H));
   const tx=Math.max(0,Math.min(1,(player.x-cameraX)/W)),ty=Math.max(0,Math.min(1,(player.y-cameraY)/H));
   const patterns=["spiral","ring","fan","wave","cross"];
   const pattern=patterns[Math.floor(window.__bwfxBossPatternCursor/3)%patterns.length];
   try{
    window.BWBullets.pattern(pattern,{
     x:sx,y:sy,targetX:tx,targetY:ty,count:pattern==="ring"?18:pattern==="cross"?20:16,
     arms:3,speed:pattern==="spiral"?105:125,spread:.72,angle:Math.atan2(ty-sy,tx-sx),
     color:e.light||e.color||"#ff5577",radius:5,life:3.2,shape:"diamond",glow:11
    });
    window.BWFX?.telegraph?.({x:sx,y:sy,color:e.light||e.color||"#ff5577",radius:52,duration:.32});
   }catch(fxError){console.warn("BWFX boss pattern skipped:",fxError)}
  }
 }

}
function nearest(){
 let best=null,d=Infinity;
 for(const e of enemies){if(e.dead)continue;const q=Math.hypot(e.x-player.x,e.y-player.y);if(q<d&&q<player.range){best=e;d=q}}
 return best;
}
function burst(x,y,color,count){
 const allowed=Math.max(0,Math.min(count,SIM_LIMITS.particles-particles.length));
 for(let i=0;i<allowed;i++){const a=rand(0,Math.PI*2),s=rand(28,170),life=rand(.22,.68);particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life,max:life,color,size:rand(2,4)})}
}
function floatText(x,y,text,color="#fff2b0"){if(floats.length>80)floats.shift();floats.push({x,y,text,color,life:.72,max:.72})}
function takePlayerDamage(amount,color="#ff7188"){
 if(!player||amount<=0)return 0;
 let remaining=amount;
 if((player.wardUntil||0)>elapsed&&(player.wardHp||0)>0){
  const absorbed=Math.min(player.wardHp,remaining);player.wardHp-=absorbed;remaining-=absorbed;
  if(absorbed>0){addVfx(player.x,player.y,"shieldFlash",color,1.35,.3);if(player.wardHp<=.01){player.wardHp=0;player.wardUntil=0;floatText(player.x,player.y-player.r-15,"WARD BROKEN",color)}}
 }else if((player.wardHp||0)>0){player.wardHp=0;player.wardUntil=0}
 if(remaining>0)player.hp-=remaining;
 if((player.counterPulseUntil||0)>elapsed){const pulsePower=player.counterPulsePower||player.damage*.6;player.counterPulseUntil=0;player.counterPulsePower=0;damageArea(player.x,player.y,145,pulsePower,color,"counterpulse");addVfx(player.x,player.y,"shockwave",color,3.0,.62);burst(player.x,player.y,color,22);floatText(player.x,player.y-player.r-20,"COUNTERPULSE!",color)}
 return remaining;
}
function hurtEnemy(e,damage,source="bullet"){
 if(!e||e.dead||damage<=0)return;
 let armor=clamp(e.armor||0,0,.72);if((e.armorShredUntil||0)>elapsed)armor=Math.max(0,armor-(e.armorShredValue||0));let d=damage*(1-armor);
 if((e.ruptureUntil||0)>elapsed){e.ruptureStacks=(e.ruptureStacks||0)+1;if(e.ruptureStacks>=3){e.ruptureStacks=0;d+=Math.max(1,(e.rupturePower||player.damage*.25)*(1-armor));addVfx(e.x,e.y,"crystalBurst","#e7b8ff",1.1,.28);floatText(e.x,e.y-e.r-12,"RUPTURE!","#e7b8ff")}}
 if((e.shatterUntil||0)>elapsed&&(e.shatterCharges||0)>0){d+=Math.max(1,e.shatterBonus||player.damage*.2);e.shatterCharges--;addVfx(e.x,e.y,"crystalBurst","#c7f3ff",.92,.22);if(!e.shatterCharges)e.shatterUntil=0}
 if(e.markUntil>elapsed)d*=1+(e.markBonus||0);
 if(e.weakUntil>elapsed)d*=1+(e.weakBonus||0);
 if(source==="bullet"&&Math.random()<(upgrades.critChance||0)){d*=1+(upgrades.critDamage||0);floatText(e.x,e.y-12,"CRITICAL","#fff09d")}
 e.hp-=d;e.hit=.12;
 if(!e.vfxCooldown||e.vfxCooldown<=0){
  const c=e.light||e.color||"#ffffff";
  // Ordinary hits use a compact contact spark; large ability VFX are reserved for the ability's own activation.
  if(source==="skill"){
   addVfx(e.x,e.y,"ring",c,.86,.19,rand(0,Math.PI*2));
   addVfx(e.x,e.y,"abilitySigil",c,.58,.17,rand(0,Math.PI*2));
   burst(e.x,e.y,c,3);
  }else{
   addVfx(e.x,e.y,"ring",c,source==="bullet"?.34:.48,.10,rand(0,Math.PI*2));
   burst(e.x,e.y,c,source==="bullet"?1:2);
  }
  e.vfxCooldown=source==="bullet"?.19:source==="skill"?.25:.22
 }
 if(upgrades.bloodOnHit)player.blood=Math.min(player.maxBlood,player.blood+upgrades.bloodOnHit*.18);
 sfx("hit");
 if(e.storyBoss){
  if(e.storyBoss==="maruti"&&!e.storyEvadeUsed&&e.hp<=e.maxHp*.52){
   e.storyEvadeUsed=true;e.hp=Math.max(e.hp,e.maxHp*.61);e.x=clamp(player.x-rand(150,220),40,WORLD_W-40);e.y=clamp(player.y+rand(-120,120),40,WORLD_H-40);e.storyGhostUntil=elapsed+1.05;addVfx(e.x,e.y,"phaseStep",e.light,2.1,.48);burst(e.x,e.y,e.light,24);floatText(e.x,e.y-48,"緊急回避",e.light);return;
  }
  const threshold=e.storyBoss==="maruti"?.045:.04;
  if(e.hp<=e.maxHp*threshold){e.hp=0;e.dead=true;burst(e.x,e.y,e.light,44);addVfx(e.x,e.y,"nova",e.light,3.0,.8);flash=.24;shake=12;storyBossYield(e);return;}
 }
 if(e.hp<=0){
  e.dead=true;killCount++;
  if(mode==="story"&&storyRun&&!e.boss&&(storyRun.phase==="outbreak"||storyRun.phase==="ark_path"))storyRun.killed++;
  if((e.deathburstUntil||0)>elapsed&&source!=="deathburst"){const p=e.deathburstPower||player.damage*.5;damageArea(e.x,e.y,88,p,"#f3a6ff","deathburst");addVfx(e.x,e.y,"nova","#f3a6ff",2.2,.5);burst(e.x,e.y,"#f3a6ff",24)}
  const baseCoins=e.boss?500:1,luckPower=upgrades.elem_luck||0;
  const luckyBonus=luckPower>0&&Math.random()<Math.min(.24,luckPower*.12)?(e.boss?Math.max(5,Math.floor(luckPower*18)):1):0;
  const lootBonus=(player.lootLuckUntil||0)>elapsed&&Math.random()<(player.lootLuckChance||0)?(player.lootLuckCoins||1):0;
  const coinReward=baseCoins+luckyBonus+lootBonus;grantCoins(coinReward);
  floatText(e.x,e.y-24,`+${coinReward} COIN`,luckyBonus||lootBonus?"#c7ff9d":"#ffe28c");sfx("kill");
  unlockEnemyCodex(e.bossId||e.type);activateOwnedAbilityVfx("kill",e.x,e.y,0,1.05);
  if(e.boss){burst(e.x,e.y,e.light||"#ffdca4",82);addVfx(e.x,e.y,"nova",e.light||"#ffdca4",4.2,1.15);addVfx(e.x,e.y,"spark","#ffffff",3.2,.85);bossDefeated(e);if(state!=="playing")return}
  if(upgrades.healOnKill&&elapsed-(upgrades.lastKillHealAt||-10)>=.8){const heal=Math.min(.7,.15+upgrades.healOnKill*.16);player.hp=Math.min(player.maxHp,player.hp+heal);upgrades.lastKillHealAt=elapsed;}
  if(upgrades.wildfire&&e.burn>0){
   activateAbilityVfx("wildfire",e.x,e.y,0,.92);
   for(const other of enemies){if(other!==e&&!other.dead&&Math.hypot(other.x-e.x,other.y-e.y)<78+upgrades.wildfire*12)applySpecialBurn(other,1.8, .045+upgrades.wildfire*.012)}
  }
  if(upgrades.pollenBurst){
   activateAbilityVfx("pollenBurst",e.x,e.y,0,.82);
   for(const other of enemies){if(other!==e&&!other.dead&&Math.hypot(other.x-e.x,other.y-e.y)<58+upgrades.pollenBurst*9){other.poison=Math.max(other.poison||0,1.7);other.poisonTick=other.poisonTick||.1;other.flowerPoisonDamage=Math.max(other.flowerPoisonDamage||0,player.damage*(.035+upgrades.pollenBurst*.012))}}
  }
  if(!e.boss){
   unlockEnemyCodex(e.type);
   const value=Math.max(1,Math.round((e.xpValue||1)*(1+(upgrades.dropBonus||0))));
   if(gems.length<SIM_LIMITS.gems)gems.push({x:e.x,y:e.y,value,r:5,type:"xp",phase:rand(0,6)});
   if(gems.length<SIM_LIMITS.gems&&Math.random()<.18)gems.push({x:e.x+rand(-8,8),y:e.y+rand(-8,8),value:3,r:4,type:"blood",phase:rand(0,6)});
  }
  if(upgrades.shardBurst){for(let i=0;i<3;i++){const a=i*Math.PI*2/3+rand(-.12,.12);launchBullet(e.x,e.y,a,player.damage*.32,"#f0d48a",2.8,{speed:230,life:.55,mini:true})}}
  if(upgrades.splashKill&&source==="bullet")damageArea(e.x,e.y,45+upgrades.splashKill*8,player.damage*(.45+upgrades.splashKill*.12),"#ff9d78","splash");
  burst(e.x,e.y,e.color||"#b85b77",Math.min(24,7+Math.floor((e.threat||1)*1.8)));
 }
}
function fire(){
 const target=nearest();if(!target)return;
 const c=CHARACTERS[selected],angle=Math.atan2(target.y-player.y,target.x-player.x);
 player.fireAngle=angle;attackSequence++;
 activateOwnedAbilityVfx("attack",target.x,target.y,angle,.82);
 addVfx(player.x+Math.cos(angle)*17,player.y+Math.sin(angle)*17,"muzzle",c.color,1.55,.24,angle);
 addVfx(target.x,target.y,"slash",c.accent||c.color,1.05,.23,angle);
 if(target===lastAimTarget)targetLockStacks=Math.min(5,targetLockStacks+1);else{lastAimTarget=target;targetLockStacks=0}
 let power=player.damage*(1+(upgrades.surge||0)*.12)*(attackBuffTimer>0?1.45:1);
 if(upgrades.snipe){const distance=Math.hypot(target.x-player.x,target.y-player.y);power*=1+Math.min(.75,distance/player.range*.42*upgrades.snipe)}
 if(upgrades.targetLock)power*=1+Math.min(.65,targetLockStacks*.07*upgrades.targetLock);
 if(upgrades.chargedRound&&attackSequence%Math.max(2,5-Math.floor(upgrades.chargedRound))===0)power*=1.65+upgrades.chargedRound*.22;
 if(upgrades.finisher&&target.hp/target.maxHp<.38)power*=1+Math.min(.9,upgrades.finisher*.3);
 if(upgrades.overcharge&&player.blood/player.maxBlood>.7)power*=1+upgrades.overcharge*.12;
 if(upgrades.lastStand&&player.hp/player.maxHp<.3)power*=1+upgrades.lastStand;
 const count=(c.kind==="leaf"?3+(upgrades.petal||0)*2+(upgrades.wither||0):2+(upgrades.arc||0)+(upgrades.chain||0)+(upgrades.predict||0))+Math.floor(upgrades.multishot||0);
 const spread=(c.kind==="leaf"?.19:.09)/(1+(upgrades.spreadControl||0));
 const speed=(c.kind==="leaf"?285:390)*(1+(upgrades.projectileSpeed||0));
 for(let i=0;i<count;i++)launchBullet(player.x,player.y,angle+(i-(count-1)/2)*spread,power*(c.kind==="leaf"?.72:1),c.color,(c.kind==="leaf"?4.2:3.8)*(1+(upgrades.projectileSize||0)),{speed,life:1.12,pierce:(upgrades.pierce||0)+(c.kind==="leaf"?(upgrades.pollen||0):(upgrades.chain||0)),homing:upgrades.homing||0,ricochet:upgrades.ricochet||0,split:!!upgrades.splitShot,returning:!!upgrades.boomerang});
 if(upgrades.cinderShot&&attackSequence%Math.max(2,5-Math.floor(upgrades.cinderShot))===0){activateAbilityVfx("cinderShot",target.x,target.y,angle,.92);launchBullet(player.x,player.y,angle,power*(.78+upgrades.cinderShot*.16),"#ff8a45",5,{speed:speed*.82,life:1.5,homing:5,fire:true,burnPower:.07+upgrades.cinderShot*.018})}
 if(upgrades.prismCore&&attackSequence%Math.max(2,5-Math.floor(upgrades.prismCore))===0){activateAbilityVfx("prismCore",player.x,player.y,angle,1);for(let i=-2;i<=2;i++)launchBullet(player.x,player.y,angle+i*.16,power*(.38+upgrades.prismCore*.08),["#8eeaff","#c5aaff","#ffe18b","#ff9ec4","#ffffff"][i+2],3.4,{speed:speed*1.1,life:1.05,pierce:1})}
 if(upgrades.overdrive)activateAbilityVfx("overdrive",player.x,player.y,angle,.74);
 if(upgrades.backshot){launchBullet(player.x,player.y,angle+Math.PI,power*.62,c.color,3.2,{speed,life:.8})}
 if(upgrades.crossfire){launchBullet(player.x,player.y,angle+Math.PI/2,power*.52,c.color,3,{speed,life:.8});launchBullet(player.x,player.y,angle-Math.PI/2,power*.52,c.color,3,{speed,life:.8})}
 if(upgrades.echoVolley&&attackSequence%Math.max(2,4-Math.floor(upgrades.echoVolley))===0){for(let i=0;i<count;i++)launchBullet(player.x,player.y,angle+(i-(count-1)/2)*spread,power*.48,c.accent,3,{speed:speed*1.05,life:.9})}
 if(upgrades.novaRound&&attackSequence%Math.max(3,7-Math.floor(upgrades.novaRound))===0){for(let i=0;i<8;i++)launchBullet(player.x,player.y,i*Math.PI/4,power*.42,"#d4b8ff",3.4,{speed:260,life:.8})}
 if(upgrades.beamLance){hurtEnemy(target,power*(.32+upgrades.beamLance*.16),"beam");addBeam(player.x,player.y,target.x,target.y,"#e6faff",2+upgrades.beamLance,.12)}
 if(upgrades.piercingLine&&attackSequence%Math.max(2,5-Math.floor(upgrades.piercingLine))===0){const ux=Math.cos(angle),uy=Math.sin(angle);for(const e of enemies){const vx=e.x-player.x,vy=e.y-player.y,along=vx*ux+vy*uy,side=Math.abs(vx*uy-vy*ux);if(!e.dead&&along>0&&along<player.range&&side<13+upgrades.piercingLine*3)hurtEnemy(e,power*(.42+upgrades.piercingLine*.16),"line")}addBeam(player.x,player.y,player.x+ux*player.range,player.y+uy*player.range,"#bcefff",3,.16)}
 if(upgrades.marking){target.markUntil=elapsed+2.2+upgrades.marking*.3;target.markBonus=.12+upgrades.marking*.07}
 if(upgrades.armorBreak){target.weakUntil=elapsed+1.8+upgrades.armorBreak*.25;target.weakBonus=.12+upgrades.armorBreak*.06}
 if(upgrades.gravityWell&&attackSequence%Math.max(2,6-Math.floor(upgrades.gravityWell))===0&&fields.length<SIM_LIMITS.fields){activateAbilityVfx("gravityWell",target.x,target.y,angle,1.08);fields.push({x:target.x,y:target.y,r:62+upgrades.gravityWell*10,life:2.2+upgrades.gravityWell*.3,damage:player.damage*.18,tick:.28,kind:"gravity"})}
 sfx("shot");
 if(c.kind==="leaf"){
  if(upgrades.deadleaf&&fields.length<SIM_LIMITS.fields){fields.push({x:player.x,y:player.y,r:(70+upgrades.deadleaf*13)*(1+(upgrades.fieldRadius||0)),life:1.25*(1+(upgrades.fieldDuration||0)),damage:player.damage*.24*(1+(upgrades.bloom||0)*.12),tick:.12,kind:"leaf"});activateAbilityVfx("deadleaf",player.x,player.y,angle,.86);if(activeCombos.fusion_suzune_leaf)triggerComboVfx("fusion_suzune_leaf",player.x,player.y)}
  if(upgrades.rose){
   activateAbilityVfx("rose",target.x,target.y,angle,.82);
   // Rose petals now inflict a lingering venom mark instead of restoring HP on attack.
   target.poison=Math.max(target.poison||0,1.1+upgrades.rose*.28);
   target.poisonTick=target.poisonTick||.1;
   target.flowerPoisonDamage=Math.max(target.flowerPoisonDamage||0,player.damage*(.055+upgrades.rose*.025));
   if(activeCombos.fusion_suzune_venom)triggerComboVfx("fusion_suzune_venom",target.x,target.y,target);
   player.blood=Math.min(player.maxBlood,player.blood+.025*(upgrades.herb||0));
  }
 }
}

function useSkill(){
 if(state!=="playing"||skillTimer>0)return;
 const c=CHARACTERS[selected],bloodDiscount=(player.bloodCostDiscountUntil||0)>elapsed?Math.min(.55,player.bloodCostDiscount||0):0,cost=Math.max(8,c.skillCost*(1-Math.min(.55,upgrades.skillCost||0))*(1-bloodDiscount));
 if(player.blood<cost){toast("血液が不足している");return}
 player.blood-=cost;skillTimer=c.skillCd*(1-Math.min(.55,upgrades.skillCooldown||0));
 activateOwnedAbilityVfx("skill",player.x,player.y,player.fireAngle||0,1.25);
 // BWFX: character-specific cinematic skill layer (visual only; gameplay calculations remain unchanged).
 try{
  const fxType=c.kind==="lightning"?"lightning":"nature";
  window.BWSkills?.activate?.(fxType,{
   x:Math.max(0,Math.min(1,(player.x-cameraX)/W)),
   y:Math.max(0,Math.min(1,(player.y-cameraY)/H)),
   color:c.color||"#a9edff",radius:Math.min(W,H)*.30,intensity:1.15,
   title:c.kind==="lightning"?"THUNDER BREAK":"THOUSAND PETALS"
  });
 }catch(fxError){console.warn("BWFX skill overlay skipped:",fxError)}

 sfx(c.kind==="leaf"?"skillLeaf":"skillLightning");
 addVfx(player.x,player.y,"nova",c.color,4.5,1.05);addVfx(player.x,player.y,"spark",c.accent||"#ffffff",3.0,.88);addVfx(player.x,player.y,"starBurst",c.accent||c.color,3.7,.82);
 flash=c.kind==="leaf"?.34:.48;shake=c.kind==="leaf"?11:16;
 if(c.kind==="lightning"){
  // Soka: a split-second thunderclap, branching lightning chains and speed sigils.
  addVfx(player.x,player.y,"thunderCrest",c.color,7.0,1.62);addVfx(player.x,player.y,"beamFlare",c.accent||"#ffffff",6.1,1.20);
  addVfx(player.x,player.y,"ring",c.accent||"#ffffff",4.0,1.02);
  for(let i=0;i<4;i++)addVfx(player.x,player.y,"slash","#f5fdff",2.25,.58,i*Math.PI/4);
  const targets=enemies.filter(e=>!e.dead).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y)).slice(0,10+(upgrades.chain||0));
  targets.forEach((e,i)=>{
   addLightningBolt(player.x,player.y,e.x,e.y,c.color,5.2,.62,3);
   if(i>0&&i<targets.length){const prev=targets[i-1];addLightningBolt(prev.x,prev.y,e.x,e.y,c.accent||"#ffffff",3.0,.48,2)}
   hurtEnemy(e,player.damage*3.1*(1+(upgrades.skillPower||0)),"skill");
   burst(e.x,e.y,c.color,18);addVfx(e.x,e.y,"nova",c.accent||"#ffffff",1.8,.46);
  });
  if(upgrades.flashstep)player.invuln=Math.max(player.invuln,1+upgrades.flashstep*.25);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;addLightningBolt(player.x+Math.cos(a)*12,player.y+Math.sin(a)*12,player.x+Math.cos(a)*235,player.y+Math.sin(a)*235,c.color,3.8,.62,2)}
  toast("電迅・刹那 — THUNDER BREAK");burst(player.x,player.y,c.color,78);burst(player.x,player.y,c.accent||"#ffffff",34);addVfx(player.x,player.y,"ring",c.color,5.0,1.10);
 }else{
  // Suzune: an enormous flower seal blooms beneath the player as dead leaves and petals spiral outward.
  const radius=(145+(upgrades.root||0)*18)*(1+(upgrades.fieldRadius||0));
  if(fields.length<SIM_LIMITS.fields)fields.push({x:player.x,y:player.y,r:radius,life:(6+(upgrades.bloom||0)*.8)*(1+(upgrades.fieldDuration||0)),damage:player.damage*(.48+(upgrades.bloom||0)*.10)*(1+(upgrades.skillPower||0)),tick:.05,kind:"garden"});
  if(upgrades.garden)activateAbilityVfx("garden",player.x,player.y,0,1.15);
  addVfx(player.x,player.y,"flowerSeal",c.color,6.4,1.72);
  addVfx(player.x,player.y,"petalStorm",c.accent||"#ffffff",7.0,1.58);addVfx(player.x,player.y,"starBurst","#fff0bd",4.4,1.04);
  addVfx(player.x,player.y,"nova","#fff0bd",4.1,1.05);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,ix=player.x+Math.cos(a)*18,iy=player.y+Math.sin(a)*18,ox=player.x+Math.cos(a)*radius,oy=player.y+Math.sin(a)*radius;
   addBeam(ix,iy,ox,oy,i%3===0?"#fff2c5":c.color,i%3===0?3.2:2.0,.82);
   addVfx(player.x+Math.cos(a)*radius*.76,player.y+Math.sin(a)*radius*.76,"petalStorm",i%2?c.color:c.accent||"#ffffff",1.35,.82);
  }
  burst(player.x,player.y,c.color,64);burst(player.x,player.y,c.accent||"#ffffff",32);
  toast("落葉の庭 — THOUSAND PETALS");
 }
}
function getLevelChoices(){
 const candidates=weightedAbilityChoices();
 while(candidates.length<3){
  const fallback=eligibleAbilities().filter(a=>!candidates.some(p=>p.id===a.id));
  if(!fallback.length)break;candidates.push(fallback[Math.floor(Math.random()*fallback.length)])
 }
 return candidates;
}
function renderLevelChoices(){
 const wrap=$("upgradeChoices");wrap.replaceChildren();
 const unlockedNow=Object.values(ENEMY_TYPES).filter(def=>def.unlockLevel===level);
 const unlockNote=unlockedNow.length?` ／ 新種解放：${unlockedNow.map(def=>def.name).join("・")}`:"";
 $("levelSub").textContent=`LEVEL ${level} ／ あと${pendingAbilityChoices}回、能力を選択${level%5===0?"（5レベルボーナス）":""}${unlockNote}`;
 let choices=getLevelChoices();
 if(!choices||choices.length===0){
  choices=[
   {id:"__heal",name:"生命回復",desc:"HPを最大値の10%回復",icon:"✚",stat:"__heal"},
   {id:"__blood",name:"血液補給",desc:"血液を最大値の30%回復",icon:"♦",stat:"__blood"},
   {id:"__power",name:"緊急強化",desc:"攻撃力を10%上昇",icon:"✦",stat:"__power"}
  ];
 }
 for(const a of choices){
  const rank=rankOf(a.id),possibleCombo=COMBOS.find(c=>(c.owner==="all"||c.owner===selected)&&c.needs.includes(a.id)&&c.needs.every(id=>rankOf(id)>0||id===a.id));
  const btn=document.createElement("button");btn.type="button";btn.className="upgrade-card";
  btn.innerHTML=`<span class="upgrade-icon">${a.icon}</span><span><b>${a.name}</b><small>${a.desc}${possibleCombo?`<span class="combo-note">コンボ候補：${possibleCombo.name}</span>`:""}</small></span><span class="tier">${a.id.startsWith("__")?"SPECIAL":rank?`RANK ${rank}→${rank+1}`:"NEW"}<br>${a.id.startsWith("__")?"救済":"MAX 5"}</span>`;
  btn.addEventListener("click",()=>{if(btn.disabled)return;btn.disabled=true;resolveLevelChoice(a)},{once:true});wrap.append(btn);
 }
 if(!wrap.children.length){
  const fallback={id:"__power",name:"緊急強化",desc:"攻撃力を10%上昇",icon:"✦"};
  const btn=document.createElement("button");btn.type="button";btn.className="upgrade-card";btn.textContent="緊急強化：攻撃力+10%";btn.addEventListener("click",()=>resolveLevelChoice(fallback),{once:true});wrap.append(btn);
 }
 startLevelAutoTimer();
}
function resumeAfterLevelChoice(){
 clearLevelAutoTimer();pendingAbilityChoices=0;levelChoiceLock=false;state="playing";enemyGraceTimer=Math.max(enemyGraceTimer,1.0);
 // Set state BEFORE hiding the overlay: show() synchronizes the mobile controls from the current state.
 show(ui.level,false);releaseAllInputs();syncGameplayControlsVisibility();
 try{updateHud();draw()}catch(err){diagnosticErrors++;console.error("Level-up resume recovery:",err);toast("画面更新を復旧しました")}
 toast("敵の動きと弾幕が1秒間停止");
 // In Story Mode, the configured milestone is a hard gate. Finish every
 // choice for the milestone level, then enter the boss transition before
 // leftover XP can advance the player beyond Lv.20 / Lv.40.
 if(mode==="story"&&storyRun&&level>=Math.max(1,storyRun.targetLevel||Infinity)){
  tickStoryFlow(0);
  if(state!=="playing")return;
 }
 if(xp>=xpNeed){
  requestAnimationFrame(()=>{if(state==="playing"&&!levelChoiceLock)levelUp()});
 }else startGameLoop();
}
function levelUp(){
 if(state!=="playing"||levelChoiceLock||!player)return;
 // Invalidate the active animation-frame chain before changing state. It must never leave a stale loop/input state behind.
 loopToken++;
 releaseAllInputs();levelChoiceLock=true;
 level++;xp-=xpNeed;xpNeed=xpRequirementForLevel(level+1);
 player.hp=Math.min(player.maxHp,player.hp+Math.max(1,player.maxHp*.015));
 player.blood=Math.min(player.maxBlood,player.blood+Math.max(3,player.maxBlood*.035));
 player.damage*=1.025;
 if(upgrades.levelHeal){player.hp=Math.min(player.maxHp,player.hp+player.maxHp*Math.min(.06,upgrades.levelHeal*.55));activateAbilityVfx("levelrepair",player.x,player.y,0,1.05)}
 pendingAbilityChoices=level%5===0?3:1;
 state="level";sfx("level");flash=.24;shake=7;
 burst(player.x,player.y,CHARACTERS[selected].color,34);addVfx(player.x,player.y,"nova",CHARACTERS[selected].color,2.7,.82);addVfx(player.x,player.y,"ring","#fff0b4",2.2,.72);
 show(ui.level,true);
 try{renderLevelChoices()}
 catch(err){
  diagnosticErrors++;console.error("Level-up UI recovery:",err);
  const wrap=$("upgradeChoices");
  if(wrap){wrap.innerHTML="";const b=document.createElement("button");b.type="button";b.className="upgrade-card";b.textContent="緊急強化：攻撃力+10%";b.onclick=()=>resolveLevelChoice({id:"__power",name:"緊急強化"});wrap.append(b)}
  else {levelChoiceLock=false;pendingAbilityChoices=1;resumeAfterLevelChoice()}
 }
}
function resolveLevelChoice(a){
 if(state!=="level"||!levelChoiceLock||!a)return;
 clearLevelAutoTimer();levelChoiceLock=false;
 try{
  if(a.id==="__heal")player.hp=Math.min(player.maxHp,player.hp+player.maxHp*.07);
  else if(a.id==="__blood")player.blood=Math.min(player.maxBlood,player.blood+player.maxBlood*.30);
  else if(a.id==="__power")player.damage*=1.10;
  else applyAbility(a);
 }catch(err){
  diagnosticErrors++;console.error("Ability application error:",err);
  toast("能力適用を復旧しました。選択は消費され、戦闘は継続します");
 }
 pendingAbilityChoices=Math.max(0,pendingAbilityChoices-1);
 if(pendingAbilityChoices>0){
  levelChoiceLock=true;
  try{renderLevelChoices();updateHud();draw()}
  catch(err){
   diagnosticErrors++;console.error("Level-up choice refresh:",err);
   const wrap=$("upgradeChoices");if(wrap){wrap.innerHTML="";const b=document.createElement("button");b.className="upgrade-card";b.textContent="緊急強化（攻撃力+10%）";b.onclick=()=>resolveLevelChoice({id:"__power",name:"緊急強化"});wrap.append(b)}
  }
  return;
 }
 resumeAfterLevelChoice();
}
// MODULE: STAGE PICKUPS — 通常5種＋超激レア1種のフィールドアイテム
const STAGE_ITEM_TYPES={
 medkit:{name:"救急キット",icon:"+",color:"#ff7894",hint:"HPを最大値の15%回復"},
 level:{name:"経験値結晶",icon:"✦",color:"#ffe27a",hint:"次のレベルアップに必要な経験値を補給"},
 attack:{name:"攻撃コア",icon:"⚔",color:"#ffad66",hint:"18秒間、攻撃力+45%"},
 blood:{name:"血液カプセル",icon:"♦",color:"#c68cff",hint:"血液を最大値の45%回復"},
 magnet:{name:"磁気パルス",icon:"◎",color:"#78e8f5",hint:"周囲の経験値・血液結晶を即時回収"},
 level5:{name:"禁断の成長核",icon:"LV+5",color:"#e6a7ff",hint:"その場でレベルを5上昇。必要な能力選択も獲得"}
};
function spawnStageItem(){
 if(stageItems.length>=SIM_LIMITS.items)return;
 // About 180 ordinary spawn attempts occur in an hour. A 0.38% roll gives roughly a 50% chance in 60 minutes; only one per run.
 const rareRoll=!rareLevelItemSpawned&&Math.random()<.0038;
 const types=Object.keys(STAGE_ITEM_TYPES).filter(t=>t!=="level5"),type=rareRoll?"level5":types[Math.floor(Math.random()*types.length)];
 if(rareRoll)rareLevelItemSpawned=true;
 const x=clamp(player.x+rand(-W*.42,W*.42),36,WORLD_W-36);
 const y=clamp(player.y+rand(-H*.42,H*.42),36,WORLD_H-36);
 stageItems.push({x,y,type,phase:rand(0,6.28),age:0});
}
function collectStageItem(item){
 const spec=STAGE_ITEM_TYPES[item.type];
 if(item.type==="medkit"){
  const amount=player.maxHp*.15;player.hp=Math.min(player.maxHp,player.hp+amount);
  floatText(player.x,player.y-28,`+${Math.round(amount)} HP`,spec.color);
 }else if(item.type==="level"){
  xp+=Math.max(1,xpNeed-xp);
  floatText(player.x,player.y-28,"LEVEL CHARGE",spec.color);
 }else if(item.type==="attack"){
  attackBuffTimer=Math.max(attackBuffTimer,18);
  floatText(player.x,player.y-28,"ATTACK UP!",spec.color);
 }else if(item.type==="blood"){
  const amount=player.maxBlood*.45;player.blood=Math.min(player.maxBlood,player.blood+amount);
  floatText(player.x,player.y-28,`+${Math.round(amount)} BLOOD`,spec.color);
 }else if(item.type==="magnet"){
  for(const g of gems){g.x=player.x;g.y=player.y}
  floatText(player.x,player.y-28,"MAGNET PULSE",spec.color);
  burst(player.x,player.y,spec.color,30);
 }else if(item.type==="level5"){
  let required=0;
  for(let i=1;i<=5;i++)required+=xpRequirementForLevel(level+i);
  xp+=required;
  floatText(player.x,player.y-34,"LEVEL +5",spec.color);
  addVfx(player.x,player.y,"starBurst",spec.color,3.2,.9);
  addVfx(player.x,player.y,"nova","#fff2ff",2.6,.75);
  burst(player.x,player.y,spec.color,36);
 }
 sfx("item");shake=2.0;toast(`${spec.name}：${spec.hint}`);
}
function tickGeneratedFusion(c,rank,power,target,color){
 if(!player)return;
 const x=target?.x??player.x,y=target?.y??player.y;
 const r=84+rank*13;
 if(c.effectType==="nova"){
  damageArea(x,y,r,power*1.18,color,"fusion");addVfx(x,y,"starBurst",c.color||color,2.4,.68);
 }else if(c.effectType==="chain"){
  let cur=target||nearest(),from={x:player.x,y:player.y};const limit=Math.min(8,3+rank);
  for(let i=0;i<limit&&cur&&!cur.dead;i++){addBeam(from.x,from.y,cur.x,cur.y,c.color||color,3+rank*.6,.25);hurtEnemy(cur,power*(.68-i*.035),"fusion");from={x:cur.x,y:cur.y};cur=nearestOther(cur,cur,220+rank*18)}
 }else if(c.effectType==="stasis"){
  damageArea(x,y,r+16,power*.64,color,"fusion");for(const e of enemies)if(!e.dead&&Math.hypot(e.x-x,e.y-y)<r+18)e.slow=Math.max(e.slow||0,1.4+rank*.34);addVfx(x,y,"abilitySpiral",c.color||color,2.8,.8);
 }else if(c.effectType==="volley"){
  const angle=target?Math.atan2(target.y-player.y,target.x-player.x):0;const count=5+rank*2;
  for(let i=0;i<count;i++){const a=angle+(i-(count-1)/2)*.13;launchBullet(player.x,player.y,a,power*.34,color,3.5,{speed:340+rank*22,life:1.35,pierce:1,homing:3+rank})}
  addVfx(player.x,player.y,"nova",c.color||color,2.4,.65);
 }else if(c.effectType==="gravity"){
  if(fields.length<SIM_LIMITS.fields)fields.push({x,y,r:r+35,life:1.8+rank*.25,damage:power*.13,tick:.28,kind:"gravity",color:c.color||color});
  for(const e of enemies)if(!e.dead&&Math.hypot(e.x-x,e.y-y)<r+42){e.x+=(x-e.x)*Math.min(.24,.09+rank*.025);e.y+=(y-e.y)*Math.min(.24,.09+rank*.025);hurtEnemy(e,power*.52,"fusion")}
  addVfx(x,y,"abilitySpiral",c.color||color,3.1,.88);
 }else if(c.effectType==="heal"){
  player.hp=Math.min(player.maxHp,player.hp+player.maxHp*(.012+rank*.004));player.blood=Math.min(player.maxBlood,player.blood+1.5+rank*1.2);
  damageArea(x,y,r*.82,power*.82,color,"fusion");addVfx(player.x,player.y,"healPulse",c.color||"#9eeaff",2.2,.7);
 }else if(c.effectType==="barrier"){
  upgrades.shield=Math.min(5,(upgrades.shield||0)+1);player.hp=Math.min(player.maxHp,player.hp+player.maxHp*.012);
  damageArea(player.x,player.y,r*.9,power*.52,color,"fusion");addVfx(player.x,player.y,"abilityHalo",c.color||"#9eeaff",2.8,.8);
 }else if(c.effectType==="meteor"){
  for(let i=0;i<3+rank;i++){const a=i*Math.PI*2/(3+rank),rr=rand(20,r*.78),mx=x+Math.cos(a)*rr,my=y+Math.sin(a)*rr;damageArea(mx,my,36+rank*4,power*.42,color,"fusion");addVfx(mx,my,"starBurst",c.color||color,1.2,.4)}
 }else if(c.effectType==="beam"){
  const angle=target?Math.atan2(target.y-player.y,target.x-player.x):0;damageAlongLine(angle,420+rank*48,22+rank*4,power*(.88+rank*.08),color,"fusion");addBeam(player.x,player.y,player.x+Math.cos(angle)*(420+rank*48),player.y+Math.sin(angle)*(420+rank*48),c.color||color,5+rank,.36);
 }else if(c.effectType==="bloom"){
  for(let i=0;i<5+rank;i++){const a=i*Math.PI*2/(5+rank),rr=rand(36,r),bx=x+Math.cos(a)*rr,by=y+Math.sin(a)*rr;damageArea(bx,by,34+rank*3,power*.40,color,"fusion");addVfx(bx,by,"flowerSeal",c.color||color,1.3,.42)}
  for(const e of enemies)if(!e.dead&&Math.hypot(e.x-x,e.y-y)<r)e.slow=Math.max(e.slow||0,.65+rank*.12);
 }else if(c.effectType==="orbit"){
  const count=8+rank*2;for(let i=0;i<count;i++){const a=i*Math.PI*2/count;launchBullet(player.x,player.y,a,power*.30,color,3,{speed:205+rank*18,life:1.65,pierce:1,homing:2+rank})}addVfx(player.x,player.y,"abilityHalo",c.color||color,2.5,.7);
 }else if(c.effectType==="drain"){
  if(target){hurtEnemy(target,power*(1.25+rank*.10),"fusion");const heal=Math.min(player.maxHp*.055,power*.00012);player.hp=Math.min(player.maxHp,player.hp+heal);player.blood=Math.min(player.maxBlood,player.blood+2+rank*1.2);addVfx(target.x,target.y,"healPulse",c.color||"#f18ba7",2.1,.6)}
 }else if(c.effectType==="minefield"){
  for(let i=0;i<5+rank;i++){const a=i*Math.PI*2/(5+rank),rr=rand(28,r+42),mx=x+Math.cos(a)*rr,my=y+Math.sin(a)*rr;damageArea(mx,my,34+rank*3,power*.48,color,"fusion");addVfx(mx,my,"crystalBurst",c.color||color,1.25,.42)}
 }else if(c.effectType==="fortress"){
  upgrades.shield=Math.min(5,(upgrades.shield||0)+1);player.invuln=Math.max(player.invuln,.45+rank*.08);player.hp=Math.min(player.maxHp,player.hp+player.maxHp*.008);damageArea(player.x,player.y,112+rank*14,power*.62,color,"fusion");addVfx(player.x,player.y,"abilityHalo",c.color||"#a9e9ff",3.0,.8);
 }else if(c.effectType==="echo"){
  const a=target?Math.atan2(target.y-player.y,target.x-player.x):0;for(let i=0;i<3+rank;i++){const spread=(i-(2+rank)/2)*.045;launchBullet(player.x,player.y,a+spread,power*.52,color,4,{speed:460+rank*25,life:1.5,pierce:2,homing:4+rank})}if(target)addVfx(target.x,target.y,"nova",c.color||color,1.8,.5);
 }else if(c.effectType==="siphon"){
  damageArea(x,y,r+22,power*.68,color,"fusion");player.blood=Math.min(player.maxBlood,player.blood+4+rank*2);player.hp=Math.min(player.maxHp,player.hp+player.maxHp*(.008+rank*.003));addVfx(player.x,player.y,"healPulse",c.color||"#f18ba7",2.6,.72);
 }else if(c.effectType==="blackhole"){
  for(const e of enemies){if(e.dead)continue;const d=Math.hypot(e.x-x,e.y-y);if(d<r+85){e.x+=(x-e.x)*Math.min(.32,.13+rank*.025);e.y+=(y-e.y)*Math.min(.32,.13+rank*.025);e.slow=Math.max(e.slow||0,1.2+rank*.25);hurtEnemy(e,power*.50,"fusion")}}if(fields.length<SIM_LIMITS.fields)fields.push({x,y,r:r+55,life:1.5+rank*.22,damage:power*.11,tick:.30,kind:"gravity",color:c.color||color});addVfx(x,y,"abilitySpiral",c.color||color,3.3,.85);
 }else if(c.effectType==="cross"){
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){damageAlongLine(a,390+rank*55,24+rank*3,power*.58,color,"fusion");addBeam(player.x,player.y,player.x+Math.cos(a)*(390+rank*55),player.y+Math.sin(a)*(390+rank*55),c.color||color,4+rank,.28)}
 }else if(c.effectType==="pulse"){
  damageArea(player.x,player.y,118+rank*18,power*.82,color,"fusion");for(const e of enemies){if(e.dead)continue;const d=Math.hypot(e.x-player.x,e.y-player.y);if(d<155+rank*18){const a=Math.atan2(e.y-player.y,e.x-player.x);e.x+=Math.cos(a)*(24+rank*4);e.y+=Math.sin(a)*(24+rank*4);e.slow=Math.max(e.slow||0,.7+rank*.12)}}addVfx(player.x,player.y,"ring",c.color||color,3.2,.75);
 }else if(c.effectType==="crystal"){
  const count=12+rank*2;for(let i=0;i<count;i++){const a=i*Math.PI*2/count;launchBullet(player.x,player.y,a,power*.42,color,4,{speed:390+rank*20,life:1.7,pierce:2,homing:1+rank})}addVfx(player.x,player.y,"crystalBurst",c.color||color,2.8,.72);
 }
 floatText(x,y-24,c.name,color);
}

function applyFusionTrait(c,rank,power,target){
 if(!c||!c.fusionTrait||!player)return;
 const x=target&&!target.dead?target.x:player.x,y=target&&!target.dead?target.y:player.y;
 const affected=enemies.filter(e=>!e.dead&&Math.hypot(e.x-x,e.y-y)<185+rank*15).slice(0,14);
 if(target&&!target.dead&&!affected.includes(target))affected.unshift(target);
 const color=c.color||"#c8aaff";
 if(c.fusionTrait==="emberfield"){
  if(fields.length<SIM_LIMITS.fields)fields.push({x,y,r:112+rank*14,life:4.0+rank*.42,damage:power*(.09+rank*.012),tick:.62,kind:"emberField",color});
  addVfx(x,y,"fireBurst",color,2.2,.55);floatText(x,y-24,"EMBER ZONE",color);
 }else if(c.fusionTrait==="shattermark"){
  for(const e of affected){e.shatterUntil=Math.max(e.shatterUntil||0,elapsed+6+rank*.4);e.shatterCharges=Math.max(e.shatterCharges||0,2+Math.floor(rank/3));e.shatterBonus=Math.max(e.shatterBonus||0,power*(.19+rank*.025))}
  addVfx(x,y,"crystalBurst",color,2.2,.55);floatText(x,y-24,"SHATTER ×2","#bdefff");
 }else if(c.fusionTrait==="miscast"){
  for(const e of affected)e.miscastUntil=Math.max(e.miscastUntil||0,elapsed+3.0+rank*.34);
  addVfx(x,y,"sonicWave",color,2.0,.5);floatText(x,y-24,"MISCAST",color);
 }else if(c.fusionTrait==="deathburst"){
  for(const e of affected){e.deathburstUntil=Math.max(e.deathburstUntil||0,elapsed+7+rank*.35);e.deathburstPower=Math.max(e.deathburstPower||0,power*(.48+rank*.07))}
  addVfx(x,y,"crystalBurst",color,2.0,.5);floatText(x,y-24,"DEATH BLOOM",color);
 }else if(c.fusionTrait==="counterpulse"){
  player.counterPulseUntil=Math.max(player.counterPulseUntil||0,elapsed+5.0+rank*.4);player.counterPulsePower=Math.max(player.counterPulsePower||0,power*(.65+rank*.09));
  addVfx(player.x,player.y,"ring",color,2.3,.55);floatText(player.x,player.y-player.r-18,"COUNTER READY",color);
 }else if(c.fusionTrait==="wardskin"){
  const gain=Math.min(player.maxHp*.72,player.maxHp*(.16+rank*.055));player.wardHp=Math.min(player.maxHp*.85,(player.wardHp||0)+gain);player.wardUntil=Math.max(player.wardUntil||0,elapsed+7+rank*.55);
  addVfx(player.x,player.y,"shieldFlash",color,2.4,.62);floatText(player.x,player.y-player.r-18,`WARD +${Math.round(gain)}`,color);
 }else if(c.fusionTrait==="blooddiscount"){
  player.bloodCostDiscountUntil=Math.max(player.bloodCostDiscountUntil||0,elapsed+5.5+rank*.5);player.bloodCostDiscount=Math.max(player.bloodCostDiscount||0,.18+rank*.035);
  addVfx(player.x,player.y,"abilitySigil",color,2.0,.55);floatText(player.x,player.y-player.r-18,"BLOOD DISCOUNT",color);
 }else if(c.fusionTrait==="lootluck"){
  player.lootLuckUntil=Math.max(player.lootLuckUntil||0,elapsed+7+rank*.55);player.lootLuckChance=Math.max(player.lootLuckChance||0,.22+rank*.035);player.lootLuckCoins=Math.max(player.lootLuckCoins||0,1+Math.floor(rank/2));
  addVfx(player.x,player.y,"starBurst","#ffe49b",2.2,.55);floatText(player.x,player.y-player.r-18,"LUCKY HAUL","#ffe49b");
 }else if(c.fusionTrait==="trapline"){
  const count=3+Math.min(3,Math.floor(rank/2));for(let i=0;i<count&&fields.length<SIM_LIMITS.fields;i++){const a=Math.PI*2*i/count+elapsed*.18,dist=46+(i%2)*34;fields.push({x:x+Math.cos(a)*dist,y:y+Math.sin(a)*dist,r:24,triggerRadius:26,blastRadius:68+rank*8,life:7+rank*.5,damage:power*(.42+rank*.055),tick:.12,kind:"trapLine",color,armed:false})}
  addVfx(x,y,"rune",color,2.1,.55);floatText(x,y-24,"TRAP LINE",color);
 }else if(c.fusionTrait==="afterimage"){
  player.afterimageX=clamp(player.x-Math.cos(player.fireAngle||0)*120,35,WORLD_W-35);player.afterimageY=clamp(player.y-Math.sin(player.fireAngle||0)*120,35,WORLD_H-35);player.afterimageUntil=Math.max(player.afterimageUntil||0,elapsed+4.5+rank*.45);player.afterimageVfxTimer=0;
  addVfx(player.afterimageX,player.afterimageY,"phaseStep",color,2.2,.58);floatText(player.afterimageX,player.afterimageY-20,"AFTERIMAGE",color);
 }else if(c.fusionTrait==="magnet"){
  for(const g of gems){g.x+=(player.x-g.x)*.72;g.y+=(player.y-g.y)*.72}
  burst(player.x,player.y,"#a6eaff",16);floatText(player.x,player.y-player.r-18,"CRYSTAL CALL","#a6eaff");
 }else if(c.fusionTrait==="haste"){
  player.uniqueHasteUntil=Math.max(player.uniqueHasteUntil||0,elapsed+3.8+rank*.35);player.uniqueHastePower=Math.max(player.uniqueHastePower||0,.08+rank*.012);addVfx(player.x,player.y,"windShear",color,2.1,.5);
 }else if(c.fusionTrait==="mirror"){
  player.reflectCharges=Math.min(4,(player.reflectCharges||0)+1+Math.floor(rank/3));addVfx(player.x,player.y,"shieldFlash",color,2.3,.58);floatText(player.x,player.y-player.r-18,`REFLECT ×${player.reflectCharges}`,color);
 }else if(c.fusionTrait==="regeneration"){
  player.fusionRegenUntil=Math.max(player.fusionRegenUntil||0,elapsed+4.5+rank*.55);
  player.fusionRegenPerSecond=Math.max(player.fusionRegenPerSecond||0,player.maxHp*(.006+rank*.0012));
  addVfx(player.x,player.y,"healPulse",color,2.3,.6);
 }else if(c.fusionTrait==="phase"){
  player.invuln=Math.max(player.invuln,.42+rank*.07);addVfx(player.x,player.y,"abilityHalo",color,2.2,.52);
 }else if(c.fusionTrait==="ricochet"){
  const base=target?Math.atan2(target.y-player.y,target.x-player.x):0;
  for(let i=-1;i<=1;i++)launchBullet(player.x,player.y,base+i*.22,power*.30,color,3,{speed:400+rank*20,life:1.0,pierce:1,homing:2+rank});
 }else if(c.fusionTrait==="silence"){
  for(const e of affected){e.gachaSilenceUntil=Math.max(e.gachaSilenceUntil||0,elapsed+1.7+rank*.25);e.shotCooldown=Math.max(e.shotCooldown||0,1.1+rank*.16)}
  addVfx(x,y,"sonicWave",color,2.2,.52);
 }else if(c.fusionTrait==="root"){
  for(const e of affected)e.rootUntil=Math.max(e.rootUntil||0,elapsed+1.15+rank*.18);
  addVfx(x,y,"flowerSeal",color,1.9,.5);
 }else if(c.fusionTrait==="critical"){
  upgrades.critChance=Math.min(.65,(upgrades.critChance||0)+.012+rank*.0015);floatText(player.x,player.y-player.r-18,"CRITICAL FOCUS","#fff0a8");
 }else if(c.fusionTrait==="aftershock"){
  if(fields.length<SIM_LIMITS.fields)fields.push({x,y,r:92+rank*9,life:.70,tick:.36,damage:power*.52,kind:"bloodMine",color});
  addVfx(x,y,"nova",color,1.8,.45);
 }else if(c.fusionTrait==="xpBloom"){
  if(gems.length<SIM_LIMITS.gems)gems.push({x:player.x+rand(-20,20),y:player.y+rand(-20,20),value:Math.max(3,Math.round(5+rank*3)),r:5,type:"xp",phase:rand(0,6)});
  floatText(player.x,player.y-player.r-18,"XP BLOOM","#ffe49b");
 }else if(c.fusionTrait==="pierce"){
  upgrades.pierce=Math.min(24,(upgrades.pierce||0)+1+Math.floor(rank/3));floatText(player.x,player.y-player.r-18,"PIERCE UP","#a8eaff");
 }else if(c.fusionTrait==="weaken"){
  for(const e of affected)e.gachaWeakenUntil=Math.max(e.gachaWeakenUntil||0,elapsed+3.0+rank*.3);
  addVfx(x,y,"abilitySigil",color,1.8,.5);
 }else if(c.fusionTrait==="armorbreak"){
  for(const e of affected){e.armorShredUntil=Math.max(e.armorShredUntil||0,elapsed+4+rank*.35);e.armorShredValue=Math.max(e.armorShredValue||0,.12+rank*.025)}
  addVfx(x,y,"crystalBurst",color,2.0,.52);
 }else if(c.fusionTrait==="timeLag"){
  player.timeDilationUntil=Math.max(player.timeDilationUntil||0,elapsed+2.8+rank*.32);
  player.timeDilationPower=Math.min(player.timeDilationPower||.62,.62-rank*.012);
  addVfx(player.x,player.y,"gravityWell",color,2.0,.5);floatText(player.x,player.y-player.r-18,"TIME DILATION",color);
 }
}

function tickTrapLineField(f){
 if(!f||f.life<=0)return;
 if(!f.armed){
  if(f.tick>0)return;
  f.armed=true;addVfx(f.x,f.y,"abilitySigil",f.color||"#c99cff",1.1,.24);return;
 }
 const victim=enemies.find(e=>!e.dead&&Math.hypot(e.x-f.x,e.y-f.y)<(f.triggerRadius||26));
 if(!victim)return;
 damageArea(f.x,f.y,f.blastRadius||70,f.damage,"#c99cff","trapLine");addVfx(f.x,f.y,"nova",f.color||"#c99cff",1.3,.32);burst(f.x,f.y,f.color||"#c99cff",12);f.life=0;
}

function tickFusionAbilities(dt){
 if(!player)return;
 fusionGlobalTimer=Math.max(0,fusionGlobalTimer-dt);if(fusionGlobalTimer>0)return;
 for(const c of COMBOS){
  if(!activeCombos[c.id]||c.id==="fusion_summon_king")continue;
  const rank=rankOf(c.id),timer=(fusionTimers[c.id]||0)-dt;
  if(timer>0){fusionTimers[c.id]=timer;continue}
  const target=nearest(),power=player.damage*(.85+rank*.30);
  const color=c.id.includes("suzune")?"#e5d17e":c.id.includes("soka")?"#78e5ff":"#c4a5ff";
  if(c.id==="fusion_bloodstorm"||c.id==="fusion_flamecore"){
   if(target){activateAbilityVfx("firestorm",target.x,target.y,0,1.55);damageArea(target.x,target.y,112+rank*12,power*1.45,color,"fusion");addVfx(target.x,target.y,"nova","#fff0d2",1.8,.55)}
  }else if(c.id==="fusion_frostgrave"||c.id==="fusion_time"){
   const x=target?target.x:player.x,y=target?target.y:player.y;
   activateAbilityVfx("timeSnare",x,y,0,1.45);
   for(const e of enemies){if(!e.dead&&Math.hypot(e.x-x,e.y-y)<150+rank*10){e.slow=Math.max(e.slow||0,2.1+rank*.3);hurtEnemy(e,power*.72,"fusion")}}
   addVfx(x,y,"crystalBurst","#b8eaff",1.8,.65);
  }else if(c.id==="fusion_thunderstorm"||c.id==="fusion_soka_chain"){
   if(target){let prev={x:player.x,y:player.y};const targets=enemies.filter(e=>!e.dead).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y)).slice(0,Math.min(6,3+rank));for(const e of targets){addBeam(prev.x,prev.y,e.x,e.y,color,4+rank,.28);hurtEnemy(e,power*.62,"fusion");prev={x:e.x,y:e.y}}activateAbilityVfx("thunderclap",target.x,target.y,0,1.5)}
  }else if(c.id==="fusion_voidstar"){
   const x=target?target.x:player.x,y=target?target.y:player.y;activateAbilityVfx("gravityWell",x,y,0,1.5);
   for(const e of enemies){if(e.dead)continue;const d=Math.hypot(e.x-x,e.y-y);if(d<190){e.x+=(x-e.x)*.12;e.y+=(y-e.y)*.12;hurtEnemy(e,power*.55,"fusion")}}
  }else if(c.id==="fusion_execution"||c.id==="fusion_hunt"){
   if(target){activateAbilityVfx("snipe",target.x,target.y,0,1.35);hurtEnemy(target,power*(target.hp/target.maxHp<.35?2.4:1.35),"fusion");addBeam(player.x,player.y,target.x,target.y,color,5,.28)}
  }else if(c.id==="fusion_bloodguard"){
   upgrades.shield=Math.min(5,(upgrades.shield||0)+1);player.hp=Math.min(player.maxHp,player.hp+player.maxHp*.035);
   activateAbilityVfx("barrier",player.x,player.y,0,1.3);
  }else if(c.id==="fusion_lifeforge"){
   player.hp=Math.min(player.maxHp,player.hp+player.maxHp*(.045+rank*.008));
   if(target)damageArea(target.x,target.y,85,power*.7,color,"fusion");
   activateAbilityVfx("regen",player.x,player.y,0,1.2);
  }else if(c.id==="fusion_shatter"||c.id==="fusion_prism"){
   const a=target?Math.atan2(target.y-player.y,target.x-player.x):0;
   for(let i=-3;i<=3;i++)launchBullet(player.x,player.y,a+i*.17,power*.7,color,4,{speed:420,life:1.5,pierce:2,homing:c.id==="fusion_prism"?5:0});
   activateAbilityVfx("prismCore",player.x,player.y,a,1.4);
  }else if(c.id==="fusion_suzune_leaf"){
   activateAbilityVfx("deadleaf",player.x,player.y,0,1.9);damageArea(player.x,player.y,190+rank*12,power*1.2,"#d8c878","fusion");
   for(let i=0;i<12;i++){const a=i*Math.PI/6;addBeam(player.x,player.y,player.x+Math.cos(a)*175,player.y+Math.sin(a)*175,"#d8c878",2.4,.48)}
  }else if(c.id==="fusion_suzune_venom"){
   activateAbilityVfx("rose",player.x,player.y,0,1.8);
   for(const e of enemies){if(!e.dead&&Math.hypot(e.x-player.x,e.y-player.y)<230){e.poisonUntil=elapsed+4+rank*.5;hurtEnemy(e,power*.82,"fusion")}}
  }else if(c.id==="fusion_suzune_bloom"){
   activateAbilityVfx("bloomRain",player.x,player.y,0,1.8);
   for(let i=0;i<14;i++){const a=i*Math.PI*2/14,r=rand(35,190),x=player.x+Math.cos(a)*r,y=player.y+Math.sin(a)*r;damageArea(x,y,42,power*.48,"#e9d58c","fusion")}
  }else if(c.id==="fusion_soka_drive"){
   activateAbilityVfx("lightningcoat",player.x,player.y,0,1.8);damageArea(player.x,player.y,165+rank*12,power*1.15,"#75dcff","fusion");
   player.invuln=Math.max(player.invuln,.35);
  }else if(c.id==="fusion_soka_blitz"){
   const targets=enemies.filter(e=>!e.dead).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y)).slice(0,Math.min(8,3+rank));
   activateAbilityVfx("phaseStep",player.x,player.y,0,1.8);
   for(const e of targets){addBeam(player.x,player.y,e.x,e.y,"#78e5ff",3.5,.22);hurtEnemy(e,power*.9,"fusion")}
  }else if(c.generated){
   tickGeneratedFusion(c,rank,player.damage*(.72+rank*.24),target,color);
  }
  applyFusionTrait(c,rank,power,target);
  fusionTimers[c.id]=c.generated?Math.max(6.2,9.0-rank*.48):Math.max(2.5,5.4-rank*.26);fusionGlobalTimer=c.generated?.72:.38;break;
 }
}
const UNIQUE_GACHA_ELEMENT_COLORS={fire:"#ff7449",ice:"#82dcff",water:"#459cff",lightning:"#9ceaff",wind:"#a8f0d3",earth:"#d6b17c",light:"#fff0a8",dark:"#b28aff",plant:"#a5e38b",metal:"#b5d0ed",sound:"#e0a7ff",space:"#a18bff",time:"#d6b4ff",blood:"#f16b89",gravity:"#a18bff",dream:"#c69cff",chaos:"#ff8ed1",prism:"#88f4ff",luck:"#b5ef92",gag:"#ffd27d"};
let uniqueAbilityProcCursor=0;
function uniqueGachaTarget(mode){
 const alive=enemies.filter(e=>!e.dead);if(!alive.length)return null;
 const dist=e=>Math.hypot(e.x-player.x,e.y-player.y);
 if(mode==="boss")return alive.find(e=>e.boss)||alive.sort((a,b)=>dist(a)-dist(b))[0];
 if(mode==="weakest")return [...alive].sort((a,b)=>(a.hp/a.maxHp)-(b.hp/b.maxHp)||dist(a)-dist(b))[0];
 if(mode==="cluster")return [...alive].sort((a,b)=>{
  const ac=alive.filter(e=>Math.hypot(e.x-a.x,e.y-a.y)<155).length,bc=alive.filter(e=>Math.hypot(e.x-b.x,e.y-b.y)<155).length;
  return bc-ac||dist(a)-dist(b);
 })[0];
 if(mode==="farthest")return [...alive].filter(e=>dist(e)<Math.max(player.range,480)).sort((a,b)=>dist(b)-dist(a))[0]||alive.sort((a,b)=>dist(a)-dist(b))[0];
 return alive.sort((a,b)=>dist(a)-dist(b))[0];
}
function applyUniqueGachaRider(rider,targets,rank,origin){
 const list=[...new Set((targets||[]).filter(e=>e&&!e.dead))].slice(0,12);
 for(const e of list){
  if(rider==="scorch")applySpecialBurn(e,2.3+rank*.18,.035+rank*.004);
  else if(rider==="frost")e.slow=Math.max(e.slow||0,1.05+rank*.18);
  else if(rider==="blind"){
   e.gachaBlindUntil=Math.max(e.gachaBlindUntil||0,elapsed+2.2+rank*.22);
   e.gachaBlindSpread=Math.max(e.gachaBlindSpread||0,.34+rank*.035);
  }else if(rider==="rupture"){
   e.ruptureUntil=Math.max(e.ruptureUntil||0,elapsed+4.0+rank*.25);
   e.rupturePower=Math.max(e.rupturePower||0,player.damage*(.20+rank*.035));
  }else if(rider==="knockback"){
   const dx=e.x-origin.x,dy=e.y-origin.y,d=Math.hypot(dx,dy)||1;e.x+=dx/d*(15+rank*3);e.y+=dy/d*(15+rank*3);e.slow=Math.max(e.slow||0,.45);
  }else if(rider==="pull"){
   const dx=origin.x-e.x,dy=origin.y-e.y,d=Math.hypot(dx,dy)||1;e.x+=dx/d*(11+rank*2);e.y+=dy/d*(11+rank*2);e.slow=Math.max(e.slow||0,.55);
  }else if(rider==="mark"){
   e.markUntil=Math.max(e.markUntil||0,elapsed+2.8+rank*.2);e.markBonus=Math.max(e.markBonus||0,.12+rank*.018);
  }else if(rider==="drain")player.hp=Math.min(player.maxHp,player.hp+player.maxHp*(.0025+rank*.0009));
  else if(rider==="blood")player.blood=Math.min(player.maxBlood,player.blood+1.2+rank*.75);
 }
 if(rider==="coin"){
  const bonus=1+Math.floor((rank-1)/3);grantCoins(bonus);floatText(player.x,player.y-player.r-22,`+${bonus} COIN` ,"#ffe59a");
 }
}
function executeUniqueGachaAbility(a,rank,target){
 if(!a||!a.uniqueEffect||!target||target.dead||!player)return false;
 const fx=a.uniqueEffect,delivery=fx.delivery,color=UNIQUE_GACHA_ELEMENT_COLORS[a.element]||"#a9dfff";
 const strength=player.damage*(.285+Math.min(.18,(a.value||.1)*.48))*(fx.powerScale||1)*(1+(rank-1)*.055);
 const origin={x:target.x,y:target.y},victims=[];
 const hit=(e,m=1)=>{if(e&&!e.dead){hurtEnemy(e,strength*m,"element");victims.push(e)}};
 const alive=enemies.filter(e=>!e.dead);
 if(delivery==="needle"){
  hit(target,1.52);addVfx(target.x,target.y,"crystalBurst",color,1.25,.38);
 }else if(delivery==="line"){
  const angle=Math.atan2(target.y-player.y,target.x-player.x),vx=Math.cos(angle),vy=Math.sin(angle),length=Math.min(520,player.range+100),width=24+rank*3;
  for(const e of alive){const dx=e.x-player.x,dy=e.y-player.y,along=dx*vx+dy*vy,side=Math.abs(dx*vy-dy*vx);if(along>0&&along<length&&side<width)hit(e,.82)}
  if(!victims.length)hit(target,.9);addBeam(player.x,player.y,player.x+vx*length,player.y+vy*length,color,3.2+rank*.25,.24);
 }else if(delivery==="fan"){
  const angle=Math.atan2(target.y-player.y,target.x-player.x),maxRange=Math.min(430,player.range+70),spread=.48+rank*.035;
  for(const e of alive){const dx=e.x-player.x,dy=e.y-player.y,d=Math.hypot(dx,dy),da=Math.atan2(Math.sin(Math.atan2(dy,dx)-angle),Math.cos(Math.atan2(dy,dx)-angle));if(d<maxRange&&Math.abs(da)<spread)hit(e,.60)}
  if(!victims.length)hit(target,.82);addVfx(player.x,player.y,"windShear",color,1.7,.42,angle);
 }else if(delivery==="orbit"){
  const orbitRadius=92+rank*13;
  for(const e of alive){const d=Math.hypot(e.x-player.x,e.y-player.y);if(Math.abs(d-orbitRadius)<42+rank*3)hit(e,.78)}
  if(!victims.length)hit(target,.8);addVfx(player.x,player.y,"abilityHalo",color,2.0,.5);
 }else if(delivery==="mine"){
  if(fields.length<SIM_LIMITS.fields)fields.push({x:target.x,y:target.y,r:92+rank*8,life:.62,tick:.32,damage:strength*1.25,kind:"bloodMine",color});
  victims.push(target);addVfx(target.x,target.y,"crystalBurst",color,1.65,.48);floatText(target.x,target.y-target.r-12,"TRAP SET",color);
 }else if(delivery==="rain"){
  const points=3+rank,used=new Set();
  for(let i=0;i<points;i++){
   const angle=i*Math.PI*2/points+elapsed*.7,rr=rand(18,112+rank*9),px=target.x+Math.cos(angle)*rr,py=target.y+Math.sin(angle)*rr;
   for(const e of alive){if(!used.has(e)&&Math.hypot(e.x-px,e.y-py)<42+rank*4){used.add(e);hit(e,.62)}}
   addVfx(px,py,"starBurst",color,.92,.28);
  }
  if(!victims.length)hit(target,.76);
 }else if(delivery==="chain"){
  let cur=target,from={x:player.x,y:player.y},seen=new Set();
  for(let i=0;i<Math.min(7,2+rank);i++){
   if(!cur||cur.dead||seen.has(cur))break;seen.add(cur);hit(cur,Math.max(.48,.95-i*.095));
   addBeam(from.x,from.y,cur.x,cur.y,color,2.5+rank*.35,.18);from={x:cur.x,y:cur.y};cur=nearestOther(cur,cur,205+rank*22);
  }
 }else if(delivery==="ring"){
  for(const e of alive){const d=Math.hypot(e.x-target.x,e.y-target.y);if(d>72+rank*4&&d<152+rank*7)hit(e,.73)}
  if(!victims.length)hit(target,.78);addVfx(target.x,target.y,"ring",color,2.1,.5);
 }else if(delivery==="homing"){
  hit(target,.46);
  const base=Math.atan2(target.y-player.y,target.x-player.x),count=2+Math.min(3,rank);
  for(let i=0;i<count;i++){const angle=base+(i-(count-1)/2)*.16;launchBullet(player.x,player.y,angle,strength*.42,color,3,{speed:330+rank*25,life:1.35,pierce:1,homing:5+rank})}
  victims.push(...alive.filter(e=>e!==target&&Math.hypot(e.x-target.x,e.y-target.y)<88+rank*8));
  addVfx(player.x,player.y,"starBurst",color,1.7,.4);
 }else if(delivery==="vortex"){
  if(fields.length<SIM_LIMITS.fields)fields.push({x:target.x,y:target.y,r:145+rank*12,life:1.9+rank*.18,damage:strength*.15,tick:.32,kind:"voidRift",color});
  for(const e of alive){const d=Math.hypot(e.x-target.x,e.y-target.y);if(d<158+rank*12){e.x+=(target.x-e.x)*.12;e.y+=(target.y-e.y)*.12;hit(e,.62)}}
  if(!victims.length)hit(target,.8);addVfx(target.x,target.y,"gravityWell",color,2.6,.62);
 }
 applyUniqueGachaRider(fx.rider,victims.length?victims:[target],rank,origin);
 addVfx(target.x,target.y,"nova",color,1.05,.28);burst(target.x,target.y,color,7);
 floatText(target.x,target.y-target.r-16,a.name,color);
 return true;
}
function tickElementalAbilities(dt){
 if(!player)return;
 elementalGlobalProcTimer=Math.max(0,elementalGlobalProcTimer-dt);
 const owned=ABILITIES.filter(a=>a.gachaLocked&&a.uniqueEffect&&rankOf(a.id)>0);
 if(!owned.length)return;
 for(const a of owned){
  const rank=rankOf(a.id),cd=Math.max(8.5,(a.uniqueEffect.cooldown||18)/(1+(rank-1)*.055));
  if(!Number.isFinite(elementalProcTimers[a.id])){
   let hash=0;for(let i=0;i<a.id.length;i++)hash=(hash*31+a.id.charCodeAt(i))>>>0;
   elementalProcTimers[a.id]=(hash%1000)/1000*cd;
  }else elementalProcTimers[a.id]-=dt;
 }
 if(elementalGlobalProcTimer>0)return;
 const count=owned.length,start=uniqueAbilityProcCursor%count;
 for(let n=0;n<count;n++){
  const index=(start+n)%count,a=owned[index];if((elementalProcTimers[a.id]||0)>0)continue;
  const target=uniqueGachaTarget(a.uniqueEffect.target);
  if(!target){elementalProcTimers[a.id]=.25;continue}
  const rank=rankOf(a.id);
  try{executeUniqueGachaAbility(a,rank,target)}catch(err){diagnosticErrors++;console.error("Unique ability recovery",a.id,err);toast(`${a.name}の効果を安全にスキップしました`)}
  elementalProcTimers[a.id]=Math.max(8.5,(a.uniqueEffect.cooldown||18)/(1+(rank-1)*.055));
  elementalGlobalProcTimer=.20;
  uniqueAbilityProcCursor=(index+1)%count;
  break;
 }
}

function tickCombat(dt){
 const c=CHARACTERS[selected];
 const enemyFrozen=enemyGraceTimer>0;
 if(enemyFrozen)enemyGraceTimer=Math.max(0,enemyGraceTimer-dt);
 const hpBeforePassive=player.hp;
 if((player.wardUntil||0)<=elapsed&&player.wardHp>0){player.wardHp=0;addVfx(player.x,player.y,"ring","#b9e9ff",1.2,.3)}
 if((player.afterimageUntil||0)>elapsed){player.afterimageVfxTimer=(player.afterimageVfxTimer||0)-dt;if(player.afterimageVfxTimer<=0){addVfx(player.afterimageX,player.afterimageY,"phaseStep","#bca7ff",.95,.22);player.afterimageVfxTimer=.72}}
 if(upgrades.regen)player.hp=Math.min(player.maxHp,player.hp+upgrades.regen*.22*dt);
 if(upgrades.garden)player.hp=Math.min(player.maxHp,player.hp+.009*upgrades.garden*dt);
 if((player.fusionRegenUntil||0)>elapsed)player.hp=Math.min(player.maxHp,player.hp+(player.fusionRegenPerSecond||0)*dt);
 else player.fusionRegenPerSecond=0;
 passiveFxTimer-=dt;
 if(passiveFxTimer<=0&&player.hp>hpBeforePassive+.015){
  if(upgrades.regen)activateAbilityVfx("regen",player.x,player.y,0,.78);
  else if(upgrades.garden)activateAbilityVfx("garden",player.x,player.y,0,.76);
  passiveFxTimer=.82;
 }
 skillTimer=Math.max(0,skillTimer-dt);player.invuln=Math.max(0,player.invuln-dt);
 if(gameplaySettings.autoSkill&&skillTimer<=0){const bloodDiscount=(player.bloodCostDiscountUntil||0)>elapsed?Math.min(.55,player.bloodCostDiscount||0):0,cost=Math.max(8,c.skillCost*(1-Math.min(.55,upgrades.skillCost||0))*(1-bloodDiscount));if(player.blood>=cost)useSkill()}
 attackBuffTimer=Math.max(0,attackBuffTimer-dt);
 procAttackTimers(dt);
 tickSummons(dt);
 tickFusionAbilities(dt);
 tickElementalAbilities(dt);
 if(mode!=="story"){
  itemSpawnTimer-=dt;
  if(itemSpawnTimer<=0){spawnStageItem();itemSpawnTimer=rand(17,24)}
 }
 if(upgrades.emergencyHeal&&!upgrades.emergencyUsed&&player.hp/player.maxHp<.14){
  activateAbilityVfx("emergencycore",player.x,player.y,0,1.35);player.hp=Math.min(player.maxHp,player.hp+player.maxHp*Math.min(.07,upgrades.emergencyHeal*.60));upgrades.emergencyUsed=true;player.invuln=.65;toast("緊急再起動");flash=.18;addVfx(player.x,player.y,"healPulse","#9eeaff",2.6,.72)
 }
 pulseTimer-=dt;orbitTimer-=dt;droneTimer-=dt;stormTimer-=dt;
 if(upgrades.storm&&stormTimer<=0){
  const target=nearest();
  if(target){activateAbilityVfx("stormcharge",target.x,target.y,0,1.15);hurtEnemy(target,player.damage*(.65+upgrades.storm*.18),"passive");if(activeCombos.fusion_soka_chain)triggerComboVfx("fusion_soka_chain",player.x,player.y,target);burst(target.x,target.y,"#9aeaff",14);floatText(target.x,target.y-15,"THUNDER","#a8edff")}
  stormTimer=Math.max(.75,2.2-upgrades.storm*.08);
 }
 if(upgrades.pulse&&pulseTimer<=0){activateAbilityVfx("pulsewave",player.x,player.y,0,1);const r=90+upgrades.pulse*8;enemies.forEach(e=>{if(!e.dead&&Math.hypot(e.x-player.x,e.y-player.y)<r)hurtEnemy(e,player.damage*upgrades.pulse*.18,"passive")});burst(player.x,player.y,"#b7dfff",10);pulseTimer=Math.max(.75,2.4-upgrades.pulse*.06)}
 if(upgrades.orbit&&orbitTimer<=0){activateAbilityVfx("orbitweapon",player.x,player.y,0,.9);enemies.forEach(e=>{if(!e.dead&&Math.hypot(e.x-player.x,e.y-player.y)<54+upgrades.orbit*5)hurtEnemy(e,player.damage*upgrades.orbit*.09,"passive")});orbitTimer=.58}
 if(upgrades.drone&&droneTimer<=0){const t=nearest();if(t){activateAbilityVfx("supportdrone",t.x,t.y,0,.95);hurtEnemy(t,player.damage*upgrades.drone*.24,"passive")}droneTimer=Math.max(.48,1.55-upgrades.drone*.035)}
 let dx=joy.x,dy=joy.y;
 if(keys.left)dx-=1;if(keys.right)dx+=1;if(keys.up)dy-=1;if(keys.down)dy+=1;
 let len=Math.hypot(dx,dy);if(len>1){dx/=len;dy/=len}
 player.lastMoveX=dx;player.lastMoveY=dy;
 if(state!=="playing"){dx=0;dy=0}
 const boost=1+(upgrades.blitz||0)*.045+((player.uniqueHasteUntil||0)>elapsed?(player.uniqueHastePower||.08):0);
 player.x=clamp(player.x+dx*player.speed*boost*1.08*dt,player.r+18,WORLD_W-player.r-18);
 player.y=clamp(player.y+dy*player.speed*boost*1.08*dt,player.r+18,WORLD_H-player.r-18);
 player.anim+=dt*8;movementFxTimer=Math.max(0,movementFxTimer-dt);
 if((Math.abs(dx)+Math.abs(dy))>.1&&movementFxTimer<=0){activateOwnedAbilityVfx("movement",player.x,player.y,Math.atan2(dy,dx),.82);if(activeCombos.fusion_soka_blitz)triggerComboVfx("fusion_soka_blitz",player.x,player.y);movementFxTimer=.34}
 tickAdvancedAbilities(dt,dx,dy);
 const targetCameraX=clamp(player.x-W/2,0,WORLD_W-W),targetCameraY=clamp(player.y-H/2,0,WORLD_H-H);
 cameraX+=(targetCameraX-cameraX)*Math.min(1,dt*8);
 cameraY+=(targetCameraY-cameraY)*Math.min(1,dt*8);
 const wave=Math.floor(elapsed/(mode==="endless"?240:120))+1;
 const stageNo=stageCampaign.stage;
 if(mode==="story"){
  if(!enemyFrozen)tickStoryFlow(dt);
  if(state!=="playing")return;
 }else{
  if(!enemyFrozen)spawnTimer-=dt;
  const spawnInterval=(mode==="endless"?Math.max(.62,1.12-elapsed*.00020):mode==="stage"?(stageNo===1?Math.max(.58,.98-elapsed*.00040):Math.max(.72,1.42-elapsed*.00075-(stageNo-1)*.035)):Math.max(.30,1.05-elapsed*.00060))*getDifficultyConfig().spawnInterval;
  const spawnBatch=mode==="endless"?Math.min(3,1+Math.floor(elapsed/300)):mode==="stage"?(stageNo===1?Math.min(3,1+Math.floor(elapsed/300)):Math.min(5,1+Math.floor(elapsed/240)+Math.floor((stageNo-1)/3))):Math.min(4,1+Math.floor(elapsed/180));
  if(!enemyFrozen&&spawnTimer<=0){for(let n=0;n<spawnBatch;n++)spawnEnemy();spawnTimer=spawnInterval}
  if(!enemyFrozen){
   if(mode==="stage"){
    stage=stageNo;
    if(elapsed>=STAGE_BOSS_AT&&!stageBossSpawned&&!enemies.some(e=>e.boss&&!e.dead))spawnBoss();
   }else{
    if(elapsed>=bossNextAt&&!enemies.some(e=>e.boss&&!e.dead)){spawnBoss();bossNextAt+=600}
    if(wave!==stage){stage=wave;sfx("wave");toast(`AREA ${String(stage).padStart(2,"0")}：強化波接近`);spawnEnemy(true);if(stage>=3)spawnEnemy(true)}
   }
  }
 }
 attackTimer-=dt;
 if(attackTimer<=0){fire();attackTimer=Math.max(.105,player.rate/(1+(upgrades.overdrive||0)*.055+(upgrades.overload||0)*.04+((player.uniqueHasteUntil||0)>elapsed?.06:0)))}
 if(!enemyFrozen)for(const e of enemies){
  if(e.dead)continue;
  const chaseX=(!e.boss&&(player.afterimageUntil||0)>elapsed)?player.afterimageX:player.x,chaseY=(!e.boss&&(player.afterimageUntil||0)>elapsed)?player.afterimageY:player.y;
  const dxp=chaseX-e.x,dyp=chaseY-e.y,d=Math.hypot(dxp,dyp)||1,ux=dxp/d,uy=dyp/d;
  e.slow=Math.max(0,(e.slow||0)-dt*.25);
  const frost=upgrades.frostAura&&d<120?upgrades.frostAura*.55:0;
  if(frost>0)activateAbilityVfx("frostbarrier",e.x,e.y,Math.atan2(player.y-e.y,player.x-e.x),.72);
  const slow=Math.min(.80,(e.slow||0)+frost);
  let moveFactor=e.boss?.72:1,sideFactor=0;
  if(e.boss){
   tickBoss(e,dt,dxp,dyp,d,ux,uy);
   if(e.storyAdversityUntil>elapsed)moveFactor*=1.58;
   if(e.bossDashTime>0){moveFactor=3.1;sideFactor=0;e.bossDashX=Number.isFinite(e.bossDashX)?e.bossDashX:ux;e.bossDashY=Number.isFinite(e.bossDashY)?e.bossDashY:uy}
  }else if(e.behavior==="runner")moveFactor=d>100?1.30:1.08;
  else if(e.behavior==="stalker"){
   e.flankSwapCooldown-=dt;if(e.flankSwapCooldown<=0){e.flankDir*=-1;e.flankSwapCooldown=rand(2.2,4.2)}
   moveFactor=d>220?1.34:1.02;sideFactor=(d<300?.48:.22)*e.flankDir;
  }else if(e.behavior==="leaper"){
   e.dashCooldown-=dt;e.dashTime=Math.max(0,e.dashTime-dt);
   if((e.dashCharge||0)>0){e.dashCharge=Math.max(0,e.dashCharge-dt);moveFactor=.18;sideFactor=0;if(e.dashCharge===0){e.dashTime=.48;burst(e.x,e.y,e.light,12);addVfx(e.x,e.y,"ring",e.light,1.05,.22)}}
   else if(e.dashCooldown<=0&&d>100){e.dashCooldown=rand(4.0,5.8);e.dashCharge=.42;const lead=clamp(d/Math.max(180,player.speed*2.2),0,.42),tx=chaseX+(player.lastMoveX||0)*player.speed*lead,ty=chaseY+(player.lastMoveY||0)*player.speed*lead,tdx=tx-e.x,tdy=ty-e.y,td=Math.hypot(tdx,tdy)||1;e.dashX=tdx/td;e.dashY=tdy/td;moveFactor=.12;sideFactor=0}
   if(e.dashTime>0){moveFactor=2.85;sideFactor=0}
  }else if(e.behavior==="ranged"){
   moveFactor=d>255?.78:(d<165?-.88:0);
   if((e.gachaSilenceUntil||0)>elapsed){e.shotCooldown=Math.max(e.shotCooldown||0,.24);e.aimWindup=0}
   else if((e.aimWindup||0)>0){
    e.aimWindup=Math.max(0,e.aimWindup-dt);e.aimTargetX=chaseX;e.aimTargetY=chaseY;
    if(e.aimWindup<=0){fireEnemyShot(e);e.shotCooldown=rand(2.0,2.65)}
   }else{e.shotCooldown-=dt;if(e.shotCooldown<=0&&d<390){e.aimWindup=e.threat>=7?.62:.42;e.aimTargetX=chaseX;e.aimTargetY=chaseY;burst(e.x,e.y,e.light,5)}}
  }else if(e.behavior==="medic"){
   e.healCooldown-=dt;moveFactor=d>245?.62:(d<145?-.58:.04);sideFactor=Math.sin(elapsed*1.15+e.phase)*.16;
   if(e.healCooldown<=0){
    for(const ally of enemies){if(ally!==e&&!ally.dead&&Math.hypot(ally.x-e.x,ally.y-e.y)<115)ally.hp=Math.min(ally.maxHp,ally.hp+ally.maxHp*.075)}
    e.healCooldown=4.2;burst(e.x,e.y,e.light,10);
   }
  }else if(e.behavior==="reaper")moveFactor=1.02+(1-clamp(e.hp/e.maxHp,0,1))*.72;
  else if(e.behavior==="aberrant"){moveFactor=1.04;sideFactor=Math.sin(elapsed*2.3+e.phase)*.34}
  if((e.rootUntil||0)>elapsed){moveFactor=0;sideFactor=0}
  if((e.abilityStunUntil||0)>elapsed){moveFactor=0;sideFactor=0;if(e.behavior==="ranged")e.shotCooldown=Math.max(e.shotCooldown||0,.24)}
  let moveX=ux*moveFactor-uy*sideFactor,moveY=uy*moveFactor+ux*sideFactor;
  if(e.boss&&e.bossDashTime>0){moveX=e.bossDashX*moveFactor;moveY=e.bossDashY*moveFactor}
  if(e.behavior==="leaper"&&e.dashTime>0){moveX=e.dashX*moveFactor;moveY=e.dashY*moveFactor}
  let pullX=0,pullY=0;
  for(const f of fields){const fd=Math.hypot(f.x-e.x,f.y-e.y);if((f.kind==="gravity"||f.kind==="voidRift")&&fd<f.r){const gd=fd||1,pull=f.kind==="voidRift"?88:62;pullX+=(f.x-e.x)/gd*pull;pullY+=(f.y-e.y)/gd*pull}}
  e.x+=(moveX*e.speed*(1-slow)+pullX)*dt;e.y+=(moveY*e.speed*(1-slow)+pullY)*dt;e.hit=Math.max(0,e.hit-dt);
  e.thornTimer=Math.max(0,(e.thornTimer||0)-dt);e.zapTimer=Math.max(0,(e.zapTimer||0)-dt);
  if(e.burn>0){e.burn-=dt;e.burnTick-=dt;if(e.burnTick<=0){const burnDamage=Math.max(player.damage*(upgrades.burn||0)*.12,e.specialBurnDamage||0);if(burnDamage>0)hurtEnemy(e,burnDamage,"dot");e.burnTick=.45}if(e.burn<=0)e.specialBurnDamage=0}
  if(e.poison>0){e.poison-=dt;e.poisonTick-=dt;if(e.poisonTick<=0){const venom=Math.max(player.damage*(upgrades.poison||0)*.12,e.flowerPoisonDamage||0);if(venom>0)hurtEnemy(e,venom,"dot");e.poisonTick=.6}if(e.poison<=0)e.flowerPoisonDamage=0}
  if((e.summonBleedUntil||0)>elapsed){e.summonBleedTick=(e.summonBleedTick||0)-dt;if(e.summonBleedTick<=0){hurtEnemy(e,e.summonBleedDamage||0,"dot");e.summonBleedTick=.42}}else{e.summonBleedDamage=0}
  if(e.dead)continue;
  const contact=Math.hypot(e.x-player.x,e.y-player.y);
  if(contact<e.r+player.r+2){
   if(upgrades.thorn&&e.thornTimer<=0){activateAbilityVfx("thorn",e.x,e.y,Math.atan2(e.y-player.y,e.x-player.x),.88);hurtEnemy(e,player.damage*upgrades.thorn*.18,"passive");e.thornTimer=.32}
   if(upgrades.lightningcoat&&e.zapTimer<=0){activateAbilityVfx("lightningcoat",e.x,e.y,0,1);if(activeCombos.fusion_soka_drive)triggerComboVfx("fusion_soka_drive",player.x,player.y,e);hurtEnemy(e,player.damage*upgrades.lightningcoat*.22,"passive");e.zapTimer=.26;burst(e.x,e.y,"#8ceaff",4)}
   if(player.invuln<=0){
    if(Math.random()<Math.min(.48,upgrades.evasion||0)){activateAbilityVfx("evasion",player.x,player.y,0,1.12);activateOwnedAbilityVfx("defense",player.x,player.y,0,.85);player.invuln=.45;burst(player.x,player.y,"#8deaff",18)}
    else if(upgrades.shield>0){activateAbilityVfx("barrier",player.x,player.y,0,1.25);activateOwnedAbilityVfx("defense",player.x,player.y,0,1.0);upgrades.shield--;player.invuln=.9;burst(player.x,player.y,"#9bdfff",28);addVfx(player.x,player.y,"shieldFlash","#9bdfff",2.6,.68);toast("バリア発動")}
    else{if(upgrades.armor)activateAbilityVfx("armor",player.x,player.y,0,.95);if(rankOf("vital"))activateAbilityVfx("vital",player.x,player.y,0,.72);activateOwnedAbilityVfx("defense",player.x,player.y,0,.8);const resist=Math.min(.78,(upgrades.armor||0)*.10+(upgrades.damageResist||0));takePlayerDamage(Math.max(1,Math.min(e.storyBoss?200:50,e.damage)*((e.gachaWeakenUntil||0)>elapsed?.68:1)*(1-resist)),"#df526c");player.invuln=.72;sfx("damage");shake=5;flash=.12;burst(player.x,player.y,"#d94b65",7)}
   }
  }
 }
 if(state!=="playing"){updateHud();return}
 if(!enemyFrozen)for(const shot of enemyShots){
  if(shot.dead)continue;
  if(shot.homing>0){const sp=Math.hypot(shot.vx,shot.vy),cur=Math.atan2(shot.vy,shot.vx),want=Math.atan2(player.y-shot.y,player.x-shot.x),ang=cur+Math.atan2(Math.sin(want-cur),Math.cos(want-cur))*Math.min(.42,shot.homing*.045);shot.vx=Math.cos(ang)*sp;shot.vy=Math.sin(ang)*sp}
  const projectileTimeScale=(player.timeDilationUntil||0)>elapsed?clamp(player.timeDilationPower||.62,.30,.72):1;
  shot.x+=shot.vx*dt*projectileTimeScale;shot.y+=shot.vy*dt*projectileTimeScale;shot.life-=dt*projectileTimeScale;
  if(Math.hypot(player.x-shot.x,player.y-shot.y)<player.r+shot.r){
   if((player.reflectCharges||0)>0){player.reflectCharges--;const reflectAngle=Math.atan2(-shot.vy,-shot.vx);launchBullet(player.x,player.y,reflectAngle,Math.max(player.damage*.72,shot.damage*1.8),"#d7c4ff",3.7,{speed:445,life:1.25,pierce:1});addVfx(player.x,player.y,"shieldFlash","#d7c4ff",1.65,.38);floatText(player.x,player.y-player.r-16,"REFLECT!","#d7c4ff");shot.dead=true;continue}
   if(player.invuln<=0){
    if(Math.random()<Math.min(.48,upgrades.evasion||0)){activateAbilityVfx("evasion",player.x,player.y,0,1.12);player.invuln=.45;burst(player.x,player.y,"#8deaff",12)}
    else if(upgrades.shield>0){activateAbilityVfx("barrier",player.x,player.y,0,1.25);upgrades.shield--;player.invuln=.85;burst(player.x,player.y,"#9bdfff",18);addVfx(player.x,player.y,"shieldFlash","#9bdfff",2.3,.64);toast("バリア発動")}
    else{if(upgrades.armor)activateAbilityVfx("armor",player.x,player.y,0,.95);if(rankOf("vital"))activateAbilityVfx("vital",player.x,player.y,0,.72);activateOwnedAbilityVfx("defense",player.x,player.y,0,.8);const resist=Math.min(.78,(upgrades.armor||0)*.10+(upgrades.damageResist||0));takePlayerDamage(Math.max(1,Math.min(shot.storyBoss?200:50,shot.damage)*(1-resist)),shot.color||"#df526c");player.invuln=.62;sfx("damage");shake=4;flash=.10;burst(player.x,player.y,shot.color,7)}
   }
   shot.dead=true;
  }
 }
 if(!enemyFrozen)enemyShots=enemyShots.filter(s=>!s.dead&&s.life>0&&s.x>cameraX-80&&s.x<cameraX+W+80&&s.y>cameraY-80&&s.y<cameraY+H+80);
 if(!enemyFrozen)for(const hazard of bossHazards){
  hazard.delay-=dt;hazard.life-=dt;
  if(hazard.delay<=0&&!hazard.triggered){hazard.triggered=true;if(Math.hypot(player.x-hazard.x,player.y-hazard.y)<hazard.r+player.r&&player.invuln<=0){const resist=Math.min(.78,(upgrades.armor||0)*.10+(upgrades.damageResist||0));takePlayerDamage(Math.max(1,Math.min(hazard.storyBoss?200:50,hazard.damage)*(1-resist)),hazard.color||"#df526c");player.invuln=.72;sfx("damage");shake=7;flash=.16;burst(player.x,player.y,hazard.color,16)}burst(hazard.x,hazard.y,hazard.color,26)}
 }
 if(!enemyFrozen)bossHazards=bossHazards.filter(h=>!h.triggered||h.life>0);
 for(const b of bullets){
  if(b.dead)continue;
  if(b.homing>0){
   b.homingScan-=dt;
   if(b.homingScan<=0||!b.homingTarget||b.homingTarget.dead){
    let target=null,td=Infinity;
    for(const e of enemies){if(e.dead)continue;const dx=e.x-b.x,dy=e.y-b.y,d2=dx*dx+dy*dy;if(d2<td){td=d2;target=e}}
    b.homingTarget=target;b.homingScan=.14;
   }
   const target=b.homingTarget;
   if(target){const speed=Math.hypot(b.vx,b.vy),cur=Math.atan2(b.vy,b.vx),want=Math.atan2(target.y-b.y,target.x-b.x),ang=cur+Math.atan2(Math.sin(want-cur),Math.cos(want-cur))*Math.min(.65,b.homing*.06);b.vx=Math.cos(ang)*speed;b.vy=Math.sin(ang)*speed}
  }
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
  if(b.returning&&b.life<.58){b.returnStarted=true;const a=Math.atan2(player.y-b.y,player.x-b.x),sp=Math.max(300,Math.hypot(b.vx,b.vy));b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp;if(Math.hypot(player.x-b.x,player.y-b.y)<player.r+8)b.dead=true}
  if(b.split&&!b.splitDone&&b.life<.58){b.splitDone=true;const a=Math.atan2(b.vy,b.vx);launchBullet(b.x,b.y,a-.22,b.damage*.4,b.color,Math.max(2,b.r*.7),{speed:330,life:.58});launchBullet(b.x,b.y,a+.22,b.damage*.4,b.color,Math.max(2,b.r*.7),{speed:330,life:.58})}
  for(const e of enemies){
   if(b.dead||e.dead)continue;
   if(Math.hypot(e.x-b.x,e.y-b.y)<e.r+b.r){
    const damage=b.damage;
    hurtEnemy(e,damage,"bullet");activateOwnedAbilityVfx("onHit",e.x,e.y,Math.atan2(b.vy,b.vx),.78);burst(e.x,e.y,b.color,upgrades.explosion?8:3);
    if(upgrades.chainSpark){const chained=nearestOther(e,e,100+upgrades.chainSpark*28);if(chained){if(activeCombos.fusion_soka_chain)triggerComboVfx("fusion_soka_chain",e.x,e.y,chained);activateAbilityVfx("chainSpark",chained.x,chained.y,0,1);addBeam(e.x,e.y,chained.x,chained.y,"#a2efff",2,.14);hurtEnemy(chained,damage*(.18+upgrades.chainSpark*.10),"chain")}}
    if(b.ricochetLeft>0){const next=nearestOther(e,e,180);if(next){const na=Math.atan2(next.y-e.y,next.x-e.x);launchBullet(e.x,e.y,na,b.damage*.68,b.color,Math.max(2,b.r*.78),{speed:360,life:.72,ricochet:b.ricochetLeft-1,homing:2})}b.ricochetLeft=0}
    if(b.split&&!b.splitDone){b.splitDone=true;const aa=Math.atan2(b.vy,b.vx);launchBullet(b.x,b.y,aa-.24,b.damage*.42,b.color,Math.max(2,b.r*.72),{speed:310,life:.58});launchBullet(b.x,b.y,aa+.24,b.damage*.42,b.color,Math.max(2,b.r*.72),{speed:310,life:.58})}
    if(upgrades.boomerang&&!b.returning){b.returning=true;b.returnStarted=false}
    if(upgrades.burn){e.burn=Math.max(e.burn,2.1);e.burnTick=e.burnTick||.1}
    if(b.fire)applySpecialBurn(e,2.6,b.burnPower||.08);
    if(upgrades.poison){e.poison=Math.max(e.poison,3);e.poisonTick=e.poisonTick||.1}
    if(upgrades.slow)e.slow=Math.min(.72,e.slow+upgrades.slow*.35);
    if(upgrades.knockback){const a=Math.atan2(e.y-player.y,e.x-player.x),k=upgrades.knockback*15;e.x+=Math.cos(a)*k;e.y+=Math.sin(a)*k}
    if(upgrades.bloodOnHit)player.blood=Math.min(player.maxBlood,player.blood+upgrades.bloodOnHit*.04);
    if(upgrades.explosion&&!b.exploded){b.exploded=true;for(const o of enemies){if(o!==e&&!o.dead&&Math.hypot(o.x-e.x,o.y-e.y)<32+upgrades.explosion*8)hurtEnemy(o,b.damage*upgrades.explosion*.18,"splash")};burst(e.x,e.y,"#f3b46e",8)}
    if(b.pierce>0)b.pierce--;else if(!b.returning)b.dead=true;
   }
  }
 }
 if(state!=="playing"){updateHud();return}
 bullets=bullets.filter(b=>!b.dead&&b.life>0&&b.x>cameraX-75&&b.x<cameraX+W+75&&b.y>cameraY-75&&b.y<cameraY+H+75);
 for(const f of fields){
  f.life-=dt;f.tick-=dt;
  if(f.kind==="bloodMine"){
   if(f.tick<=0&&!f.exploded){f.exploded=true;damageArea(f.x,f.y,f.r, f.damage,"#db557b","mine");f.life=0}
  }else if(f.kind==="trapLine"){
   tickTrapLineField(f);
  }else if(f.tick<=0){
   for(const e of enemies){if(!e.dead&&Math.hypot(e.x-f.x,e.y-f.y)<f.r){hurtEnemy(e,f.damage,"field");if(f.kind==="timeSnare"||f.kind==="vine"||f.kind==="static")e.slow=Math.max(e.slow||0,f.kind==="timeSnare"?.46:f.kind==="vine"?.38:.30)}}
   if(f.kind==="garden"&&activeCombos.fusion_suzune_bloom)triggerComboVfx("fusion_suzune_bloom",f.x,f.y);
   if(f.kind==="leaf"&&activeCombos.fusion_suzune_leaf)triggerComboVfx("fusion_suzune_leaf",f.x,f.y);
   f.tick=f.kind==="garden"?.3:f.kind==="emberField"?.62:.42;
  }
  f.rotation=(f.rotation||0)+dt;
 }
 fields=fields.filter(f=>f.life>0);
 enemies=enemies.filter(e=>!e.dead&&e.x>-120&&e.y>-120&&e.x<WORLD_W+120&&e.y<WORLD_H+120);
 if(enemies.length>SIM_LIMITS.enemies)enemies.length=SIM_LIMITS.enemies;
 for(const g of gems){
  const d=Math.hypot(player.x-g.x,player.y-g.y),mag=62+(upgrades.magnet||0);
  if(d<mag){g.x+=(player.x-g.x)*Math.min(1,dt*5);g.y+=(player.y-g.y)*Math.min(1,dt*5)}
  if(d<player.r+g.r+5){
   if(g.type==="xp"){
    activateOwnedAbilityVfx("pickup",player.x,player.y,0,.72);xp+=Math.max(1,Math.round(g.value*(1+(upgrades.soulHarvest||0)*.24)));sfx("xp");
    if(upgrades.crystalShards){const t=nearest();if(t){const a=Math.atan2(t.y-player.y,t.x-player.x);for(let n=-1;n<=1;n++)launchBullet(player.x,player.y,a+n*.2,player.damage*(.28+upgrades.crystalShards*.08),"#ffe7a1",3,{speed:300,life:.9,homing:3})}}
   }else{activateOwnedAbilityVfx("pickup",player.x,player.y,0,.78);player.blood=Math.min(player.maxBlood,player.blood+g.value*(1+(upgrades.bloodGain||0)));}
   g.got=true;
  }
 }
 gems=gems.filter(g=>!g.got);
 if(state==="bossReward"||state==="stageShop"){updateHud();return}
 for(const item of stageItems){
  item.age+=dt;
  if(Math.hypot(player.x-item.x,player.y-item.y)<player.r+15){collectStageItem(item);item.got=true}
 }
 stageItems=stageItems.filter(i=>!i.got&&i.age<95);
 for(const beam of beamEffects)beam.life-=dt;beamEffects=beamEffects.filter(b=>b.life>0);
 for(const bolt of lightningEffects)bolt.life-=dt;lightningEffects=lightningEffects.filter(b=>b.life>0);
 for(const fx of vfx)fx.life-=dt;vfx=vfx.filter(fx=>fx.life>0);
 for(const e of enemies)if(e.vfxCooldown>0)e.vfxCooldown=Math.max(0,e.vfxCooldown-dt);
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.965;p.vy*=.965;p.life-=dt}
 particles=particles.filter(p=>p.life>0);
 for(const f of floats){f.y-=24*dt;f.life-=dt}floats=floats.filter(f=>f.life>0);
 if(state==="playing"&&xp>=xpNeed&&!levelChoiceLock){levelUp()}
 if(state==="playing"&&player.hp<=0){finish(false);return}
 if(mode==="survival"&&elapsed>=600&&!enemies.some(e=>e.boss&&!e.dead)&&state==="playing"){finish(true);return}
 updateHud();
}
// MODULE: CHARACTER RENDERER — キャラクターごとのドット表現はここで独立。
// スプライトの色・装飾・輪郭・アニメーションを個別調整できる。
function drawPixelPlayer(){
 const x=player.x,y=player.y,c=CHARACTERS[selected],step=Math.floor(player.anim)%4;
 ctx.save();ctx.translate(x,y);ctx.imageSmoothingEnabled=false;
 ctx.fillStyle="#02050a99";ctx.beginPath();ctx.ellipse(0,9,18,5,0,0,Math.PI*2);ctx.fill();
 ctx.globalAlpha=.13;ctx.fillStyle=c.color;ctx.beginPath();ctx.ellipse(0,-7,34,43,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 if(selected==="suzune"){
  const sprite=$("suzuneGameSprite");
  if(sprite&&sprite.complete&&sprite.naturalWidth>0){
   const bob=Math.sin(player.anim*1.15)*1.3;
   const sw=82,sh=92;
   ctx.save();
   ctx.shadowColor="#e8d7ff99";ctx.shadowBlur=5;
   ctx.drawImage(sprite,-sw/2,-sh+9+bob,sw,sh);
   ctx.restore();
  }else{
   // Asset loading fallback: a small, readable Suzune silhouette.
   ctx.fillStyle="#080b13";ctx.fillRect(-10,-21,20,24);ctx.fillStyle="#ded5ed";ctx.fillRect(-9,-20,18,14);
   ctx.fillStyle="#e5c65e";ctx.fillRect(-10,-3,20,12);ctx.fillStyle="#3b3155";ctx.fillRect(-9,8,18,8);
  }
 }else{
  const sprite=$("soukaGameSprite");
  if(sprite&&sprite.complete&&sprite.naturalWidth>0){
   const bob=Math.sin(player.anim*1.15+1.2)*1.3,sw=86,sh=98;
   ctx.save();ctx.shadowColor="#50dfffaa";ctx.shadowBlur=7;
   ctx.drawImage(sprite,-sw/2,-sh+10+bob,sw,sh);ctx.restore();
  }else{
   ctx.fillStyle="#080b13";ctx.fillRect(-11,-24,22,42);
   ctx.fillStyle="#dfe7f4";ctx.fillRect(-10,-23,20,13);
   ctx.fillStyle="#17213b";ctx.fillRect(-10,-8,20,24);
   ctx.fillStyle="#63dfff";ctx.fillRect(-13,-17,4,8);ctx.fillRect(9,8,4,5);
  }
 }
 ctx.restore();
}
// MODULE: ENEMY RENDERER — 敵データはENEMY_TYPES、見た目はこの描画処理。
function drawEnemy(e){
 const x=Math.round(e.x),y=Math.round(e.y),pulse=Math.sin(elapsed*5+e.phase),s=e.scale||1;
 if(e.storyBoss){
  const sprite=e.storyBoss==="maruti"?storySpriteImages.maruti:storySpriteImages.nitro;
  ctx.save();ctx.translate(x,y+Math.sin(elapsed*3+e.phase)*1.6);ctx.imageSmoothingEnabled=false;
  if(e.storyGhostUntil>elapsed){ctx.globalAlpha=.25;ctx.drawImage(sprite,-43,-52,86,104);ctx.globalAlpha=1}
  if(e.storyCloneUntil>elapsed&&e.storyBoss==="maruti"){for(let i=0;i<2;i++){ctx.globalAlpha=.24;ctx.drawImage(sprite,-43+(i?65:-65),-48,76,96)}ctx.globalAlpha=1}
  ctx.shadowColor=e.light;ctx.shadowBlur=e.hit>0?18:9;
  if(sprite.complete&&sprite.naturalWidth>0)ctx.drawImage(sprite,-39,-48,78,96);
  else{ctx.fillStyle=e.dark;ctx.fillRect(-20,-24,40,48);ctx.fillStyle=e.color;ctx.fillRect(-16,-20,32,38);ctx.fillStyle=e.light;ctx.fillRect(-10,-12,5,4);ctx.fillRect(5,-12,5,4)}
  ctx.shadowBlur=0;
  if(e.storyAdversityUntil>elapsed){ctx.globalAlpha=.66;ctx.strokeStyle="#fff0bb";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,54+Math.sin(elapsed*12)*4,0,Math.PI*2);ctx.stroke()}
  ctx.restore();return;
 }
 const dark=e.dark||"#271321",body=e.color||"#82405b",light=e.light||"#d78a9b";
 ctx.save();ctx.translate(x,y+Math.sin(elapsed*3+e.phase)*1.3);ctx.scale(s,s);ctx.imageSmoothingEnabled=false;
 if(e.boss){
  const orbit=elapsed*1.35+e.phase;ctx.globalAlpha=.2;ctx.strokeStyle=light;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,1,31+Math.sin(orbit)*3,25,orbit*.12,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  ctx.fillStyle=dark;ctx.fillRect(-17,-25,7,15);ctx.fillRect(10,-25,7,15);ctx.fillStyle=light;ctx.fillRect(-16,-26,4,10);ctx.fillRect(12,-26,4,10);
  if(e.bossArt==="crown"){ctx.fillStyle=light;ctx.fillRect(-12,-32,24,5);ctx.fillRect(-10,-38,5,7);ctx.fillRect(-2,-41,5,10);ctx.fillRect(7,-38,5,7)}
  else if(e.bossArt==="thorn"){ctx.fillStyle=light;for(let i=-2;i<=2;i++)ctx.fillRect(i*7,-34-Math.abs(i)*2,3,13);ctx.fillRect(-21,-16,7,4);ctx.fillRect(14,-16,7,4)}
  else if(e.bossArt==="thunder"){ctx.fillStyle=light;ctx.fillRect(-20,-26,8,4);ctx.fillRect(-17,-32,4,9);ctx.fillRect(12,-26,8,4);ctx.fillRect(14,-32,4,9)}
  else if(e.bossArt==="colossus"){ctx.fillStyle=dark;ctx.fillRect(-23,-15,10,23);ctx.fillRect(13,-15,10,23);ctx.fillStyle=light;ctx.fillRect(-22,-14,5,12);ctx.fillRect(17,-14,5,12)}
  else if(e.bossArt==="void"){ctx.fillStyle=light;ctx.fillRect(-19,-5,5,5);ctx.fillRect(14,-5,5,5);ctx.globalAlpha=.18;ctx.fillStyle=light;ctx.beginPath();ctx.arc(0,-5,33+Math.sin(orbit)*4,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
  else if(e.bossArt==="rival_suzune"){
   ctx.save();ctx.rotate(orbit*.18);ctx.fillStyle=light;for(let i=0;i<10;i++){const a=i*Math.PI/5;ctx.save();ctx.rotate(a);ctx.beginPath();ctx.ellipse(0,-42,5,11,0,0,Math.PI*2);ctx.fill();ctx.restore()}ctx.restore();
   ctx.strokeStyle="#fff0c5";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-4,31+Math.sin(orbit)*3,0,Math.PI*2);ctx.stroke();ctx.fillStyle=light;ctx.fillRect(-22,-29,44,3);
  }
  else if(e.bossArt==="rival_soka"){
   ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(-18,-28);ctx.lineTo(-26,-47);ctx.lineTo(-8,-36);ctx.lineTo(0,-55);ctx.lineTo(8,-36);ctx.lineTo(26,-47);ctx.lineTo(18,-28);ctx.closePath();ctx.fill();
   ctx.strokeStyle="#f1fdff";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-31,-7);ctx.lineTo(-16,-19);ctx.lineTo(-8,-6);ctx.lineTo(4,-25);ctx.lineTo(14,-10);ctx.lineTo(31,-20);ctx.stroke();
  }
  else if(e.bossArt==="glass"){
   ctx.save();ctx.rotate(orbit*.11);ctx.strokeStyle=light;ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?38:48,px=Math.cos(a)*r,py=Math.sin(a)*r-5;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)}ctx.closePath();ctx.stroke();ctx.fillStyle="#e9ffff";for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(Math.cos(a)*34,Math.sin(a)*28-8);ctx.lineTo(Math.cos(a)*48,Math.sin(a)*42-8);ctx.lineTo(Math.cos(a+0.22)*32,Math.sin(a+0.22)*27-8);ctx.closePath();ctx.fill()}ctx.restore();
  }
  else if(e.bossArt==="abyss"){
   ctx.strokeStyle=light;ctx.lineWidth=5;ctx.lineCap="round";for(let i=0;i<6;i++){const a=-Math.PI*.88+i*Math.PI*1.76/5;ctx.beginPath();ctx.moveTo(Math.cos(a)*12,Math.sin(a)*12+2);ctx.quadraticCurveTo(Math.cos(a)*35,Math.sin(a)*38-5,Math.cos(a)*48,Math.sin(a)*30+8);ctx.stroke()}ctx.fillStyle="#e0ffff";ctx.fillRect(-20,-29,9,4);ctx.fillRect(12,-29,9,4);
  }
  else if(e.bossArt==="clock"){
   ctx.save();ctx.rotate(orbit*.22);ctx.strokeStyle=light;ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,-5,43,0,Math.PI*2);ctx.stroke();for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.fillStyle="#fff0c7";ctx.fillRect(Math.cos(a)*39-2,Math.sin(a)*39-7,4,10)}ctx.restore();ctx.strokeStyle=light;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(0,-28);ctx.moveTo(0,-7);ctx.lineTo(15,2);ctx.stroke();
  }
  else if(e.bossArt==="choir"){
   ctx.fillStyle=light;ctx.beginPath();ctx.ellipse(-27,-18,12,25,-.55,0,Math.PI*2);ctx.ellipse(27,-18,12,25,.55,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#fff4ff";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-8,39,Math.PI,Math.PI*2);ctx.stroke();ctx.fillStyle=dark;ctx.fillRect(-8,-16,16,17);ctx.fillStyle="#fff4ff";ctx.fillRect(-5,-12,3,3);ctx.fillRect(3,-12,3,3);
  }
  else if(e.bossArt==="mirror"){
   ctx.save();ctx.rotate(orbit*.14);ctx.strokeStyle=light;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-48);ctx.lineTo(32,-6);ctx.lineTo(0,31);ctx.lineTo(-32,-6);ctx.closePath();ctx.stroke();ctx.beginPath();ctx.moveTo(0,-37);ctx.lineTo(0,25);ctx.moveTo(-25,-6);ctx.lineTo(25,-6);ctx.stroke();ctx.restore();
  }
 }
 ctx.fillStyle="#02040aa0";ctx.beginPath();ctx.ellipse(0,10,15,5,0,0,Math.PI*2);ctx.fill();
 if(e.behavior==="medic"){
  ctx.strokeStyle=light+"88";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-4,17+pulse*1.3,0,Math.PI*2);ctx.stroke();
 }
 // Shadow silhouette and core body.
 ctx.fillStyle=dark;ctx.fillRect(-9,-12,18,20);ctx.fillRect(-13,-7,26,13);ctx.fillRect(-8,5,16,7);
 ctx.fillStyle=body;ctx.fillRect(-8,-11,16,17);ctx.fillRect(-11,-6,22,10);ctx.fillRect(-7,4,14,6);
 ctx.fillStyle=light;ctx.fillRect(-6,-9,5,5);ctx.fillRect(2,-9,5,5);ctx.fillRect(-8,-3,16,3);
 ctx.fillStyle="#180f1a";ctx.fillRect(-5,-1,4,4);ctx.fillRect(2,-1,4,4);
 ctx.fillStyle="#fff0e7";ctx.fillRect(-4,0,2,2);ctx.fillRect(3,0,2,2);
 switch(e.visual){
  case "shade":
   ctx.fillStyle=dark;ctx.fillRect(-11,-16,4,7);ctx.fillRect(7,-16,4,7);ctx.fillStyle=light;ctx.fillRect(-10,-15,2,4);ctx.fillRect(8,-15,2,4);
   ctx.fillStyle=body;ctx.fillRect(-13,3,4,8);ctx.fillRect(9,2,4,9);break;
  case "runner":
   ctx.fillStyle=dark;ctx.fillRect(-17,-6,7,4);ctx.fillRect(10,-6,7,4);ctx.fillStyle=light;ctx.fillRect(-18,-8,8,2);ctx.fillRect(10,-8,8,2);ctx.fillRect(-3,-14,6,3);
   ctx.fillStyle=dark;ctx.fillRect(-9,7,5,8);ctx.fillRect(4,7,5,8);break;
  case "stalker":
   ctx.fillStyle=dark;ctx.fillRect(-15,-5,5,7);ctx.fillRect(10,-5,5,7);ctx.fillRect(-3,-18,6,7);
   ctx.fillStyle=light;ctx.fillRect(-2,-17,4,4);ctx.fillRect(-16,-2,4,2);ctx.fillRect(12,-2,4,2);break;
  case "brute":
   ctx.fillStyle=dark;ctx.fillRect(-17,-12,7,16);ctx.fillRect(10,-12,7,16);ctx.fillRect(-12,8,8,5);ctx.fillRect(4,8,8,5);
   ctx.fillStyle=light;ctx.fillRect(-15,-10,4,6);ctx.fillRect(11,-10,4,6);ctx.fillRect(-7,-18,14,4);break;
  case "armor":
   ctx.fillStyle=dark;ctx.fillRect(-16,-10,8,18);ctx.fillRect(8,-10,8,18);ctx.fillStyle=light;ctx.fillRect(-14,-9,5,14);ctx.fillRect(9,-9,5,14);ctx.fillStyle="#f3daa0";ctx.fillRect(-3,-13,6,5);ctx.fillRect(-3,5,6,4);break;
  case "leaper":
   ctx.fillStyle=dark;ctx.fillRect(-14,-13,5,10);ctx.fillRect(9,-13,5,10);ctx.fillRect(-13,7,6,10);ctx.fillRect(7,7,6,10);
   ctx.fillStyle=light;ctx.fillRect(-13,-15,3,7);ctx.fillRect(10,-15,3,7);ctx.fillRect(-8,11,4,3);ctx.fillRect(5,11,4,3);break;
  case "spitter":
   ctx.fillStyle=dark;ctx.fillRect(-12,1,24,10);ctx.fillStyle=light;ctx.fillRect(-7,3,14,6);ctx.fillStyle="#fff0df";ctx.fillRect(-3,4,6,3);
   ctx.fillStyle=dark;ctx.fillRect(-5,-18,10,5);ctx.fillStyle=light;ctx.fillRect(-3,-17,6,3);break;
  case "medic":
   ctx.fillStyle=dark;ctx.fillRect(-3,-19,6,7);ctx.fillRect(-14,-2,5,9);ctx.fillRect(9,-2,5,9);
   ctx.fillStyle="#d8f2b5";ctx.fillRect(-2,-18,4,7);ctx.fillRect(-5,-15,10,2);ctx.fillRect(-1,-11,2,5);
   ctx.fillStyle=light;ctx.fillRect(-16,-4,4,4);ctx.fillRect(12,-4,4,4);break;
  case "reaper":
   ctx.fillStyle=dark;ctx.fillRect(9,-19,5,18);ctx.fillRect(11,-21,10,3);ctx.fillRect(17,-18,4,7);ctx.fillRect(-13,-12,5,9);
   ctx.fillStyle=light;ctx.fillRect(13,-22,7,2);ctx.fillRect(18,-17,2,5);ctx.fillRect(-12,-13,3,5);break;
  case "aberrant":
   ctx.fillStyle=dark;ctx.fillRect(-17,-15,6,14);ctx.fillRect(11,-15,6,14);ctx.fillRect(-12,-20,5,8);ctx.fillRect(7,-20,5,8);
   ctx.fillStyle=light;ctx.fillRect(-14,-12,3,3);ctx.fillRect(-3,-13,3,3);ctx.fillRect(9,-12,3,3);ctx.fillRect(-1,-19,3,4);ctx.fillRect(2,6,7,4);
   ctx.globalAlpha=.22;ctx.fillStyle=light;ctx.beginPath();ctx.arc(0,-3,21+pulse*2,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;break;
 }
 // Stage-exclusive silhouettes: every wave has a recognisable visual motif.
 if(e.visual==="needle"){ctx.fillStyle=light;for(let i=-2;i<=2;i++)ctx.fillRect(i*5,-25-Math.abs(i)*3,2,17);ctx.fillRect(-17,7,34,3)}
 else if(e.visual==="choir"){ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(-9,-13);ctx.lineTo(-18,-32);ctx.lineTo(-2,-20);ctx.lineTo(0,-35);ctx.lineTo(5,-19);ctx.lineTo(18,-31);ctx.lineTo(10,-12);ctx.fill();ctx.fillRect(-3,-4,6,14)}
 else if(e.visual==="membrane"){ctx.strokeStyle=light;ctx.lineWidth=3;for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*4,4);ctx.quadraticCurveTo(i*15,15+Math.abs(i)*2,i*13,26);ctx.stroke()}}
 else if(e.visual==="glass"){ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(0,-29);ctx.lineTo(17,-8);ctx.lineTo(9,13);ctx.lineTo(-9,13);ctx.lineTo(-17,-8);ctx.closePath();ctx.fill();ctx.strokeStyle="#f4ffff";ctx.stroke()}
 else if(e.visual==="script"){ctx.fillStyle=light;for(let i=0;i<4;i++){ctx.fillRect(-20+i*11,-27,2,10);ctx.fillRect(-20+i*11,-14,7,2)}ctx.fillRect(-4,8,8,3)}
 else if(e.visual==="serpent"){ctx.strokeStyle=light;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-18,10);ctx.quadraticCurveTo(-27,-15,0,-21);ctx.quadraticCurveTo(25,-28,17,-5);ctx.stroke();ctx.fillStyle=light;ctx.fillRect(10,-9,10,4)}
 else if(e.visual==="ashwing"){ctx.fillStyle=dark;ctx.beginPath();ctx.moveTo(-8,-4);ctx.lineTo(-31,-24);ctx.lineTo(-24,2);ctx.lineTo(-13,8);ctx.fill();ctx.beginPath();ctx.moveTo(8,-4);ctx.lineTo(31,-24);ctx.lineTo(24,2);ctx.lineTo(13,8);ctx.fill();ctx.fillStyle=light;ctx.fillRect(-25,-19,17,3);ctx.fillRect(9,-19,17,3)}
 else if(e.visual==="furnace"){ctx.fillStyle=light;ctx.fillRect(-8,-25,16,7);ctx.fillRect(-13,-17,26,5);ctx.fillStyle="#fff0bd";ctx.fillRect(-4,-22,8,4);ctx.globalAlpha=.25;ctx.fillStyle=light;ctx.beginPath();ctx.arc(0,-4,24+pulse*2,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
 else if(e.visual==="molten"){ctx.fillStyle=dark;ctx.fillRect(-17,-4,34,15);ctx.fillStyle=light;ctx.fillRect(-12,-16,24,9);ctx.fillStyle="#fff1c7";ctx.fillRect(-5,-14,10,5)}
 else if(e.visual==="warden"){ctx.strokeStyle=light;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-4,21,Math.PI,Math.PI*2);ctx.stroke();for(let i=-2;i<=2;i++)ctx.fillRect(i*7,-28-Math.abs(i)*3,3,13)}
 else if(e.visual==="vine"){ctx.strokeStyle=light;ctx.lineWidth=3;for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo((i-1.5)*7,8);ctx.quadraticCurveTo((i-1.5)*16,-12,(i-1.5)*9,-25);ctx.stroke()}}
 else if(e.visual==="carrion"){ctx.fillStyle=light;for(let i=0;i<7;i++){const a=i*Math.PI*2/7;ctx.save();ctx.translate(Math.cos(a)*14,Math.sin(a)*14-5);ctx.rotate(a);ctx.beginPath();ctx.ellipse(0,0,4,12,0,0,Math.PI*2);ctx.fill();ctx.restore()}}
 else if(e.visual==="mirror"){ctx.strokeStyle=light;ctx.lineWidth=2;ctx.strokeRect(-17,-25,34,45);ctx.strokeRect(-11,-19,22,33);ctx.fillStyle="#ffffff";ctx.fillRect(-3,-14,6,4)}
 else if(e.visual==="echo"){ctx.strokeStyle=light;ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,-3,13+i*7,-1.1,1.1);ctx.stroke();ctx.beginPath();ctx.arc(0,-3,13+i*7,Math.PI-1.1,Math.PI+1.1);ctx.stroke()}}
 else if(e.visual==="horse"){ctx.fillStyle=dark;ctx.fillRect(-16,-17,7,22);ctx.fillRect(10,-17,7,22);ctx.fillStyle=light;ctx.fillRect(-19,-25,9,9);ctx.fillRect(10,-25,9,9);ctx.fillRect(-15,8,6,12);ctx.fillRect(9,8,6,12)}
 else if(e.visual==="drowned"){ctx.fillStyle=light;ctx.fillRect(-17,-23,5,13);ctx.fillRect(12,-23,5,13);ctx.strokeStyle=light;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,21,0,Math.PI);ctx.stroke()}
 else if(e.visual==="bubble"){ctx.strokeStyle=light;ctx.lineWidth=2;for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.arc(Math.cos(a)*15,Math.sin(a)*16-12,4+(i%2),0,Math.PI*2);ctx.stroke()}}
 else if(e.visual==="trench"){ctx.fillStyle=dark;ctx.fillRect(-20,-11,9,22);ctx.fillRect(11,-11,9,22);ctx.fillStyle=light;for(let i=-2;i<=2;i++)ctx.fillRect(i*7,-24-Math.abs(i)*3,4,13)}
 else if(e.visual==="pilgrim"){ctx.fillStyle=light;ctx.beginPath();ctx.arc(0,-19,13,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(-14,-19,28,3);ctx.fillRect(-2,-34,4,11)}
 else if(e.visual==="judge"){ctx.strokeStyle=light;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-4,23,0,Math.PI*2);ctx.stroke();ctx.fillStyle=light;ctx.fillRect(-3,-28,6,5);ctx.fillRect(-3,18,6,5)}
 else if(e.visual==="jaw"){ctx.fillStyle=light;ctx.fillRect(-14,-20,5,10);ctx.fillRect(9,-20,5,10);ctx.fillRect(-16,5,32,5);ctx.fillStyle=dark;ctx.fillRect(-11,1,5,8);ctx.fillRect(6,1,5,8)}
 else if(e.visual==="oracle"){ctx.strokeStyle=light;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-7,20,0,Math.PI*2);ctx.stroke();ctx.fillStyle=light;ctx.beginPath();ctx.arc(0,-7,5,0,Math.PI*2);ctx.fill();for(let i=0;i<4;i++){const a=i*Math.PI/2;ctx.fillRect(Math.cos(a)*25-2,Math.sin(a)*25-9,4,4)}}
 else if(e.visual==="comet"){ctx.strokeStyle=light;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-26,12);ctx.lineTo(-12,3);ctx.lineTo(1,-7);ctx.lineTo(14,-17);ctx.stroke();ctx.fillStyle="#fff";ctx.fillRect(10,-21,8,8)}
 else if(e.visual==="gravity"){ctx.strokeStyle=light;ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,-4,14+i*5,8+i*4,elapsed*.3+i,0,Math.PI*2);ctx.stroke()}}
 else if(e.visual==="mimic"){ctx.fillStyle=light;ctx.fillRect(-14,-24,28,4);ctx.fillRect(-19,-17,4,25);ctx.fillRect(15,-17,4,25);ctx.fillStyle="#fff";ctx.fillRect(-6,-10,4,4);ctx.fillRect(3,-10,4,4)}
 else if(e.visual==="stitch"){ctx.strokeStyle=light;ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<7;i++){const x=-18+i*6;ctx.moveTo(x,-23);ctx.lineTo(x+4,14)}ctx.stroke();ctx.fillStyle=light;ctx.fillRect(-20,-24,40,3)}
 else if(e.visual==="executioner"){ctx.fillStyle=dark;ctx.fillRect(8,-30,4,24);ctx.fillRect(7,-32,21,4);ctx.fillStyle=light;ctx.fillRect(21,-31,4,10);ctx.fillRect(-15,-18,4,12)}
 else if(e.visual==="endguard"){ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(-18,-10);ctx.lineTo(-12,-31);ctx.lineTo(-3,-15);ctx.lineTo(0,-37);ctx.lineTo(5,-15);ctx.lineTo(14,-31);ctx.lineTo(19,-10);ctx.closePath();ctx.fill();ctx.strokeStyle="#fff";ctx.strokeRect(-15,-3,30,9)}
 else if(e.visual==="afterimage"){ctx.globalAlpha=.35;ctx.fillStyle=light;ctx.fillRect(-22,-16,16,30);ctx.fillRect(6,-16,16,30);ctx.globalAlpha=1;ctx.strokeStyle=light;ctx.lineWidth=2;ctx.strokeRect(-16,-22,32,36)}
 else if(e.visual==="final"){ctx.fillStyle=light;ctx.fillRect(-21,-27,42,5);ctx.fillRect(-16,-34,7,12);ctx.fillRect(9,-34,7,12);ctx.strokeStyle=light;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-5,25,0,Math.PI*2);ctx.stroke()}
 if((e.dashCharge||0)>0){ctx.globalAlpha=.72;ctx.strokeStyle=light;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(0,0,20+Math.sin(elapsed*18)*3,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}
 if((e.aimWindup||0)>0){ctx.globalAlpha=.5;ctx.strokeStyle=light;ctx.lineWidth=1;ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(0,-2);ctx.lineTo((e.aimTargetX-e.x)/Math.max(.65,s),(e.aimTargetY-e.y)/Math.max(.65,s));ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1}
 if(e.hit>0){ctx.globalAlpha=clamp(e.hit/.12,0,1)*.18;ctx.fillStyle=light;ctx.fillRect(-9,-10,18,14)}
 if(e.boss){ctx.fillStyle="#140b17";ctx.fillRect(-35,-49,70,6);ctx.fillStyle=light;ctx.fillRect(-34,-48,68*clamp(e.hp/e.maxHp,0,1),4);ctx.fillStyle="#fff0ec";ctx.font="bold 7px system-ui";ctx.textAlign="center";ctx.fillText("BOSS",0,-53)}
 ctx.restore();
}
function terrainHash(x,y){
 let n=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263))|0;
 n=Math.imul(n^(n>>>13),1274126177);
 return (n^(n>>>16))>>>0;
}
// Pixel-art world tiles. Biome changes are deliberately restrained:
// the layout stays familiar while tile wear, small rubble, moss and metal marks vary.
function drawTerrainPatch(target,originX,originY,patchW,patchH){
 const tile=WORLD_CONFIG.tileSize||64,tctx=target;
 tctx.setTransform(1,0,0,1,-originX,-originY);
 const startX=Math.max(0,Math.floor(originX/tile)),endX=Math.min(Math.ceil(WORLD_W/tile),Math.ceil((originX+patchW)/tile));
 const startY=Math.max(0,Math.floor(originY/tile)),endY=Math.min(Math.ceil(WORLD_H/tile),Math.ceil((originY+patchH)/tile));
 const palettes=[
  {floor:["#1b2922","#1e2c24","#202f26","#233229"],path:["#34343a","#38383d","#303138"],seam:"#0b1711",shade:"#0b171066",light:"#73806455",accent:"#526b45"},
  {floor:["#202632","#242a36","#272e3a","#2b323e"],path:["#35343b","#3a3940","#303039"],seam:"#0d121c",shade:"#0a111b66",light:"#7a849155",accent:"#66717a"},
  {floor:["#1a2631","#1d2b37","#21303d","#243443"],path:["#30343b","#353940","#2d323a"],seam:"#0a141e",shade:"#08152266",light:"#71899b55",accent:"#58788b"}
 ];
 const storyTheme=mode==="story"?(storyRun?.phase?.startsWith("maruti")?"maruti":storyRun?.phase?.startsWith("nitro")?"nitro":storyRun?.phase==="ark_path"?"ark":"outbreak"):null;
 const storyPalettes={
  outbreak:{floor:["#20262a","#242a2e","#292d30","#2b3033"],path:["#414247","#393b40","#35383c"],seam:"#11171b",shade:"#0b111788",light:"#89939a44",accent:"#9c5149"},
  maruti:{floor:["#292720","#302b22","#342e24","#393126"],path:["#474039","#51463b","#403a34"],seam:"#17140f",shade:"#17120f88",light:"#d2a16a44",accent:"#c8783c"},
  ark:{floor:["#202925","#252d28","#29312c","#2c3430"],path:["#3b4140","#414544","#343a39"],seam:"#111816",shade:"#0b131188",light:"#91a79a44",accent:"#658a79"},
  nitro:{floor:["#1d252d","#222b33","#26313a","#2a343d"],path:["#39434b","#424c54","#333d45"],seam:"#10171d",shade:"#09121a88",light:"#9cb9ca44",accent:"#69a7c6"}
 };
 const stageBand=mode==="stage"?Math.min(2,Math.floor((Math.max(1,stageCampaign.stage)-1)/3)):-1;
 for(let ty=startY;ty<endY;ty++)for(let tx=startX;tx<endX;tx++){
  let seed=terrainHash(tx+11,ty+37),next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const cy=ty*tile+tile*.5;
  let band=stageBand>=0?stageBand:Math.min(2,Math.floor(cy/(WORLD_H/3)));
  // One-tile transition at the regional borders avoids a hard straight colour seam.
  if(stageBand<0){
   const borderA=WORLD_H/3,borderB=WORLD_H*2/3;
   if(Math.abs(cy-borderA)<tile*.55&&next()<.22)band=cy<borderA?1:0;
   else if(Math.abs(cy-borderB)<tile*.55&&next()<.22)band=cy<borderB?2:1;
  }
  const p=storyTheme?storyPalettes[storyTheme]:palettes[band],x=tx*tile,y=ty*tile;
  const road=(Math.abs(cy-WORLD_H/2)<78)||(Math.abs(x+tile*.5-WORLD_W/2)<66);
  const base=road?p.path[Math.floor(next()*p.path.length)]:p.floor[Math.floor(next()*p.floor.length)];
  tctx.fillStyle=base;tctx.fillRect(x,y,tile+1,tile+1);
  // Subtle stone seams and edge shading create readable 16-bit tile structure.
  tctx.fillStyle=p.seam;tctx.fillRect(x,y+tile-2,tile,2);tctx.fillRect(x+tile-2,y,2,tile);
  tctx.fillStyle=p.light;tctx.fillRect(x+2,y+2,tile-5,1);tctx.fillRect(x+2,y+2,1,tile-5);
  const specks=3+Math.floor(next()*5);
  for(let k=0;k<specks;k++){
   const px=x+5+Math.floor(next()*(tile-12)),py=y+5+Math.floor(next()*(tile-12));
   const size=1+(next()>.76?1:0);
   tctx.fillStyle=next()>.5?p.light:p.shade;tctx.fillRect(px,py,size,size);
  }
  const detail=next();
  if(band===0&&!road){
   if(detail<.12){
    const gx=x+10+Math.floor(next()*38),gy=y+13+Math.floor(next()*34);
    tctx.fillStyle="#101b14";tctx.fillRect(gx-3,gy+4,9,2);
    tctx.fillStyle="#3f5d3e";tctx.fillRect(gx,gy-4,3,9);tctx.fillRect(gx-5,gy,7,3);tctx.fillRect(gx+2,gy-2,6,3);
    tctx.fillStyle="#809468";tctx.fillRect(gx+1,gy-4,2,2);
   }else if(detail<.17){
    const fx=x+8+Math.floor(next()*44),fy=y+8+Math.floor(next()*44);
    tctx.fillStyle="#9c9a69";tctx.fillRect(fx,fy,2,2);tctx.fillStyle="#704b70";tctx.fillRect(fx+2,fy-2,2,2);
   }else if(detail<.25){
    const mx=x+8+Math.floor(next()*42),my=y+8+Math.floor(next()*42);
    tctx.fillStyle="#0d1913";tctx.fillRect(mx,my,12,6);tctx.fillStyle="#344834";tctx.fillRect(mx+2,my+1,8,4);
   }
  }else if(band===1&&!road){
   if(detail<.11){
    const rx=x+8+Math.floor(next()*35),ry=y+8+Math.floor(next()*35);
    tctx.fillStyle="#111821";tctx.fillRect(rx,ry,14,10);tctx.fillStyle="#414a55";tctx.fillRect(rx+1,ry+1,11,7);tctx.fillStyle="#65717d";tctx.fillRect(rx+2,ry+2,4,2);
   }else if(detail<.20){
    const cx=x+12+Math.floor(next()*34),cy2=y+10+Math.floor(next()*34);
    tctx.strokeStyle="#111722";tctx.lineWidth=2;tctx.beginPath();tctx.moveTo(cx,cy2);tctx.lineTo(cx+5,cy2+5);tctx.lineTo(cx+3,cy2+11);tctx.stroke();
   }else if(detail<.27){
    const px=x+10+Math.floor(next()*42),py=y+10+Math.floor(next()*42);
    tctx.fillStyle="#655b60";tctx.fillRect(px,py,4,3);tctx.fillStyle="#9a8586";tctx.fillRect(px+1,py,2,1);
   }
  }else if(band===2&&!road){
   if(detail<.10){
    const bx=x+8+Math.floor(next()*37),by=y+8+Math.floor(next()*37);
    tctx.fillStyle="#0b1620";tctx.fillRect(bx,by,18,12);tctx.fillStyle="#304555";tctx.fillRect(bx+1,by+1,15,9);tctx.fillStyle="#648397";tctx.fillRect(bx+3,by+2,5,1);tctx.fillRect(bx+3,by+5,10,1);
   }else if(detail<.18){
    const cx=x+10+Math.floor(next()*42),cy2=y+10+Math.floor(next()*42);
    tctx.fillStyle="#3b5261";tctx.fillRect(cx,cy2,8,5);tctx.fillStyle="#182837";tctx.fillRect(cx+1,cy2+1,6,3);
    tctx.fillStyle="#93aab2";tctx.fillRect(cx+2,cy2+1,1,1);tctx.fillRect(cx+5,cy2+1,1,1);
   }else if(detail<.25){
    const px=x+10+Math.floor(next()*40),py=y+10+Math.floor(next()*40);
    tctx.fillStyle="#526b79";tctx.fillRect(px,py,2,2);tctx.fillRect(px+5,py+3,2,2);
   }
  }
  if(road&&next()<.18){
   const px=x+12+Math.floor(next()*34),py=y+12+Math.floor(next()*34);
   tctx.fillStyle=band===0?"#454744":band===1?"#4a484b":"#42494c";
   tctx.fillRect(px,py,10+Math.floor(next()*8),2);
  }
 }
 // Story props use primitive pixel shapes; no full-screen image backgrounds are used.
 if(storyTheme){
  const cx=WORLD_W*.5,cy=WORLD_H*.5;tctx.save();
  if(storyTheme==="outbreak"){
   for(const [x,y] of [[cx-286,cy-210],[cx+292,cy+198]]){tctx.fillStyle="#151b20";tctx.fillRect(x-22,y-8,44,16);tctx.fillStyle="#59636a";tctx.fillRect(x-19,y-7,38,11);tctx.fillStyle="#c64c45";tctx.fillRect(x-15,y-7,7,4);tctx.fillRect(x+7,y-7,7,4);tctx.fillStyle="#d1b17a";tctx.fillRect(x-18,y+4,36,2)}
  }else if(storyTheme==="maruti"){
   for(const [x,y] of [[cx+272,cy-188],[cx-280,cy+204]]){tctx.fillStyle="#171715";tctx.fillRect(x-40,y+8,80,16);tctx.fillStyle="#765036";tctx.fillRect(x-38,y-1,76,12);tctx.fillStyle="#a7784b";tctx.fillRect(x-38,y-7,76,6);tctx.fillStyle="#c48a4b";for(let j=-30;j<=30;j+=15)tctx.fillRect(x+j,y-7,4,22);tctx.fillStyle="#df913f";tctx.fillRect(x+12,y-48,3,42);tctx.fillRect(x+15,y-46,21,10);tctx.fillStyle="#f3c16d";tctx.fillRect(x+18,y-43,13,3)}
   tctx.fillStyle="#44352a";tctx.fillRect(cx-330,cy-32,34,28);tctx.fillStyle="#8b6847";tctx.fillRect(cx-327,cy-36,28,6);tctx.fillStyle="#674c36";tctx.fillRect(cx-323,cy-29,5,22);tctx.fillRect(cx-311,cy-29,5,22);
  }else if(storyTheme==="ark"){
   for(const [x,y] of [[cx-300,cy-190],[cx+300,cy+190]]){tctx.fillStyle="#10191a";tctx.fillRect(x-34,y-9,68,18);tctx.fillStyle="#43504e";tctx.fillRect(x-32,y-6,64,12);tctx.fillStyle="#6f8580";tctx.fillRect(x-26,y-4,52,2);tctx.fillStyle="#1d2828";tctx.fillRect(x-22,y+3,44,3);tctx.fillStyle="#787e77";tctx.fillRect(x-39,y-14,8,4);tctx.fillRect(x+31,y-14,8,4)}
  }else if(storyTheme==="nitro"){
   for(const [x,y] of [[cx-286,cy-188],[cx+292,cy+194]]){tctx.fillStyle="#111820";tctx.fillRect(x-32,y-17,64,38);tctx.fillStyle="#526575";tctx.fillRect(x-29,y-14,58,32);tctx.fillStyle="#283947";tctx.fillRect(x-25,y-10,50,22);tctx.fillStyle="#a3c7d8";tctx.fillRect(x-22,y-8,12,3);tctx.fillStyle="#d69c4d";tctx.fillRect(x+14,y-10,7,4);tctx.fillStyle="#18242d";tctx.fillRect(x-24,y+14,48,4);tctx.strokeStyle="#71a6c5";tctx.lineWidth=2;tctx.beginPath();tctx.moveTo(x+28,y+18);tctx.lineTo(x+48,y+30);tctx.lineTo(x+58,y+25);tctx.stroke()}
   tctx.fillStyle="#7e9dae";tctx.fillRect(cx+214,cy-210,4,34);tctx.fillStyle="#d7b36b";tctx.fillRect(cx+218,cy-207,12,6);
  }
  tctx.restore();
 }
 // A worn cross-path and a faint outer boundary are static and low-contrast.
 tctx.fillStyle="#b7a77b0c";tctx.fillRect(0,WORLD_H/2-1,WORLD_W,2);
 tctx.strokeStyle="#aebed018";tctx.lineWidth=3;tctx.strokeRect(2,2,WORLD_W-4,WORLD_H-4);
}
function drawTerrain(){
 const stepX=W*.5,stepY=H*.5;
 const originX=Math.max(0,Math.floor(cameraX/stepX)*stepX-W*.25),originY=Math.max(0,Math.floor(cameraY/stepY)*stepY-H*.25);
 const patchW=Math.ceil(W*1.75),patchH=Math.ceil(H*1.75);
 const key=[originX,originY,W,H,WORLD_W,WORLD_H,mode,mode==="stage"?stageCampaign.stage:0,mode==="story"?(storyRun?.phase||"intro"):""].join(":");
 if(!terrainCache||terrainCacheKey!==key){
  const patch=document.createElement("canvas");patch.width=patchW;patch.height=patchH;
  const patchCtx=patch.getContext("2d");
  if(!patchCtx)return;
  drawTerrainPatch(patchCtx,originX,originY,patchW,patchH);
  terrainCache=patch;terrainCacheKey=key;
 }
 ctx.drawImage(terrainCache,originX,originY);
}

function draw(){
 ctx.fillStyle="#080d15";ctx.fillRect(0,0,W,H);
 const left=cameraX-100,right=cameraX+W+100,top=cameraY-100,bottom=cameraY+H+100;
 ctx.save();ctx.translate(-cameraX,-cameraY);
 drawTerrain();
 // Fields and attack zones.
 for(const f of fields){
  if(f.x+f.r<left||f.x-f.r>right||f.y+f.r<top||f.y-f.r>bottom)continue;
  const col=f.kind==="garden"?"#e5ca67":f.kind==="magma"?"#f07a3f":f.kind==="vine"?"#9fc878":f.kind==="static"?"#78dcff":f.kind==="timeSnare"?"#a899e8":f.kind==="voidRift"?"#9d76e8":"#a8dff4";
  ctx.fillStyle=col+"13";ctx.strokeStyle=col+"88";ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.rotation||elapsed);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.fillStyle=col+"a8";ctx.fillRect(Math.cos(a)*f.r*.82-2,Math.sin(a)*f.r*.82-2,4,4)}
  ctx.restore();
 }
 // Pickups.
 for(const g of gems){
  if(g.x<left||g.x>right||g.y<top||g.y>bottom)continue;
  const pulse=1+Math.sin(elapsed*5+g.phase)*.18;
  ctx.save();ctx.translate(g.x,g.y);ctx.rotate(Math.PI/4);
  ctx.fillStyle=g.type==="xp"?"#d65a83":"#ad79e8";ctx.fillRect(-4*pulse,-4*pulse,8*pulse,8*pulse);
  ctx.fillStyle="#fff1ed";ctx.fillRect(-1,-1,3,3);ctx.fillStyle="#ffffff66";ctx.fillRect(-3,-3,2,2);ctx.restore();
 }
 // Five field pickups: colored halo, dark casing, distinct pixel emblem.
 for(const item of stageItems){
  if(item.x<left||item.x>right||item.y<top||item.y>bottom)continue;
  const spec=STAGE_ITEM_TYPES[item.type],pulse=1+Math.sin(elapsed*4+item.phase)*.10,rare=item.type==="level5";
  ctx.save();ctx.translate(Math.round(item.x),Math.round(item.y));ctx.globalAlpha=rare?.28:.18;
  ctx.fillStyle=spec.color;ctx.beginPath();ctx.arc(0,0,(rare?25:19)*pulse,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  ctx.fillStyle="#080d18";ctx.fillRect(rare?-14:-10,rare?-14:-10,rare?28:20,rare?28:20);
  ctx.strokeStyle=spec.color;ctx.lineWidth=rare?3:2;ctx.strokeRect(rare?-13:-9,rare?-13:-9,rare?26:18,rare?26:18);
  ctx.fillStyle=spec.color;ctx.font=`bold ${rare?10:16}px system-ui`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(spec.icon,0,1);
  ctx.restore();
 }
 // Boss telegraph zones: a visible warning pulse before each special attack.
 for(const hazard of bossHazards){
  const progress=clamp(1-Math.max(0,hazard.delay)/1.2,0,1),alpha=hazard.triggered?.16:.13+progress*.20;
  ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=hazard.color;ctx.beginPath();ctx.arc(hazard.x,hazard.y,hazard.r,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.85;ctx.strokeStyle=hazard.color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(hazard.x,hazard.y,hazard.r*(1-progress*.24),0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 // Projectiles have a core and a small trail.
 for(const b of bullets){
  if(b.x<left||b.x>right||b.y<top||b.y>bottom)continue;
  const angle=Math.atan2(b.vy,b.vx);
  drawProjectileGlyph(b.x,b.y,b.r,b.color,b.shape,angle,1,b.phase||0);
 }
 // Enemy and boss bullets use distinct pixel glyphs, chosen by attack pattern.
 for(const shot of enemyShots){
  if(shot.x<left||shot.x>right||shot.y<top||shot.y>bottom)continue;
  const angle=Math.atan2(shot.vy,shot.vx);
  drawProjectileGlyph(shot.x,shot.y,shot.r,shot.color,shot.shape||"drop",angle,1,shot.phase||0);
 }
 // Temporary attack beams are drawn separately from projectile sprites.
 for(const beam of beamEffects){
  const alpha=Math.max(0,beam.life/beam.max);ctx.lineCap="round";
  ctx.globalAlpha=alpha*.20;ctx.strokeStyle=beam.color;ctx.lineWidth=beam.width*3.2;ctx.beginPath();ctx.moveTo(beam.x1,beam.y1);ctx.lineTo(beam.x2,beam.y2);ctx.stroke();
  ctx.globalAlpha=alpha*.58;ctx.strokeStyle=beam.color;ctx.lineWidth=beam.width*1.55;ctx.beginPath();ctx.moveTo(beam.x1,beam.y1);ctx.lineTo(beam.x2,beam.y2);ctx.stroke();
  ctx.globalAlpha=alpha;ctx.strokeStyle="#f4fbff";ctx.lineWidth=Math.max(1,beam.width*.48);ctx.beginPath();ctx.moveTo(beam.x1,beam.y1);ctx.lineTo(beam.x2,beam.y2);ctx.stroke();ctx.globalAlpha=1;
 }
 // Sort the existing enemy list in place; avoid building temporary arrays/closures every frame.
 enemies.sort((a,b)=>a.y-b.y);
 if(player){
  for(const e of enemies){if(e.y<=player.y&&e.x>left&&e.x<right&&e.y>top&&e.y<bottom)drawEnemy(e)}
  drawPixelPlayer();drawSummonFollowers();
  for(const e of enemies){if(e.y>player.y&&e.x>left&&e.x<right&&e.y>top&&e.y<bottom)drawEnemy(e)}
 }else{
  for(const e of enemies){if(e.x>left&&e.x<right&&e.y>top&&e.y<bottom)drawEnemy(e)}
 }
 // Character signature effects and ordinary ability VFX.
 drawLightningEffects();drawVfx();
 // Particles and floating text.
 for(const p of particles){
  if(p.x<left||p.x>right||p.y<top||p.y>bottom)continue;
  const a=clamp(p.life/p.max,0,1),x=Math.round(p.x),y=Math.round(p.y),sz=p.size;
  ctx.globalAlpha=a;ctx.fillStyle=p.color;ctx.fillRect(x,y,sz,sz);
  if(sz>=3){ctx.globalAlpha=a*.62;ctx.fillRect(x+sz*.38,y-1,Math.max(1,sz*.28),sz+2);ctx.fillRect(x-1,y+sz*.38,sz+2,Math.max(1,sz*.28))}
  ctx.globalAlpha=1;
 }
 for(const f of floats){ctx.globalAlpha=clamp(f.life/f.max,0,1);ctx.fillStyle=f.color;ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.fillText(f.text,f.x,f.y);ctx.globalAlpha=1}
 if(player&&upgrades.shield){
  ctx.strokeStyle="#8be4ff99";ctx.lineWidth=2;ctx.beginPath();ctx.arc(player.x,player.y,player.r+12+Math.sin(elapsed*5)*2,0,Math.PI*2);ctx.stroke();
 }
 ctx.restore();
 // Background art is static; only combat sprites and local ability VFX animate.
}

// ============================================================
// MODULE 04 / SYSTEM REGISTRY
// データと処理の境界。外部ファイルにせず、index.html内で独立管理。
const GAME_SYSTEMS=Object.freeze({
 camera:{get x(){return cameraX},get y(){return cameraY},worldWidth:()=>W*WORLD_CONFIG.columns,worldHeight:()=>H*WORLD_CONFIG.rows},
 character:{records:GAME_DATA.characters,draw:drawPixelPlayer},
 ability:{records:GAME_DATA.abilities,combos:GAME_DATA.combos,rank:rankOf,apply:applyAbility},
 enemy:{types:GAME_DATA.enemies,spawn:spawnEnemy,draw:drawEnemy},boss:{types:BOSS_TYPES,rewards:BOSS_REWARDS,spawn:spawnBoss},
 terrain:{config:GAME_DATA.world,draw:drawTerrain},
 audio:{play:sfx,initialize:initAudio}
});

function finish(win){
 if(state==="result")return;releaseAllInputs();state="result";loopToken++;window.BWSound?.playBgm?.(win?"victory":"defeat",{fade:1400});sfx(win?"final":"damage");
 if(mode==="stage"&&!win)resetStageCampaign();if(mode==="story")storyRun=null;levelChoiceLock=false;pendingAbilityChoices=0;
 show(ui.level,false);show(ui.bossReward,false);show(ui.settings,false);show($("layoutEditorBar"),false);show(ui.stageShop,false);show(ui.stageSelect,false);show($("bossHud"),false);show(ui.pause,false);show(ui.book,false);show(ui.enemyBook,false);show(ui.help,false);show($("titles"),false);show(ui.result);show(ui.joystick,false);show(ui.skill,false);show(ui.skillLabel,false);show(ui.mobileTip,false);show($("pauseBtn"),false);
 const time=mmss(elapsed),totalRanks=Object.values(abilityLevels).reduce((s,v)=>s+v,0),comboNames=COMBOS.filter(c=>activeCombos[c.id]).map(c=>c.name);
 lifetimeStats.runs++;lifetimeStats.kills+=killCount;lifetimeStats.bosses+=bossKillCount;
 lifetimeStats.bestSurvival=Math.max(lifetimeStats.bestSurvival,elapsed);
 if(mode==="survival"&&win)lifetimeStats.survivalClears++;
 lifetimeStats.evolutions+=Object.values(abilityLevels).filter(v=>v>=5).length;
 lifetimeStats.combos+=comboNames.length;
 lifetimeStats.highestLevel=Math.max(lifetimeStats.highestLevel||1,level);
 if(mode==="endless")lifetimeStats.endlessBest=Math.max(lifetimeStats.endlessBest||0,elapsed);
 if(win&&(window.currentDifficulty==="hard"||window.currentDifficulty==="nightmare"))lifetimeStats.hardClears=(lifetimeStats.hardClears||0)+1;
 if(win&&window.currentDifficulty==="nightmare")lifetimeStats.nightmareClears=(lifetimeStats.nightmareClears||0)+1;
 if(SUMMON_ABILITY_IDS.some(id=>(upgrades[id]||0)>0))lifetimeStats.summonRuns=(lifetimeStats.summonRuns||0)+1;
 if((upgrades.fusionSummonKing||0)>0)lifetimeStats.fusionRuns=(lifetimeStats.fusionRuns||0)+1;
 newTitlesThisRun=evaluateTitleUnlocks();persistMeta();updateProfile();
 const key=mode+"_"+selected,old=bestRecords[key]||{time:0,kills:0};
 if(mode!=="stage"){bestRecords[key]={time:Math.max(old.time,elapsed),kills:Math.max(old.kills,killCount)};try{localStorage.setItem("bw_survival_records_v09",JSON.stringify(bestRecords))}catch(e){}}
 $("resultTitle").textContent=mode==="stage"?(win?"STAGE CLEAR":"ALL STAGE DATA PURGED"):mode==="story"?(win?"STORY ROAD CLEAR":"STORY INTERRUPTED"):(win?"SURVIVAL COMPLETE":"RECORD TERMINATED");
 $("resultStats").innerHTML=`<div class="stats-grid">
 <div class="stat-box"><small>生存時間</small><b>${time}</b></div><div class="stat-box"><small>撃破数</small><b>${killCount}</b></div>
 <div class="stat-box"><small>到達レベル</small><b>${level}</b></div><div class="stat-box"><small>取得能力 / 合計ランク</small><b>${Object.values(abilityLevels).filter(v=>v>0).length} / ${totalRanks}</b></div>
 </div><div class="control-note">SPECIAL COMBO：${comboNames.length?comboNames.join(" ／ "):"未発動"}<br>ボス討伐：${bossKillCount} ／ 進化能力：${Object.values(abilityLevels).filter(v=>v>=5).length}<br>称号コレクション：${TITLE_DEFS.filter(t=>unlockedTitles[t.id]).length} / ${TITLE_DEFS.length}<br>装備称号：${equippedTitle()?equippedTitle().name:"なし"}<br>${mode==="stage"?(win?`STAGE CLEAR：${stageCampaign.stage}　｜　所持ポイント：${stageCampaign.points}　｜　解放：${stageCampaign.unlockedStage}/${STAGE_MAX}`:"STAGE CAMPAIGN：進行・ポイント・購入品をすべて消去"):`BEST RECORD：${mmss(bestRecords[key].time)} ／ ${bestRecords[key].kills} KILLS`}</div>${newTitlesThisRun.length?`<div class="title-unlock-result">✦ NEW TITLE UNLOCKED<br>${newTitlesThisRun.map(t=>`「${t.name}」`).join(" ／ ")}</div>`:""}`;
}
function startGameLoop(){
 if(state!=="playing")return;
 const token=++loopToken;
 last=performance.now();
 requestAnimationFrame(t=>loop(t,token));
}

let runtimeErrorShown=false;
function loop(now,token){
 if(token!==loopToken||state!=="playing")return;
 const dt=Math.min(.034,Math.max(0,(now-last)/1000||0));last=now;
 elapsed+=dt;shake=Math.max(0,shake-dt*18);flash=Math.max(0,flash-dt);
 diagnosticFrames++;
 try{tickCombat(dt)}catch(error){
  diagnosticErrors++;
  console.error("BLOODWORLD simulation recovery:",error);
  releaseAllInputs();
  if(!runtimeErrorShown){toast("処理エラーを検知。画面を復旧しています");runtimeErrorShown=true}
 }
 // Keep rendering independent from simulation/HUD failures so the player never vanishes silently.
 try{draw()}catch(error){
  diagnosticErrors++;
  console.error("BLOODWORLD render recovery:",error);
  if(!runtimeErrorShown){toast("描画エラーを検知しました");runtimeErrorShown=true}
 }
 if(state==="playing"&&token===loopToken)requestAnimationFrame(t=>loop(t,token));
}
function pauseGame(){
 if(state!=="playing")return;releaseAllInputs();state="paused";loopToken++;window.BWSound?.playBgm?.(preferredBgm==="auto"?"menu":preferredBgm,{fade:450});sfx("pause");
 $("pauseTime").textContent=mmss(elapsed);$("pauseKills").textContent=killCount;$("pauseLevel").textContent=level;$("pauseAbilities").textContent=Object.values(abilityLevels).filter(v=>v>0).length;
 show(ui.pause);show($("pauseBtn"),false);
}
function resumeGame(){if(state!=="paused")return;state="playing";window.BWSound?.playBgm?.(preferredBgm==="auto"?"battle":preferredBgm,{fade:700});sfx("resume");show(ui.pause,false);show($("pauseBtn"));startGameLoop()}
function toTitle(){releaseAllInputs();loopToken++;window.BWSound?.playBgm?.(preferredBgm==="auto"?"menu":preferredBgm,{fade:900});layoutEditActive=false;layoutDrag=null;storyRun=null;show($("storyDialogue"),false);show($("storyClear"),false);$("app").classList.remove("layout-editing");state="menu";player=null;show($("layoutEditorBar"),false);show(ui.menu);show(ui.stageSelect,false);show(ui.stageShop,false);show(ui.pause,false);show(ui.result,false);show(ui.level,false);show(ui.bossReward,false);show(ui.settings,false);show($("bossHud"),false);show(ui.book,false);show(ui.enemyBook,false);show(ui.help,false);show($("titles"),false);show($("gacha"),false);show($("deckScreen"),false);show($("equipmentScreen"),false);show(ui.hud,false);show(ui.peek,false);show(ui.combo,false);show(ui.joystick,false);show(ui.skill,false);show(ui.skillLabel,false);show(ui.mobileTip,false);show($("pauseBtn"),false);draw()}
$("startBtn").onclick=startGame;$("storyDialogueNext")?.addEventListener("click",advanceStoryDialogue);$("storyDialogue")?.addEventListener("click",e=>{if(e.target===$("storyDialogue"))advanceStoryDialogue()});$("storyClearTitleBtn")?.addEventListener("click",toTitle);$("pauseBtn").onclick=pauseGame;$("resumeBtn").onclick=resumeGame;$("quitBtn").onclick=toTitle;$("retryBtn").onclick=startGame;$("titleBtn").onclick=toTitle;
$("skillBtn").onclick=useSkill;$("abilityPeek").onclick=()=>openBook(true);
function syncSoundControls(){
 const values=window.BWSound?.getVolumes?.()||{master:.86,sfx:.95,bgm:.34,muted:soundMuted};
 const fields=[["soundMasterRange","soundMasterValue",values.master],["soundSfxRange","soundSfxValue",values.sfx],["soundBgmRange","soundBgmValue",values.bgm]];
 fields.forEach(([rangeId,valueId,value])=>{const r=$(rangeId),v=$(valueId);if(r)r.value=String(Math.round(value*100));if(v)v.textContent=`${Math.round(value*100)}%`});
 soundMuted=!!values.muted;const btn=$("soundBtn");if(btn){btn.textContent=soundMuted?"♫×":"♫";btn.setAttribute("aria-label",soundMuted?"効果音をオン":"効果音をオフ")}
 const stateLabel=$("soundConsoleState");if(stateLabel)stateLabel.textContent=soundMuted?"MUTED / 消音中":"AUDIO SYSTEM ONLINE / 音響有効";const muteConsole=$("soundMuteConsoleBtn");if(muteConsole)muteConsole.textContent=soundMuted?"音声をオンにする":"ミュートにする";
}
function setSoundVolumeFromControl(channel,rangeId){const value=Number($(rangeId)?.value||0)/100;window.BWSound?.setVolume?.(channel,value);syncSoundControls()}
function updateSoundAssetStatus(message){const el=$("soundAssetStatus");if(el&&message)el.textContent=message}
$("soundPreloadBtn")?.addEventListener("click",async()=>{
 initAudio();const btn=$("soundPreloadBtn");if(btn)btn.disabled=true;
 updateSoundAssetStatus("音源を読み込んでいます…通信環境によって少し時間がかかります。");
 try{
  const result=await window.BWSound?.preloadAll?.();
  if(result)updateSoundAssetStatus(`音源読み込み完了：${result.loaded}/${result.total}種類${result.failed?`（失敗 ${result.failed}）`:"／すべて正常"}`);
  else updateSoundAssetStatus("音声エンジンを利用できません。この端末では効果音なしでプレイできます。");
 }catch(error){console.warn("Audio preload did not complete:",error);updateSoundAssetStatus("一部の音源を読み込めませんでした。通信を確認して再試行してください。");}
 finally{if(btn)btn.disabled=false;}
});
$("soundMuteConsoleBtn")?.addEventListener("click",()=>{initAudio();soundMuted=window.BWSound?.toggleMute?.()??!soundMuted;syncSoundControls();if(!soundMuted)sfx("ui")});
$("soundResetBtn")?.addEventListener("click",()=>{window.BWSound?.resetVolumes?.();syncSoundControls();updateSoundAssetStatus("音量を標準設定に戻しました。");sfx("ui")});
function exportGameBackup(){
 try{
  const backup=window.BWSaveManager.createBackup();window.BWSaveManager.downloadBackup(backup);
  const status=$("saveDataStatus");if(status)status.textContent=`バックアップを書き出しました（${Object.keys(backup.entries).length}項目）。`;sfx("item");
 }catch(error){const status=$("saveDataStatus");if(status)status.textContent=`書き出しに失敗しました：${error.message||"保存領域を確認してください"}`;}
}
function importGameBackup(file){
 const status=$("saveDataStatus");if(!file)return;
 const reader=new FileReader();reader.onload=()=>{
  try{
   const raw=String(reader.result||""),validation=window.BWSaveManager.validateBackup(raw);
   if(!validation.ok)throw new Error(validation.error);
   if(!confirm(`バックアップの${validation.pairs.length}項目を現在のセーブデータへ反映します。現在の同名データは上書きされます。続行しますか？`))return;
   const restored=window.BWSaveManager.restoreBackup(raw);
   if(status)status.textContent=`${restored}項目を復元しました。ゲームを再読み込みします。`;
   setTimeout(()=>location.reload(),650);
  }catch(error){if(status)status.textContent=`読み込みできませんでした：${error.message||"バックアップを確認してください"}`;}
 };
 reader.onerror=()=>{if(status)status.textContent="ファイルを読み込めませんでした。"};reader.readAsText(file);
}
$("saveExportBtn")?.addEventListener("click",exportGameBackup);
$("saveImportBtn")?.addEventListener("click",()=>$("saveImportFile")?.click());
$("saveImportFile")?.addEventListener("change",e=>{importGameBackup(e.target.files?.[0]);e.target.value=""});
$("soundMasterRange")?.addEventListener("input",()=>setSoundVolumeFromControl("master","soundMasterRange"));
$("soundSfxRange")?.addEventListener("input",()=>setSoundVolumeFromControl("sfx","soundSfxRange"));
$("soundBgmRange")?.addEventListener("input",()=>setSoundVolumeFromControl("bgm","soundBgmRange"));
$("soundPreviewUi")?.addEventListener("click",()=>{initAudio();window.BWSound?.play?.("ui");});
$("soundPreviewCombat")?.addEventListener("click",()=>{initAudio();window.BWSound?.play?.("skillLightning");window.BWSound?.play?.("combat-hit",{delay:.16,volume:.9});});
$("soundPreviewCasino")?.addEventListener("click",()=>{initAudio();window.BWSound?.play?.("slot-jackpot");});
$("soundPreviewBgm")?.addEventListener("click",()=>{initAudio();applyBgmPreference($("soundBgmPreviewSelect")?.value||"auto")});
$("collectionBgmApplyBtn")?.addEventListener("click",()=>{initAudio();applyBgmPreference($("collectionBgmSelect")?.value||"auto")});
["soundBgmPreviewSelect","collectionBgmSelect"].forEach(id=>$(id)?.addEventListener("change",()=>{const value=$(id).value,other=$(id==="soundBgmPreviewSelect"?"collectionBgmSelect":"soundBgmPreviewSelect");if(other)other.value=value}));
syncBgmPreferenceControls();
$("soundBtn").onclick=()=>{initAudio();soundMuted=window.BWSound?.toggleMute?.()??!soundMuted;syncSoundControls();if(!soundMuted)sfx("ui")};
// Start menu ambience only after the first deliberate user gesture (browser autoplay policy).
document.addEventListener("pointerdown",()=>{if(state==="menu"){initAudio();window.BWSound?.playBgm?.(preferredBgm==="auto"?"menu":preferredBgm,{fade:1100})}},{once:true,capture:true});
syncSoundControls();

const joyEl=$("joystick"),stick=$("stick");
function setJoy(e){
 const r=joyEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
 const dx=e.clientX-cx,dy=e.clientY-cy,max=Math.max(1,r.width*.34),len=Math.hypot(dx,dy),scale=Math.min(1,max/(len||1));
 joy.x=Math.abs(dx*scale/max)<.07?0:dx*scale/max;joy.y=Math.abs(dy*scale/max)<.07?0:dy*scale/max;
 stick.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;inputLastActive=performance.now();
}
function endJoy(e){if(!joyActive)return;if(e&&pointerId!==null&&e.pointerId!==undefined&&e.pointerId!==pointerId)return;releaseAllInputs()}
joyEl.addEventListener("pointerdown",e=>{
 if(state!=="playing"||joyActive)return;
 e.preventDefault();joyActive=true;pointerId=e.pointerId;
 try{joyEl.setPointerCapture(e.pointerId)}catch(err){console.warn("Pointer capture unavailable",err)}
 setJoy(e);
},{passive:false});
joyEl.addEventListener("pointermove",e=>{if(joyActive&&e.pointerId===pointerId){e.preventDefault();setJoy(e)}},{passive:false});
joyEl.addEventListener("pointerup",endJoy);joyEl.addEventListener("pointercancel",endJoy);joyEl.addEventListener("lostpointercapture",endJoy);
window.addEventListener("pointerup",e=>{if(joyActive&&e.pointerId===pointerId)endJoy(e)},{passive:true});
window.addEventListener("pointercancel",endJoy,{passive:true});
window.addEventListener("blur",releaseAllInputs);
document.addEventListener("visibilitychange",()=>{if(document.hidden)releaseAllInputs()});
const keyMap={ArrowLeft:"left",a:"left",A:"left",ArrowRight:"right",d:"right",D:"right",ArrowUp:"up",w:"up",W:"up",ArrowDown:"down",s:"down",S:"down"};
window.addEventListener("keydown",e=>{
 if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();
 keys[keyMap[e.key]||e.key]=true;
 if((e.key===" "||e.code==="Space")&&state==="playing"&&!e.repeat)useSkill();
 if(e.key==="Escape"){
  if(layoutEditActive){finishControlLayoutEdit();return}
  if(state==="playing"){pauseGame();return}
  if(!ui.settings.classList.contains("hidden")){$("settingsClose").click();return}
  if(!$("commandPanel").classList.contains("hidden")){$("commandCloseBtn").click();return}
  if(!ui.book.classList.contains("hidden")){$("bookClose").click();return}
  if(!ui.enemyBook.classList.contains("hidden")){$("enemyBookClose").click();return}
  if(!ui.help.classList.contains("hidden")){$("helpClose").click();return}
  if(!$("titles").classList.contains("hidden")){$("titlesClose").click();return}
  if(state==="paused"&&!ui.pause.classList.contains("hidden"))resumeGame();
 }
});
window.addEventListener("keyup",e=>{keys[keyMap[e.key]||e.key]=false});
$("abilityPeek").addEventListener("contextmenu",e=>e.preventDefault());
applyControlSettings();applyGameplaySettings();resize();updateProfile();draw();
window.BW_DIAGNOSTICS={
 version:"0.45",getAbilityEffectAuditForTest:()=>({gacha:ABILITIES.filter(a=>a.uniqueEffect).map(a=>({id:a.id,signature:a.uniqueEffect.signature,desc:a.desc})),fusion:COMBOS.filter(c=>c.generated).map(c=>({id:c.id,signature:`${c.effectType}|${c.fusionTrait}`,desc:c.desc})),fusionTraits:[...new Set(COMBOS.map(c=>c.fusionTrait).filter(Boolean))],legacy:COMBOS.filter(c=>!c.generated&&c.fusionTrait).map(c=>({id:c.id,signature:`legacy|${c.id}|${c.fusionTrait}`,desc:c.desc}))}),triggerUniqueGachaAbilityForTest:id=>{const a=ABILITIES.find(x=>x.id===id);if(!a||!a.uniqueEffect||!player)return false;const t=uniqueGachaTarget(a.uniqueEffect.target);return t?executeUniqueGachaAbility(a,Math.max(1,rankOf(id)||1),t):false},getState:()=>({state,mode,levelChoiceLock,pendingAbilityChoices,deckValid:deckAbilityIds.length===100,deckCount:deckAbilityIds.length,enemyGraceTimer,gachaState:{coins:coinBalance,casinoTickets:casinoTicketBalance,casinoCoins:casinoCoinBalance,owned:ownedCommonAbilityIds.size,deck:deckAbilityIds.length,equipment:equipmentInventory.length,equipped:Object.values(equippedEquipmentByCharacter).flat().filter(Boolean).length,equippedByCharacter:Object.fromEntries(Object.entries(equippedEquipmentByCharacter).map(([k,v])=>[k,[...v]])),gachaPool:ABILITIES.filter(a=>a.gachaLocked).length},visibleGameplayControls:["joystick","skillBtn","skillLabel","abilityPeek","pauseBtn","mobileTip"].filter(id=>!$(id)?.classList.contains("hidden")),settingsVisible:!ui.settings.classList.contains("hidden"),abilityBookVisible:!ui.book.classList.contains("hidden"),controlSettings:{joystickSize:controlSettings.joystickSize,positions:{...controlSettings.positions}},difficulty:window.currentDifficulty,difficultyConfig:getDifficultyConfig(),titleTierCounts:Object.fromEntries(TITLE_TIER_DEFS.filter(t=>t.id!=="all").map(t=>[t.id,TITLE_DEFS.filter(x=>x.tier===t.id).length])),stageLevelResetsToOne:mode==="stage",summonRarity:{owned:SUMMON_ABILITY_IDS.filter(id=>rankOf(id)>0),normalAbilityWeight:1,firstSummonWeight:.01,nextSummonWeight:2.6,ratioBeforeFirst:100,boostAfterFirst:2.6},summons:summonEntities.map(e=>({id:e.summonId,rank:e.rank,temporary:!!e.temporary,targetIndex:enemies.indexOf(e.targetEnemyRef),targetType:e.targetEnemyRef?.type||null,targetIsBoss:!!e.targetEnemyRef?.boss,x:e.x,y:e.y})),evolvedSpriteLoaded:!!(summonEvolvedSpriteAtlas.complete&&summonEvolvedSpriteAtlas.naturalWidth>0),fusionSummonCinematicPlayed,consumedFusionIngredients:[...consumedAbilityIdsThisRun],projectileShapes:[...new Set([...bullets.map(b=>b.shape),...enemyShots.map(b=>b.shape)].filter(Boolean))],enemyCodex:{discovered:Object.keys(discoveredEnemyIds).filter(id=>discoveredEnemyIds[id]),discoveredCount:Object.keys(discoveredEnemyIds).filter(id=>discoveredEnemyIds[id]).length,total:ENEMY_TYPES?Object.keys(ENEMY_TYPES).length+BOSS_TYPES.length+2:0},abilityState:{total:ABILITIES.length,owned:Object.keys(abilityLevels).filter(id=>abilityLevels[id]>0),ownedCount:Object.keys(abilityLevels).filter(id=>abilityLevels[id]>0).length,upgradeCount:Object.keys(upgrades).filter(id=>Number(upgrades[id])>0).length,comboCount:Object.keys(activeCombos).filter(id=>activeCombos[id]).length},playerStats:player?{damage:player.damage,speed:player.speed,rate:player.rate,maxHp:player.maxHp,maxBlood:player.maxBlood}:null,rareLevelItem:{chancePerSpawn:.0038,averageSpawnInterval:20.5,approxChanceInOneHour:1-Math.pow(1-.0038,Math.floor((3600-8)/20.5)),spawned:rareLevelItemSpawned},stageCampaign:{...stageCampaign,inventory:[...stageCampaign.inventory],bought:[...stageCampaign.bought]},story:{...storyProgress,run:storyRun?{...storyRun}:null,noAddsDuringBoss:!!storyRun&&["maruti","nitro"].includes(storyRun.phase)?enemies.filter(e=>!e.boss&&!e.dead).length===0:null},stageBossSpawned,stageShopItems:STAGE_SHOP_ITEMS.map(x=>x.id),stageShopItemEffects:STAGE_SHOP_ITEMS.map(x=>({id:x.id,cost:x.cost,desc:x.desc})),player:player?{x:player.x,y:player.y,hp:player.hp}:null,enemies:enemies.length,enemyShots:enemyShots.length,enemyTypesUnlocked:getUnlockedEnemyTypes().map(e=>e.id),endlessLevelUnlocks:mode==="endless"?Object.values(ENEMY_TYPES).map(def=>({id:def.id,requiredLevel:def.unlockStage?9+(def.unlockStage-1)*4:(def.unlockLevel||1)})):null,stage1RangedExcluded:mode==="stage"&&stageCampaign.stage===1?getUnlockedEnemyTypes().every(e=>e.behavior!=="ranged"):null,enemyTypeCounts:enemies.reduce((o,e)=>(o[e.type]=(o[e.type]||0)+1,o),{}),endlessEnemyTier:getEnemyScaling().tier,enemyScaling:getEnemyScaling(),enemyAttackCap:50,enemyAttackAtCurrentTime:enemyAttackDamage(34,1),enemyXpDrops:enemies.map(e=>({type:e.type,xp:e.xpValue,hp:e.maxHp})),pendingAbilityChoices,bossNextAt,bossSpawnCount,activeBoss:enemies.find(e=>e.boss&&!e.dead)?{id:enemies.find(e=>e.boss&&!e.dead).bossId,hp:enemies.find(e=>e.boss&&!e.dead).hp,maxHp:enemies.find(e=>e.boss&&!e.dead).maxHp,damage:enemies.find(e=>e.boss&&!e.dead).damage,damageMultiplier:enemies.find(e=>e.boss&&!e.dead).storyDamageMultiplier||1,actions:enemies.find(e=>e.boss&&!e.dead).bossActions.map(a=>a.id)}:null,bossRewardsOwned:{...bossRewardOwned},spawnBatch:mode==="endless"?Math.min(3,1+Math.floor(elapsed/300)):mode==="stage"?(stageCampaign.stage===1?Math.min(3,1+Math.floor(elapsed/300)):Math.min(5,1+Math.floor(elapsed/240)+Math.floor((stageCampaign.stage-1)/3))):Math.min(4,1+Math.floor(elapsed/180)),spawnInterval:(mode==="endless"?Math.max(.62,1.12-elapsed*.00020):mode==="stage"?(stageCampaign.stage===1?Math.max(.58,.98-elapsed*.00040):Math.max(.72,1.42-elapsed*.00075-(stageCampaign.stage-1)*.035)):Math.max(.30,1.05-elapsed*.00060))*getDifficultyConfig().spawnInterval,stageBossAt:STAGE_BOSS_AT,bossTypeCount:BOSS_TYPES.length,bossActionCounts:BOSS_TYPES.map(b=>({id:b.id,count:b.actions.length})),unlockedStage:stageCampaign.unlockedStage,bullets:bullets.length,particles:particles.length,vfx:vfx.length,terrainCacheBuilt:!!terrainCache,level,xp,xpNeed,xpNeedNextLevel:xpRequirementForLevel(level+1),elapsed,bossKillCount,evolvedAbilities:Object.keys(abilityLevels).filter(id=>abilityLevels[id]>=5),lifetimeStats:{...lifetimeStats},unlockedTitles:Object.keys(unlockedTitles).filter(id=>unlockedTitles[id]),frames:diagnosticFrames,errors:diagnosticErrors,rate:player?player.rate:null,attackTimer,upgradeStats:{multishot:upgrades.multishot||0,magnet:upgrades.magnet||0},abilities:ABILITIES.length,common:ABILITIES.filter(a=>a.owner==="all"&&!a.id.startsWith("fusion_")).length,combos:COMBOS.length,generatedCombos:COMBOS.filter(c=>c.generated).length,bookPageSize:BOOK_PAGE_SIZE,deckPageSize:DECK_PAGE_SIZE,elementalPower:Object.fromEntries(Object.keys(elementalProcTimers).map(k=>[k,upgrades[`elem_${k}`]||0])),fusionGlobalTimer,elementalGlobalProcTimer}),
 selectDifficultyForTest:d=>{if(DIFFICULTY_PRESETS[d])window.currentDifficulty=d;return getDifficultyConfig()},getDifficultyConfigForTest:()=>getDifficultyConfig(),assignSummonTargetsForTest:()=>{const map=assignSummonTargets(summonEntities);return summonEntities.map(e=>({id:e.summonId,targetIndex:enemies.indexOf(map.get(e)),targetType:map.get(e)?.type||null,boss:!!map.get(e)?.boss}))},tickSummonsForTest:()=>{tickSummons(1/30);return summonEntities.map(e=>({id:e.summonId,targetIndex:enemies.indexOf(e.targetEnemyRef),targetType:e.targetEnemyRef?.type||null,x:e.x,y:e.y}))},selectModeForTest:m=>{mode=m;updateProfile();return mode},failRunForTest:()=>finish(false),openStageShopForTest:()=>{stageCampaign={stage:2,cleared:1,points:1,inventory:[],bought:[],shopOpen:true,carry:null};saveStageCampaign();openStageShop();return stageCampaign},buyStageItemForTest:id=>buyStageItem(id),start:()=>startGame(),openStageSelectForTest:()=>{mode="stage";openStageSelect();return document.querySelectorAll("#stageSelectList .stage-select-card:not(:disabled)").length},selectStageForTest:n=>selectStage(n),move:(x,y)=>{joy.x=clamp(x,-1,1);joy.y=clamp(y,-1,1)},pause:()=>pauseGame(),resume:()=>resumeGame(),choose:()=>{const b=document.querySelector(".upgrade-card");if(b)b.click()},forceLevelUp:()=>{if(state==="playing"){xp=xpNeed;levelUp()}return {state,levelChoiceLock,pendingAbilityChoices}},resolveAllLevelChoicesForTest:()=>{let guard=8;while(state==="level"&&guard-->0){const b=document.querySelector(".upgrade-card");if(!b)break;b.click()}return {state,levelChoiceLock,pendingAbilityChoices,controlsVisible:["joystick","skillBtn","pauseBtn"].every(id=>!$(id).classList.contains("hidden"))}},spawnStress:()=>{for(let i=0;i<500;i++)spawnEnemy();return enemies.length},setLevelForTest:n=>{level=Math.max(1,Math.floor(n));xpNeed=xpRequirementForLevel(level+1);return getUnlockedEnemyTypes().map(e=>e.id)},setStageForTest:n=>{mode="stage";stageCampaign={...stageCampaign,stage:Math.max(1,Math.min(10,Math.floor(n))),unlockedStage:10,shopOpen:false,inventory:[],bought:[],character:selected};if(!player)startSelectedStage();else{stage=stageCampaign.stage;elapsed=0;bossNextAt=STAGE_BOSS_AT;stageBossSpawned=false;enemies=[]}return stageCampaign.stage},setElapsedForTest:n=>{elapsed=Math.max(0,n);return getEnemyScaling()},clearEnemiesForTest:()=>{enemies=[];enemyShots=[];return true},clearGemsForTest:()=>{gems=[];return true},spawnEnemyTypeForTest:id=>{const e=spawnEnemy(false,id);if(e&&player){e.x=player.x+200;e.y=player.y;e.shotCooldown=.05;e.dashCooldown=.05;e.healCooldown=.05}return e?{type:e.type,xp:e.xpValue,hp:e.maxHp}:null},forceBossForTest:()=>spawnBoss()?true:false,forceStageBossTimerForTest:()=>{elapsed=STAGE_BOSS_AT;return {elapsed,bossAt:STAGE_BOSS_AT}},completeStageForTest:()=>{completeStage(null);return {state,stageCampaign:{...stageCampaign}}},damageBossForTest:v=>{const b=enemies.find(e=>e.boss&&!e.dead);if(!b)return false;hurtEnemy(b,Math.max(1,v||b.hp+1),"test");return true},triggerBossActionForTest:id=>{const b=enemies.find(e=>e.boss&&!e.dead);if(!b)return false;const action=b.bossActions.find(a=>a.id===id);if(!action)return false;const dx=player.x-b.x,dy=player.y-b.y,d=Math.hypot(dx,dy)||1;updateBossAction(b,action,dx,dy,d,dx/d,dy/d);return {id,shots:enemyShots.length,hazards:bossHazards.length,minions:enemies.filter(e=>!e.boss).length,dash:b.bossDashTime||0,gravity:b.gravityTime||0,hp:b.hp}},setXpForTest:v=>{xp=Math.max(0,v);return xp},getXpNeedForTest:()=>xpNeed,getXpRequirementForLevelForTest:n=>xpRequirementForLevel(n),getEnemyScalingForTest:()=>getEnemyScaling(),getEligibleAbilityIdsForTest:()=>eligibleAbilities().map(a=>a.id),getConsumedFusionIngredientsForTest:()=>[...consumedAbilityIdsThisRun],getAbilityWeightsForTest:()=>Object.fromEntries(eligibleAbilities().map(a=>[a.id,abilityChoiceWeight(a)])),getSummonAbilityIdsForTest:()=>[...SUMMON_ABILITY_IDS],getEnemyAttackDamageForTest:(base=34,hard=1)=>enemyAttackDamage(base,hard),getUnlockedEnemyTypesForTest:()=>getUnlockedEnemyTypes().map(e=>e.id),renderCodexSpriteForTest:id=>{const r=getEnemyCodexRecord(id);return r?renderEnemyCodexSprite(r):null},spawnTypesForTest:()=>{const before=enemies.length;for(const d of getUnlockedEnemyTypes()){if(enemies.length<SIM_LIMITS.enemies){const e=spawnEnemy(false,d.id);if(e)e._testSpawn=true}}return enemies.slice(before).map(e=>e.type)},defeatEnemyForTest:id=>{const e=spawnEnemy(false,id);if(!e)return false;hurtEnemy(e,e.hp+100000,"test");return {id:e.type,discovered:!!discoveredEnemyIds[e.type],count:Object.keys(discoveredEnemyIds).filter(k=>discoveredEnemyIds[k]).length}},unlockEnemyForTest:id=>unlockEnemyCodex(id),openEnemyCodexForTest:()=>openEnemyCodex(false),triggerAbilityVfxForTest:id=>{abilityLevels[id]=Math.max(1,abilityLevels[id]||0);return activateAbilityVfx(id,player?.x||W/2,player?.y||H/2,0,1.25)},triggerComboVfxForTest:id=>{activeCombos[id]=true;return triggerComboVfx(id,player?.x||W/2,player?.y||H/2)},getBulletStyleTableForTest:()=>({player:{...PLAYER_PROJECTILE_STYLES},boss:{...BOSS_BULLET_SHAPES}}),getAbilityVfxCountForTest:()=>vfx.length,getFusionTraitStateForTest:()=>({wardHp:player?.wardHp||0,counterPulseUntil:player?.counterPulseUntil||0,bloodCostDiscountUntil:player?.bloodCostDiscountUntil||0,lootLuckUntil:player?.lootLuckUntil||0,afterimageUntil:player?.afterimageUntil||0,trapLineFields:fields.filter(f=>f.kind==="trapLine").length,emberFields:fields.filter(f=>f.kind==="emberField").length}),grantAbilityForTest:id=>{const a=ABILITIES.find(x=>x.id===id);if(!a)return false;applyAbility(a);return {id,rank:rankOf(id),ownedCount:Object.keys(abilityLevels).filter(k=>abilityLevels[k]>0).length}},collectRareLevelItemForTest:()=>{if(!player)return false;rareLevelItemSpawned=true;const before={level,xp,xpNeed};collectStageItem({type:"level5"});return {before,after:{level,xp,xpNeed},xpAdded:xp-before.xp}},triggerBossActionForTest:id=>{const b=enemies.find(e=>e.boss&&!e.dead);if(!b)return false;const action=b.bossActions.find(a=>a.id===id);if(!action)return false;const dx=player.x-b.x,dy=player.y-b.y,d=Math.hypot(dx,dy)||1;updateBossAction(b,action,dx,dy,d,dx/d,dy/d);return {id,shots:enemyShots.length,hazards:bossHazards.length,minions:enemies.filter(e=>!e.boss).length,dash:b.bossDashTime||0,gravity:b.gravityTime||0,hp:b.hp}},getControlSettingsForTest:()=>JSON.parse(JSON.stringify(controlSettings)),openAbilityBookForTest:()=>openBook(true),closeAbilityBookForTest:()=>$("bookClose").click(),getEnemyGraceTimerForTest:()=>enemyGraceTimer,getEnemyAIForTest:()=>enemies.filter(e=>!e.dead).map(e=>({type:e.type,behavior:e.behavior,threat:e.threat,dashCharge:e.dashCharge||0,dashTime:e.dashTime||0,aimWindup:e.aimWindup||0,flankDir:e.flankDir||0,healCooldown:e.healCooldown||0})),getGachaStateForTest:()=>({coins:coinBalance,casinoTickets:casinoTicketBalance,casinoCoins:casinoCoinBalance,ownedAbilities:ownedCommonAbilityIds.size,deck:[...deckAbilityIds],equipment:[...equipmentInventory],equippedByCharacter:Object.fromEntries(Object.entries(equippedEquipmentByCharacter).map(([k,v])=>[k,[...v]])),gachaAbilities:ABILITIES.filter(a=>a.gachaLocked).length,addedGachaAbilities:ABILITIES.filter(a=>a.id.startsWith("bonus_")).length,equipmentRate:EQUIPMENT_DROP_RATE,pityCount:gachaPityCount,equipmentTickets, equipmentLevels:{...equipmentLevels},coinBoost:getActiveCoinBoost(),busy:gachaBusy}),grantCoinsForTest:n=>{grantCoins(n);return coinBalance},setCoinBalanceForTest:n=>{coinBalance=Math.max(0,Math.floor(Number(n)||0));persistGachaMeta();updateCoinDisplays();return coinBalance},setCasinoBalancesForTest:(tickets,casinoCoins=0)=>{casinoTicketBalance=casinoAmount(tickets);casinoCoinBalance=casinoAmount(casinoCoins);persistGachaMeta();updateCoinDisplays();return {tickets:casinoTicketBalance,casinoCoins:casinoCoinBalance}},exchangeCoinsForTicketsForTest:n=>exchangeCoinsForCasinoTickets(n),exchangeTicketsForCasinoCoinsForTest:n=>exchangeCasinoTicketsForCoins(n),exchangeCasinoCoinsForNormalCoinsForTest:n=>exchangeCasinoCoinsForNormalCoins(n),setPityCountForTest:n=>{gachaPityCount=Math.max(0,Math.min(999,Math.floor(Number(n)||0)));persistGachaMeta();return gachaPityCount},getEquipmentCatalogForTest:()=>EQUIPMENT_CATALOG.map(x=>({id:x.id,name:x.name,rarity:x.rarity,effects:{...x.effects}})),getEquipmentLevelForTest:id=>getEquipmentLevel(id),grantEquipmentForTest:id=>{const item=EQUIPMENT_CATALOG.find(x=>x.id===id);if(!item)return false;const r=grantEquipmentItem(item);persistGachaMeta();return {id:item.id,type:r.type,level:r.level,rarity:r.rarity}},getGameplaySettingsForTest:()=>({...gameplaySettings}),getAutoSkillStatusForTest:()=>({enabled:gameplaySettings.autoSkill,skillTimer,blood:player?.blood??null,skillCost:player?CHARACTERS[selected].skillCost:null}),pullGachaForTest:()=>{const r=pullGachaOne();persistGachaMeta();return {type:r.type,kind:r.kind,rarity:r.rarity,name:r.item?.name,coins:r.coins||0,guaranteed:!!r.guaranteed,level:r.level,pityCount:gachaPityCount}},toggleDeckForTest:id=>{if(deckAbilityIds.includes(id))deckAbilityIds=deckAbilityIds.filter(x=>x!==id);else if(ownedCommonAbilityIds.has(id)&&deckAbilityIds.length<100)deckAbilityIds.push(id);persistGachaMeta();return deckAbilityIds.length},equipForTest:(id,slot=0,char=selected)=>{if(!equipmentInventory.includes(id)||slot<0||slot>2||!equippedEquipmentByCharacter[char])return false;for(const c of Object.keys(equippedEquipmentByCharacter))equippedEquipmentByCharacter[c]=equippedEquipmentByCharacter[c].map(x=>x===id?null:x);equippedEquipmentByCharacter[char][slot]=id;persistGachaMeta();return gearEffects(char)},getArcadeStateForTest:()=>({tab:miniGameTab,shoot:{...miniShoot},memory:{cards:miniMemory.cards.length,pairs:miniMemory.cards.length/2,moves:miniMemory.moves,matched:miniMemory.matched.length,done:miniMemory.done},highlow:{...miniHighLow},casino:{tickets:casinoTicketBalance,casinoCoins:casinoCoinBalance,normalCoins:coinBalance},daily:safeMiniJson(MINI_DAILY_KEY,{}),slot:readMiniSlotState(),roulettePrizes:MINI_ROULETTE_PRIZES.map(p=>({...p})),highLowScoreMultipliers:[0,0,0,1.15,1.35,1.65],miniRewardBands:{shoot:[60,40,25,12],memory:[120,80,45]}}),openMiniGamesForTest:()=>{openMiniGames();return !!$("miniGames")&&!$("miniGames").classList.contains("hidden")},startMiniShootForTest:()=>{startShootingGame();return miniShoot.phase},startMiniMemoryForTest:()=>{startMemoryGame();return miniMemory.cards.length},startMiniHighLowForTest:()=>{startHighLow();return miniHighLow.current},spinSlotForTest:async()=>{startMiniSlot();for(let i=0;i<3;i++)stopMiniSlotReel(i);for(let n=0;n<80&&miniSlotSession.active;n++)await miniWait(25);return {...readMiniSlotState(),lastScore:miniSlotSession.score,bonus:miniSlotSession.bonus,stopped:[...miniSlotSession.stopped]}},stopSlotReelForTest:i=>stopMiniSlotReel(i),spinDailyForTest:async()=>{await spinDailyRoulette();return readMiniDaily()},redeemCommandForTest:async code=>{const input=$("commandCodeInput");if(input)input.value=code;await redeemCommand();return $("commandRedeemMessage")?.textContent||""},release:()=>releaseAllInputs()
};
window.BW_DIAGNOSTICS.startStoryPhaseForTest=(phase="outbreak")=>{mode="story";if(!player){resize();resetRun()}storyRun={chapter:1,phase:"intro",targetLevel:phase==="outbreak"?20:40,spawned:0,killed:0,spawnCooldown:.18,bossSpawned:false,marutiDodged:false,nitroRewarded:false,gateTriggered:false};startStoryMobPhase(phase,phase==="outbreak"?20:40);return window.BW_DIAGNOSTICS.getStoryGateForTest()};
window.BW_DIAGNOSTICS.getStoryGateForTest=()=>({phase:storyRun?.phase||null,level,targetLevel:storyRun?.targetLevel||null,spawned:storyRun?.spawned||0,killed:storyRun?.killed||0,boss:enemies.find(e=>e.storyBoss&&!e.dead)?.storyBoss||null,bossCount:enemies.filter(e=>e.boss&&!e.dead).length,regularEnemies:enemies.filter(e=>!e.boss&&!e.dead).length,terrainTheme:mode==="story"?(storyRun?.phase?.startsWith("maruti")?"maruti":storyRun?.phase?.startsWith("nitro")?"nitro":storyRun?.phase==="ark_path"?"ark":"outbreak"):null,enemyScaling:mode==="story"?getEnemyScaling():null,liveCap:storyRun?.phase==="outbreak"?14:storyRun?.phase==="ark_path"?16:null});
window.BW_DIAGNOSTICS.setStoryLevelForTest=(n)=>{if(!storyRun||mode!=="story")return false;level=Math.max(1,Math.floor(Number(n)||1));xp=0;xpNeed=xpRequirementForLevel(level+1);return window.BW_DIAGNOSTICS.getStoryGateForTest()};
window.BW_DIAGNOSTICS.getStoryMobBalanceForTest=()=>{if(mode!=="story")return null;const before=enemies.length;const mob=spawnEnemy(false);const result=mob?{hp:mob.maxHp,damage:mob.damage,speed:mob.speed,xp:mob.xpValue}:null;if(mob){mob.dead=true;const i=enemies.indexOf(mob);if(i>=0)enemies.splice(i,1)}return {level,stats:result,scaling:getEnemyScaling(),activeCount:enemies.filter(e=>!e.dead&&!e.boss).length,spawned:storyRun?.spawned||0}};
window.BW_DIAGNOSTICS.startStoryBossForTest=(id)=>{mode="story";if(!player){resize();resetRun()}storyRun={chapter:1,phase:id,required:0,spawned:0,killed:0,spawnCooldown:999,bossSpawned:false,marutiDodged:false,nitroRewarded:false};const boss=spawnStoryBoss(id);return {id:boss?.storyBoss||null,hp:boss?.maxHp||0,damage:boss?.damage||0,damageMultiplier:boss?.storyDamageMultiplier||1,bossCount:enemies.filter(e=>e.boss&&!e.dead).length,nonBossEnemies:enemies.filter(e=>!e.boss&&!e.dead).length,actions:boss?.bossActions.map(a=>a.id)||[]}};
window.BW_DIAGNOSTICS.triggerStoryBossActionForTest=(id)=>{const boss=enemies.find(e=>e.storyBoss&&!e.dead);if(!boss)return false;const action=boss.bossActions.find(a=>a.id===id);if(!action)return false;const dx=player.x-boss.x,dy=player.y-boss.y,d=Math.hypot(dx,dy)||1;updateBossAction(boss,action,dx,dy,d,dx/d,dy/d);return {action:id,bossCount:enemies.filter(e=>e.boss&&!e.dead).length,nonBossEnemies:enemies.filter(e=>!e.boss&&!e.dead).length,shots:enemyShots.length,hazards:bossHazards.length,shotDamage:enemyShots.map(s=>s.damage),hazardDamage:bossHazards.map(h=>h.damage),bossDamage:boss.damage,damageMultiplier:boss.storyDamageMultiplier,vfxCount:vfx.length,particleCount:particles.length}};
window.BW_DIAGNOSTICS.damageStoryBossForTest=(amount)=>{const boss=enemies.find(e=>e.storyBoss&&!e.dead);if(!boss)return false;hurtEnemy(boss,Math.max(1,Number(amount)||boss.maxHp),"test");return {state,phase:storyRun?.phase,bossAlive:enemies.some(e=>e.storyBoss&&!e.dead),nonBossEnemies:enemies.filter(e=>!e.boss&&!e.dead).length}};
window.BW_DIAGNOSTICS.clearStoryMobsForTest=()=>{const live=enemies.filter(e=>!e.dead&&!e.boss);for(const e of live)hurtEnemy(e,e.hp+1,"test");return {cleared:live.length,remaining:enemies.filter(e=>!e.dead&&!e.boss).length,phase:storyRun?.phase}};
window.BW_DIAGNOSTICS.tickStoryFlowForTest=(dt=3)=>{tickStoryFlow(Math.max(0,Number(dt)||0));return {state,phase:storyRun?.phase,spawned:storyRun?.spawned,targetLevel:storyRun?.targetLevel,killed:storyRun?.killed,liveEnemies:enemies.filter(e=>!e.dead).length}};

})();
