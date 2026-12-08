/* BLOODWORLD : SURVIVAL — distinct skill activation and impact language */
(function (global) {
  'use strict';
  const BWFX=global.BWFX;
  if(!BWFX){console.warn('Load bw-visual-engine.js before bw-skill-effects.js');return;}
  const clamp=BWFX.utils.clamp;
  const presets={
    lightning:{color:'#8cecff',count:42,speed:340,flash:.42,shake:1.25,label:'ARC DISCHARGE'},
    flame:{color:'#ff9657',count:64,speed:220,flash:.28,shake:1.1,label:'THERMAL BURST'},
    water:{color:'#65cfff',count:54,speed:190,flash:.2,shake:.55,label:'TIDAL RELEASE'},
    spatial:{color:'#c19aff',count:38,speed:160,flash:.38,shake:.8,label:'SPACE FRACTURE'},
    kinetic:{color:'#e5f3ff',count:34,speed:270,flash:.25,shake:1.35,label:'KINETIC BREAK'},
    blood:{color:'#ff3d62',count:52,speed:230,flash:.32,shake:1.1,label:'BLOOD IGNITION'},
    nature:{color:'#b9ef9a',count:58,speed:175,flash:.22,shake:.7,label:'VERDANT BLOOM'},generic:{color:'#a9edff',count:30,speed:190,flash:.2,shake:.65,label:'SKILL ACTIVATED'}
  };
  function pos(o){return {x:o.x==null?.5:o.x,y:o.y==null?.5:o.y};}

  function timedRenderer(duration, painter) {
    const start=performance.now();
    let remove=null;
    remove=BWFX.addRenderer((ctx,w,h,dt,time)=>{
      const t=(performance.now()-start)/(duration*1000);
      if(t>=1){remove();return;}
      painter(ctx,w,h,dt,time,t);
    });
  }
  function bolt(ctx,x1,y1,x2,y2,seed,color,width){
    const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy),steps=Math.max(7,Math.floor(len/18));let px=x1,py=y1;
    ctx.beginPath();ctx.moveTo(px,py);for(let i=1;i<steps;i++){const t=i/steps,off=(Math.random()-.5)*22;const x=x1+dx*t+(Math.abs(dy)/len)*off,y=y1+dy*t-(Math.abs(dx)/len)*off;ctx.lineTo(x,y);px=x;py=y;}ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.shadowBlur=18;ctx.shadowColor=color;ctx.stroke();
  }
  function lightning(o,p){
    const duration=o.duration||.62,dx=o.direction==='left'?-1:1;
    timedRenderer(duration,(ctx,w,h,dt,time,t)=>{const x=p.x*w,y=p.y*h;ctx.save();ctx.globalAlpha=Math.sin(Math.PI*t);for(let i=0;i<4;i++){const endX=x+dx*(o.length||Math.min(w*.48,470))*(.55+i*.12),endY=y+(i-1.5)*26+Math.sin(time*35+i)*24;bolt(ctx,x,y,endX,endY,i,'#8cecff',i===0?4:1.6);}ctx.restore();});
    BWFX.burst({x:p.x,y:p.y,count:o.count||44,color:'#9cefff',speed:310,life:.48,kind:'streak'});
  }
  function flame(o,p){
    const duration=o.duration||.85;timedRenderer(duration,(ctx,w,h,dt,time,t)=>{const x=p.x*w,y=p.y*h;ctx.save();ctx.globalAlpha=(1-t)*.8;const r=(o.radius||115)*(0.35+t*.85);const g=ctx.createRadialGradient(x,y,2,x,y,r);g.addColorStop(0,'rgba(255,245,180,.9)');g.addColorStop(.25,'rgba(255,143,64,.65)');g.addColorStop(1,'rgba(255,56,30,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();for(let i=0;i<8;i++){const a=time*2+i*Math.PI/4,rr=r*(.45+.08*Math.sin(time*9+i));ctx.fillStyle=i%2?'#ff6b3d':'#ffd078';ctx.beginPath();ctx.ellipse(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.58,5,14,a,0,Math.PI*2);ctx.fill();}ctx.restore();});
    BWFX.burst({x:p.x,y:p.y,count:o.count||62,color:'#ff9b55',speed:215,life:.8,gravity:-90,kind:'shard'});
  }
  function water(o,p){
    const duration=o.duration||.9;timedRenderer(duration,(ctx,w,h,dt,time,t)=>{const x=p.x*w,y=p.y*h;ctx.save();ctx.translate(x,y);ctx.globalAlpha=(1-t)*.75;for(let i=0;i<3;i++){ctx.strokeStyle=i%2?'#65cfff':'#c0f4ff';ctx.lineWidth=4-i;ctx.shadowBlur=16;ctx.shadowColor='#54cfff';ctx.beginPath();ctx.ellipse(0,0,(o.radius||120)*(t+.25)+i*13,(o.radius||120)*(.32+t*.34)+i*9,time*.65+i,0,Math.PI*2);ctx.stroke();}ctx.restore();});
    BWFX.burst({x:p.x,y:p.y,count:o.count||55,color:'#7bdcff',speed:180,life:.75,kind:'mote',gravity:45});
  }
  function spatial(o,p){
    const duration=o.duration||.8;timedRenderer(duration,(ctx,w,h,dt,time,t)=>{const x=p.x*w,y=p.y*h,r=(o.radius||120)*(1+t*.7);ctx.save();ctx.translate(x,y);ctx.rotate(t*1.8);ctx.globalAlpha=(1-t)*.85;ctx.strokeStyle='#c5a0ff';ctx.lineWidth=2;ctx.shadowBlur=22;ctx.shadowColor='#a77bff';for(let j=0;j<3;j++){ctx.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI/3,rr=r*(j===1?.72:1)*(i%2?.8:1);const xx=Math.cos(a)*rr,yy=Math.sin(a)*rr;if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);}ctx.closePath();ctx.stroke();}ctx.restore();});
    BWFX.burst({x:p.x,y:p.y,count:o.count||40,color:'#c7a6ff',speed:170,life:.7,kind:'shard'});
  }
  function kinetic(o,p){
    const duration=o.duration||.38;timedRenderer(duration,(ctx,w,h,dt,time,t)=>{const x=p.x*w,y=p.y*h;ctx.save();ctx.globalAlpha=1-t;ctx.strokeStyle='#e7f7ff';ctx.lineWidth=8*(1-t)+1;ctx.shadowBlur=22;ctx.shadowColor='#bdeeff';for(let i=0;i<5;i++){const a=i*Math.PI*2/5+time*3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*t*180,y+Math.sin(a)*t*180);ctx.stroke();}ctx.restore();});
    BWFX.burst({x:p.x,y:p.y,count:o.count||34,color:'#e8faff',speed:300,life:.42,kind:'streak'});
  }
  function nature(o,p){
    const duration=o.duration||1.05;
    timedRenderer(duration,(ctx,w,h,dt,time,t)=>{
      const x=p.x*w,y=p.y*h,r=(o.radius||130)*(.25+t*.9);
      ctx.save();ctx.translate(x,y);ctx.globalAlpha=(1-t)*.88;ctx.rotate(time*.35);
      for(let ring=0;ring<3;ring++){
        ctx.strokeStyle=ring===1?'#e9ffd0':'#9cde91';ctx.lineWidth=ring===1?2.5:1.5;
        ctx.shadowBlur=15;ctx.shadowColor='#9cde91';ctx.beginPath();
        for(let i=0;i<=12;i++){const a=i*Math.PI/6,rr=r*(ring===0?1:ring===1?.72:.43)*(1+.12*Math.sin(a*4+time*3));const xx=Math.cos(a)*rr,yy=Math.sin(a)*rr*.72;if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);}
        ctx.stroke();
      }
      for(let i=0;i<12;i++){const a=i*Math.PI/6+time*.5;ctx.fillStyle=i%2?'#f2ffd0':'#b8ef9b';ctx.beginPath();ctx.ellipse(Math.cos(a)*r*.82,Math.sin(a)*r*.58,4,10,a,0,Math.PI*2);ctx.fill();}
      ctx.restore();
    });
    BWFX.burst({x:p.x,y:p.y,count:o.count||58,color:'#b9ef9a',speed:175,life:.9,kind:'mote',gravity:-28});
  }
  function activate(type,options){
    const o=Object.assign({},options||{}),kind=String(type||'generic').toLowerCase(),cfg=presets[kind]||presets.generic,p=pos(o),intensity=clamp(o.intensity==null?1:o.intensity,.2,2.5);
    BWFX.mount();
    if(kind==='lightning')lightning(o,p);else if(kind==='nature')nature(o,p);else if(kind==='flame')flame(o,p);else if(kind==='water')water(o,p);else if(kind==='spatial')spatial(o,p);else if(kind==='kinetic')kinetic(o,p);else if(kind==='blood') { flame(Object.assign({},o,{radius:(o.radius||120)*.85}),p); BWFX.burst({x:p.x,y:p.y,count:cfg.count,color:cfg.color,speed:cfg.speed,life:.6,kind:'shard'}); }
    else {BWFX.ring({x:p.x,y:p.y,color:cfg.color,radius:o.radius||110,duration:.48});BWFX.burst({x:p.x,y:p.y,count:cfg.count,color:cfg.color,speed:cfg.speed,life:.6});}
    if(cfg.flash*intensity>.1)BWFX.flash({color:cfg.color,alpha:Math.min(.55,cfg.flash*intensity),duration:.16});
    if(cfg.shake*intensity>.4)BWFX.shake(cfg.shake*intensity,380);
    if(o.label!==false)BWFX.text(o.title||cfg.label,{x:p.x,y:Math.max(.08,p.y-.12),color:cfg.color,size:o.textSize||17,duration:.7});
    BWFX.emit('skill-activated',{type:kind,x:p.x,y:p.y,intensity,visualOnly:true});
    return {type:kind,visualOnly:true};
  }
  function impact(options){const o=options||{},kind=o.type||'normal',p=pos(o),color=o.color||(kind==='critical'?'#ffe08a':kind==='boss'?'#ff526d':'#a9edff');BWFX.ring({x:p.x,y:p.y,color,radius:kind==='boss'?190:kind==='critical'?120:78,duration:.42});BWFX.burst({x:p.x,y:p.y,color,count:kind==='boss'?90:kind==='critical'?44:20,speed:kind==='boss'?390:230,life:.52,kind:'spark'});if(kind==='critical'||kind==='boss'){BWFX.flash({color,alpha:kind==='boss'?.42:.24,duration:.13});BWFX.shake(kind==='boss'?1.8:1.1,360);BWFX.text(kind==='boss'?'BREAK': 'CRITICAL',{x:p.x,y:p.y-.07,color,size:kind==='boss'?28:20});}}
  global.BWSkills={activate,impact,presets};
  BWFX.on('skill',d=>activate(d.type,d));
  BWFX.on('impact',impact);
})(window);
