/* BLOODWORLD : SURVIVAL — procedural parallax stage backgrounds */
(function (global) {
  'use strict';
  const BWFX = global.BWFX;
  if (!BWFX) { console.warn('Load bw-visual-engine.js before bw-background-scenes.js'); return; }

  const palettes = {
    garden: { sky: ['#07131b', '#18313a', '#243a3b'], glow: '#74e4c2', far: '#18352e', mid: '#10251f', near: '#091713', accent: '#b5f1c5' },
    ruins: { sky: ['#090e1d', '#25263d', '#3a2938'], glow: '#9b9cff', far: '#39364a', mid: '#252434', near: '#12121d', accent: '#d6b4ff' },
    industrial: { sky: ['#10131c', '#252b34', '#3b2928'], glow: '#ff9b62', far: '#34383a', mid: '#24282b', near: '#15191d', accent: '#ffcc83' }
  };
  const state = { root: null, canvas: null, ctx: null, width: 1, height: 1, dpr: 1, scene: 'garden', time: 0, motes: [], buildings: [], raf: 0, last: 0, enabled: true };
  const rnd = (a,b) => a + Math.random() * (b-a);

  function findRoot() {
    return document.querySelector('#app, [data-bw-stage], #game-stage, #game-container') || document.body;
  }
  function mount(root) {
    root = root || findRoot();
    if (state.canvas && state.root === root) return;
    state.canvas?.remove();
    state.root = root;
    if (root !== document.body) {
      root.classList.add('bwfx-scene-host');
      if (getComputedStyle(root).position === 'static') root.style.position = 'relative';
    }
    const c = document.createElement('canvas');
    c.className = 'bwfx-scene-canvas'; c.setAttribute('aria-hidden','true');
    if (root === document.body) { c.style.position = 'fixed'; c.style.inset = '0'; c.style.zIndex = '-1'; }
    state.canvas = c; state.ctx = c.getContext('2d', { alpha: true });
    root.insertBefore(c, root.firstChild);
    if (root !== document.body) {
      Array.from(root.children).forEach(child => {
        if (child === c) return;
        const style = getComputedStyle(child);
        if (style.position === 'static') child.style.position = 'relative';
        if (style.zIndex === 'auto' && child !== state.canvas) child.style.zIndex = '1';
      });
    }
    resize(); buildScene();
    if (!state.raf) state.raf = requestAnimationFrame(frame);
  }
  function resize() {
    if (!state.canvas || !state.root) return;
    const r = state.root === document.body ? {width:innerWidth,height:innerHeight} : state.root.getBoundingClientRect();
    state.width = Math.max(1,r.width); state.height = Math.max(1,r.height); state.dpr = Math.min(2,devicePixelRatio||1);
    state.canvas.width = Math.round(state.width*state.dpr); state.canvas.height = Math.round(state.height*state.dpr);
    state.canvas.style.width = `${state.width}px`; state.canvas.style.height = `${state.height}px`;
    state.ctx.setTransform(state.dpr,0,0,state.dpr,0,0); buildScene();
  }
  function buildScene() {
    const w=state.width,h=state.height;
    state.motes = Array.from({length: Math.min(90,Math.floor(w*h/14000)+24)},()=>({x:rnd(0,w),y:rnd(0,h),z:rnd(.2,1),r:rnd(.6,2.2),phase:rnd(0,7)}));
    state.buildings = Array.from({length: Math.max(8,Math.floor(w/70))},(_,i)=>({x:i*w/Math.max(1,Math.floor(w/70)),w:rnd(28,90),h:rnd(h*.12,h*.48),seed:rnd(0,100)}));
  }
  function gradient(ctx,p,w,h) {
    const g=ctx.createLinearGradient(0,0,0,h); g.addColorStop(0,p.sky[0]);g.addColorStop(.58,p.sky[1]);g.addColorStop(1,p.sky[2]);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  }
  function drawGarden(ctx,w,h,t,p) {
    ctx.save();
    // distant canopy and moon glow
    const glow=ctx.createRadialGradient(w*.74,h*.27,4,w*.74,h*.27,h*.5);glow.addColorStop(0,'rgba(120,239,196,.22)');glow.addColorStop(1,'rgba(70,150,130,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    ctx.fillStyle=p.far;
    for(let i=0;i<12;i++){const x=(i*w/11 + Math.sin(t*.12+i)*10);const hh=h*(.22+((i*17)%8)/30);ctx.beginPath();ctx.moveTo(x-70,h*.62);ctx.quadraticCurveTo(x-40,h*.2-hh*.2,x,h*.27-hh*.3);ctx.quadraticCurveTo(x+45,h*.24-hh*.2,x+75,h*.66);ctx.fill();}
    // trunks, roots and glowing vine threads
    for(let i=0;i<9;i++){const x=(i*w/8)+Math.sin(t*.18+i)*8;ctx.fillStyle=p.mid;ctx.fillRect(x,h*.36,12+((i%3)*5),h*.7);ctx.strokeStyle='rgba(116,228,194,.26)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+7,h*.42);ctx.bezierCurveTo(x-25,h*.55,x+35,h*.7,x+5,h*.92);ctx.stroke();}
    ctx.fillStyle=p.near;ctx.beginPath();ctx.moveTo(0,h*.78);for(let x=0;x<=w;x+=28)ctx.lineTo(x,h*.75+Math.sin(x*.017+t*.25)*9);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
    // ruined path lights
    for(let i=0;i<7;i++){const x=w*(.12+i*.13);const y=h*(.84+Math.sin(i*2+t)*.008);ctx.fillStyle='rgba(150,244,202,.18)';ctx.beginPath();ctx.ellipse(x,y,16,4,0,0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }
  function drawRuins(ctx,w,h,t,p) {
    ctx.save();
    const moon=ctx.createRadialGradient(w*.22,h*.25,2,w*.22,h*.25,h*.43);moon.addColorStop(0,'rgba(166,157,255,.24)');moon.addColorStop(1,'rgba(120,110,190,0)');ctx.fillStyle=moon;ctx.fillRect(0,0,w,h);
    // distant broken skyline
    ctx.fillStyle=p.far;ctx.beginPath();ctx.moveTo(0,h*.68);for(let x=0;x<=w;x+=40)ctx.lineTo(x,h*(.52+Math.sin(x*.027)*.06));ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
    for(let i=0;i<8;i++){const x=i*w/7;const base=h*.77;ctx.fillStyle=i%2?p.mid:'#292638';ctx.fillRect(x,base-h*(.15+(i%3)*.07),w*.075,h*.3);ctx.fillStyle='rgba(4,7,15,.55)';for(let j=0;j<3;j++)ctx.fillRect(x+8+j*13,base-h*.2,5,12);}
    // fractured arch silhouette
    ctx.strokeStyle='rgba(166,155,221,.48)';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(w*.34,h*.84);ctx.lineTo(w*.34,h*.42);ctx.quadraticCurveTo(w*.5,h*.12,w*.66,h*.42);ctx.lineTo(w*.66,h*.84);ctx.stroke();
    ctx.strokeStyle='rgba(8,9,18,.9)';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(w*.5,h*.23);ctx.lineTo(w*.47,h*.49);ctx.lineTo(w*.53,h*.6);ctx.stroke();
    ctx.fillStyle=p.near;ctx.beginPath();ctx.moveTo(0,h*.88);for(let x=0;x<=w;x+=20)ctx.lineTo(x,h*.86+Math.sin(x*.03+t*.2)*5);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
    ctx.restore();
  }
  function drawIndustrial(ctx,w,h,t,p) {
    ctx.save();
    // furnace haze
    const haze=ctx.createRadialGradient(w*.68,h*.68,0,w*.68,h*.68,h*.72);haze.addColorStop(0,'rgba(255,112,55,.2)');haze.addColorStop(1,'rgba(255,90,30,0)');ctx.fillStyle=haze;ctx.fillRect(0,0,w,h);
    // factory towers and stacks
    for(let i=0;i<state.buildings.length;i++){const b=state.buildings[i],x=b.x;ctx.fillStyle=i%2?p.far:p.mid;ctx.fillRect(x,h-b.h,b.w,b.h);ctx.fillRect(x+b.w*.2,h-b.h-28,b.w*.18,28);ctx.fillStyle='rgba(255,165,90,.32)';for(let j=0;j<Math.floor(b.h/38);j++){if((j+i)%2===0)ctx.fillRect(x+7,h-b.h+j*34+12,9,3);}}
    // pipes and overhead girders
    ctx.strokeStyle='rgba(112,132,145,.38)';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(0,h*.35);ctx.lineTo(w*.28,h*.35);ctx.lineTo(w*.28,h*.5);ctx.lineTo(w*.72,h*.5);ctx.lineTo(w*.72,h*.28);ctx.lineTo(w,h*.28);ctx.stroke();
    ctx.strokeStyle='rgba(255,176,105,.18)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,h*.36);ctx.lineTo(w*.28,h*.36);ctx.lineTo(w*.28,h*.51);ctx.lineTo(w*.72,h*.51);ctx.lineTo(w*.72,h*.29);ctx.lineTo(w,h*.29);ctx.stroke();
    ctx.fillStyle=p.near;ctx.fillRect(0,h*.86,w,h*.14);
    // warning lamps
    for(let i=0;i<6;i++){const x=w*(.1+i*.16),y=h*(.58+(i%2)*.11);const pulse=.4+.5*Math.sin(t*3+i);ctx.fillStyle=`rgba(255,${100+Math.floor(pulse*60)},60,${pulse})`;ctx.beginPath();ctx.arc(x,y,3+pulse*2,0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }
  function draw(ctx,w,h,dt,t) {
    ctx.clearRect(0,0,w,h);
    const p=palettes[state.scene]||palettes.garden;
    // Transparent atmospheric overlay: the original game terrain remains fully visible.
    const glow=ctx.createRadialGradient(w*.5,h*.42,Math.min(w,h)*.08,w*.5,h*.42,Math.max(w,h)*.78);
    glow.addColorStop(0,'rgba(0,0,0,0)');
    const tint=state.scene==='industrial'?'rgba(255,112,55,.12)':state.scene==='ruins'?'rgba(135,125,220,.11)':'rgba(95,210,165,.10)';
    glow.addColorStop(1,tint);
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    // Drifting environmental motes, kept intentionally subtle over combat.
    for(const m of state.motes){
      m.y-=dt*(8+m.z*18);m.x+=Math.sin(t*.7+m.phase)*dt*(3+m.z*8);
      if(m.y<-8){m.y=h+8;m.x=rnd(0,w);}
      ctx.globalAlpha=(.12+.28*m.z)*(.7+.3*Math.sin(t*2+m.phase));
      ctx.fillStyle=p.accent;ctx.beginPath();ctx.arc(m.x,m.y,m.r*m.z,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
    // Very light edge atmosphere, not a full-screen darkening layer.
    const vignette=ctx.createRadialGradient(w*.5,h*.5,h*.28,w*.5,h*.5,Math.max(w,h)*.78);
    vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(0,0,0,.16)');
    ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
  }
  function frame(now){if(!state.enabled)return;const dt=Math.min(.05,(now-state.last)/1000||0);state.last=now;state.time+=dt;if(state.ctx)draw(state.ctx,state.width,state.height,dt,state.time);state.raf=requestAnimationFrame(frame);}
  function setScene(name){state.scene=String(name||'garden').toLowerCase();if(!palettes[state.scene])state.scene='garden';buildScene();}
  BWFX.on('region',d=>setScene(d.name));
  BWFX.background={mount,resize,setScene,get scene(){return state.scene;},disable(){state.enabled=false;cancelAnimationFrame(state.raf);},enable(){if(!state.enabled){state.enabled=true;state.last=performance.now();state.raf=requestAnimationFrame(frame);}}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>mount(),{once:true});else mount();
  global.addEventListener('resize',resize,{passive:true});
})(window);
