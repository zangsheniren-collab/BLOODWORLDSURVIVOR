/*
 * BLOODWORLD : SURVIVAL — Dedicated Audio Engine v3 (music-first flat asset map)
 * Original local audio assets only. All playback follows browser user-gesture rules.
 */
(()=>{"use strict";
 const SETTINGS_KEY="bw_sound_settings_v1";
 const SFX={
  // A deliberately small shared sound palette. Repeated actions reuse the same few assets.
  ui:"ui-confirm",uiBack:"ui-confirm",start:"wave-start",shot:"combat-shot",hit:"combat-hit",kill:"enemy-down",xp:"item-pickup",level:"level-up",upgrade:"level-up",item:"item-pickup",final:"boss-victory",combo:"boss-victory",skillLeaf:"combat-shot",skillLightning:"combat-shot",damage:"player-damage",wave:"wave-start",pause:"ui-confirm",resume:"ui-confirm",
  arcadeTarget:"combat-hit",arcadeHit:"combat-hit",arcadeEarly:"ui-confirm",cardFlip:"ui-confirm",memoryMatch:"level-up",memoryMiss:"ui-confirm",highlowCorrect:"level-up",highlowWrong:"ui-confirm",arcadeVictory:"boss-victory",
  slotCharge:"combat-shot",slotTick:"ui-confirm",slotStop:"slot-reel-stop",slotAnticipation:"combat-shot",slotPair:"level-up",slotMiss:"ui-confirm",slotClimax:"boss-victory",slotJackpot:"slot-jackpot",rouletteSpin:"combat-shot",rouletteTick:"ui-confirm",rouletteStop:"slot-reel-stop"
 };
 const BGM={
  menu:"menu-ambience",battle:"battle-drive",arcade:"arcade-night",
  theme:"world-theme",garden:"garden-whispers",ruins:"ruined-city",industrial:"industrial-pulse",
  boss:"boss-awakening",bossFinal:"boss-last-stand",nightmare:"endless-nightmare",
  sanctuary:"sanctuary-memory",victory:"victory-afterglow",defeat:"defeat-elegy",
  storyMaruti:"story-maruti",storyNitro:"story-nitro"
 };
 let ctx=null,master=null,sfxBus=null,bgmBus=null,compressor=null;
 let buffers=new Map(),loading=new Map(),failedAssets=new Set(),muted=false,bgmSource=null,bgmGain=null,bgmName="",bgmLoadingName="",bgmToken=0;
 let volumes={master:.84,sfx:.42,bgm:.55};
 const now=()=>ctx?.currentTime||0;
 function readSettings(){try{const v=JSON.parse(localStorage.getItem(SETTINGS_KEY)||"null");if(v&&typeof v==="object"){const legacyDefault=Math.abs(Number(v.master)-.86)<.001&&Math.abs(Number(v.sfx)-.95)<.001&&Math.abs(Number(v.bgm)-.34)<.001;volumes.master=clamp(v.master,.0,1,.84);volumes.sfx=legacyDefault?.42:clamp(v.sfx,.0,1,.42);volumes.bgm=legacyDefault?.55:clamp(v.bgm,.0,1,.55);muted=!!v.muted;if(legacyDefault)save()}}catch(e){}}
 function clamp(v,min,max,def){const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):def}
 function save(){try{localStorage.setItem(SETTINGS_KEY,JSON.stringify({...volumes,muted}))}catch(e){}}
 readSettings();
 function init(){
  if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;ctx=new AC();master=ctx.createGain();sfxBus=ctx.createGain();bgmBus=ctx.createGain();compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-18;compressor.knee.value=18;compressor.ratio.value=3.5;compressor.attack.value=.004;compressor.release.value=.22;sfxBus.connect(master);bgmBus.connect(master);master.connect(compressor);compressor.connect(ctx.destination);applyVolumes();preloadSfx();}
  if(ctx.state==="suspended")ctx.resume().catch(()=>{});return ctx;
 }
 function applyVolumes(){if(!ctx)return;master.gain.setTargetAtTime(muted?0:volumes.master,now(),.035);sfxBus.gain.setTargetAtTime(volumes.sfx,now(),.035);bgmBus.gain.setTargetAtTime(volumes.bgm,now(),.08)}
 function unlock(){init();return ctx?.resume?.().catch(()=>{})}
 async function loadAsset(kind,name){
  const key=`${kind}:${name}`;if(buffers.has(key))return buffers.get(key);if(loading.has(key))return loading.get(key);
  const prefix=kind==="bgm"?"audio-bgm-":"audio-sfx-",url=`${prefix}${name}.mp3`;
  const task=(async()=>{try{const response=await fetch(url,{cache:"force-cache"});if(!response.ok)throw new Error(`Audio asset ${url}: ${response.status}`);const bytes=await response.arrayBuffer();const buffer=await ctx.decodeAudioData(bytes);buffers.set(key,buffer);failedAssets.delete(key);return buffer}catch(error){failedAssets.add(key);console.warn("BLOODWORLD audio asset unavailable:",url,error);return null}finally{loading.delete(key)}})();loading.set(key,task);return task;
 }
 function preloadSfx(){if(!ctx)return;[...new Set(Object.values(SFX))].forEach(name=>loadAsset("sfx",name));}
 function play(name,options={}){
  if(!name)return false;if(!ctx)init();if(!ctx||muted)return false;
  const asset=SFX[name]||name,volume=clamp(options.volume,0,2,1),rate=clamp(options.rate,.5,2,1),pan=clamp(options.pan,-1,1,0),delay=clamp(options.delay,0,3,0);
  loadAsset("sfx",asset).then(buffer=>{
   if(!buffer||!ctx||muted)return;
   try{const source=ctx.createBufferSource(),gain=ctx.createGain(),panner=ctx.createStereoPanner?ctx.createStereoPanner():null;source.buffer=buffer;source.playbackRate.value=rate;gain.gain.value=volume;source.connect(gain);if(panner){panner.pan.value=pan;gain.connect(panner);panner.connect(sfxBus)}else gain.connect(sfxBus);source.start(now()+delay)}catch(e){console.warn("Audio playback failed",e)}
  });return true;
 }
 async function playBgm(name,options={}){
  if(!BGM[name])return false;if(!ctx)init();if(!ctx||muted)return false;if(bgmName===name&&bgmSource)return true;if(bgmLoadingName===name)return true;
  const token=++bgmToken;bgmLoadingName=name;const fade=Math.max(120,Number(options.fade)||900),buffer=await loadAsset("bgm",BGM[name]);if(!buffer||token!==bgmToken||muted){if(token===bgmToken)bgmLoadingName="";return false;}
  const startAt=now();
  if(bgmGain){try{bgmGain.gain.cancelScheduledValues(startAt);bgmGain.gain.setValueAtTime(bgmGain.gain.value,startAt);bgmGain.gain.linearRampToValueAtTime(.0001,startAt+fade/1000);const old=bgmSource;setTimeout(()=>{try{old?.stop()}catch(e){}},fade+60)}catch(e){}}
  const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;source.loop=true;gain.gain.setValueAtTime(.0001,startAt);gain.gain.linearRampToValueAtTime(1,startAt+fade/1000);source.connect(gain);gain.connect(bgmBus);source.start(startAt);
  bgmSource=source;bgmGain=gain;bgmName=name;bgmLoadingName="";return true;
 }
 function stopBgm(fade=650){if(!ctx||!bgmSource){bgmLoadingName="";bgmToken++;return;}const token=++bgmToken,source=bgmSource,gain=bgmGain,t=now(),secs=Math.max(.08,fade/1000);try{gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(gain.gain.value,t);gain.gain.linearRampToValueAtTime(.0001,t+secs);setTimeout(()=>{try{source.stop()}catch(e){}if(token===bgmToken){bgmSource=null;bgmGain=null;bgmName=""}},fade+80)}catch(e){}}
 async function preloadAll(){
  if(!init())return {total:0,loaded:0,failed:0};
  const tasks=[...[...new Set(Object.values(SFX))].map(name=>loadAsset("sfx",name)),...Object.values(BGM).map(name=>loadAsset("bgm",name))];
  const results=await Promise.all(tasks);return {total:tasks.length,loaded:results.filter(Boolean).length,failed:results.filter(x=>!x).length};
 }
 function getAssetStatus(){const total=new Set([...new Set(Object.values(SFX)).values()].map(n=>`sfx:${n}`).concat(Object.values(BGM).map(n=>`bgm:${n}`))).size;return {loaded:buffers.size,loading:loading.size,failed:failedAssets.size,total}}
 function setVolume(channel,value){if(!Object.prototype.hasOwnProperty.call(volumes,channel))return;volumes[channel]=clamp(value,0,1,volumes[channel]);applyVolumes();save()}
 function resetVolumes(){volumes={master:.84,sfx:.42,bgm:.55};muted=false;applyVolumes();save();return getVolumes()}
 function setMuted(value){muted=!!value;applyVolumes();save();if(!muted&&ctx?.state==="suspended")ctx.resume().catch(()=>{});return muted}
 function toggleMute(){return setMuted(!muted)}
 function getVolumes(){return {...volumes,muted}}
 function getSfxDestination(){if(!ctx)init();return sfxBus||ctx?.destination||null}
 function getContext(){if(!ctx)init();return ctx}
 function getMuted(){return muted}
 function getCurrentBgm(){return bgmName}
 window.BWSound={init,unlock,play,playBgm,stopBgm,preloadAll,getAssetStatus,setVolume,resetVolumes,setMuted,toggleMute,getVolumes,getContext,getSfxDestination,getMuted,preloadSfx};
})();
