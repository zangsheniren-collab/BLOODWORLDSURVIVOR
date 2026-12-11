/* BLOODWORLD : SURVIVAL — bullet pattern visualizer
 * Projectiles are visual-only. Connect the same pattern data to your collision/gameplay system separately.
 */
(function (global) {
  'use strict';
  const BWFX=global.BWFX;
  if(!BWFX){console.warn('Load bw-visual-engine.js before bw-bullet-patterns.js');return;}
  const bullets=[];
  const clamp=BWFX.utils.clamp;
  let registered=false;
  const palettes={red:'#ff5577',violet:'#ba8cff',cyan:'#76e9ff',gold:'#ffd17b',green:'#8df0bd',white:'#f3f7ff'};
  function size(){return {w:BWFX.state.width||innerWidth,h:BWFX.state.height||innerHeight};}
  function xy(v,axis){const s=size();return Math.abs(v)<=1?v*(axis==='x'?s.w:s.h):v;}
  function pushBullet(x,y,vx,vy,o){const life=clamp(o.life||6,.4,18);bullets.push({x,y,ox:x,oy:y,vx,vy,age:0,life,maxLife:life,r:clamp(o.radius||7,2,22),color:o.color||palettes.red,shape:o.shape||'orb',glow:o.glow==null?14:o.glow,spin:o.spin||0,phase:Math.random()*7,wave:o.wave||0,trail:o.trail!==false,alpha:1});}
  function origin(o){return {x:xy(o.x==null?.5:o.x,'x'),y:xy(o.y==null?.23:o.y,'y')};}
  function base(o){return {speed:clamp(o.speed==null?140:o.speed,10,900),radius:clamp(o.radius==null?7:o.radius,2,22),color:o.color||palettes.red,life:o.life||6,shape:o.shape||'orb',glow:o.glow,trail:o.trail};}
  function aimedVelocity(x,y,targetX,targetY,speed){const dx=targetX-x,dy=targetY-y,len=Math.hypot(dx,dy)||1;return {vx:dx/len*speed,vy:dy/len*speed};}
  function addPattern(type,options){
    const o=Object.assign({},options||{}),p=origin(o),b=base(o),count=clamp(o.count||20,1,180),angle=o.angle==null?Math.PI/2:o.angle;
    if(!registered){BWFX.addRenderer(draw);registered=true;}
    if(type==='ring'){
      const offset=o.offset||0;for(let i=0;i<count;i++){const a=offset+i*Math.PI*2/count;pushBullet(p.x,p.y,Math.cos(a)*b.speed,Math.sin(a)*b.speed,b);}
    }else if(type==='fan'){
      const spread=o.spread==null?Math.PI*.82:o.spread;for(let i=0;i<count;i++){const a=angle+(count===1?0:(i/(count-1)-.5)*spread);pushBullet(p.x,p.y,Math.cos(a)*b.speed,Math.sin(a)*b.speed,b);}
    }else if(type==='spiral'){
      const arms=clamp(o.arms||2,1,8),turn=o.turn==null?.055:o.turn;for(let i=0;i<count;i++){const arm=i%arms,step=Math.floor(i/arms),a=angle+arm*Math.PI*2/arms+step*(o.angleStep||.24);const speed=b.speed*(o.speedJitter===false?1:(.88+(i%5)*.035));pushBullet(p.x,p.y,Math.cos(a)*speed,Math.sin(a)*speed,Object.assign({},b,{spin:turn*(o.direction||1)}));}
    }else if(type==='aimed'){
      const tx=xy(o.targetX==null?.5:o.targetX,'x'),ty=xy(o.targetY==null?.86:o.targetY,'y'),spread=o.spread||0.16;const baseAngle=Math.atan2(ty-p.y,tx-p.x);for(let i=0;i<count;i++){const a=baseAngle+(count===1?0:(i/(count-1)-.5)*spread);pushBullet(p.x,p.y,Math.cos(a)*b.speed,Math.sin(a)*b.speed,b);}
    }else if(type==='cross'){
      const arms=clamp(o.arms||4,2,12);for(let arm=0;arm<arms;arm++){const a=angle+arm*Math.PI*2/arms;for(let j=0;j<Math.max(1,Math.ceil(count/arms));j++){const s=b.speed*(.78+j*.045);pushBullet(p.x,p.y,Math.cos(a)*s,Math.sin(a)*s,Object.assign({},b,{radius:b.radius*(j%3===0?1.15:.85)}));}}
    }else if(type==='wave'){
      const spread=o.spread||1.4;for(let i=0;i<count;i++){const a=angle+(i/(Math.max(1,count-1))-.5)*spread;pushBullet(p.x,p.y,Math.cos(a)*b.speed,Math.sin(a)*b.speed,Object.assign({},b,{wave:o.wave||38,spin:(i%2?1:-1)*.35}));}
    }else if(type==='curtain'){
      const rows=clamp(o.rows||3,1,10),cols=clamp(o.columns||14,2,40),span=o.span||.9;for(let row=0;row<rows;row++){for(let col=0;col<cols;col++){const a=angle+(col/(cols-1)-.5)*span+(row%2)*.025;const s=b.speed*(.7+row*.17);pushBullet(p.x,p.y,Math.cos(a)*s,Math.sin(a)*s,Object.assign({},b,{radius:b.radius*(row===rows-1?1.15:.8)}));}}}
    BWFX.emit('bullet-pattern',{type,origin:p,count:bullets.length,visualOnly:true});
    return {type,visualOnly:true,clear:()=>{for(let i=bullets.length-1;i>=0;i--)if(bullets[i].tag===o.tag)bullets.splice(i,1);}};
  }
  function draw(ctx,w,h,dt,time){
    for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];b.age+=dt;if(b.age>b.life||b.x<-50||b.x>w+50||b.y<-50||b.y>h+50){bullets.splice(i,1);continue;}
      if(b.spin){const a=Math.atan2(b.vy,b.vx)+b.spin*dt;b.vx=Math.cos(a)*Math.hypot(b.vx,b.vy);b.vy=Math.sin(a)*Math.hypot(b.vx,b.vy);}
      const waveOffset=b.wave?Math.sin(b.age*4+b.phase)*b.wave*dt*2:0;b.x+=b.vx*dt+(-b.vy/(Math.hypot(b.vx,b.vy)||1))*waveOffset;b.y+=b.vy*dt+(b.vx/(Math.hypot(b.vx,b.vy)||1))*waveOffset;
      const fade=Math.min(1,b.age/.12,(b.life-b.age)/.35);ctx.save();ctx.globalAlpha=clamp(fade,0,1);ctx.shadowBlur=b.glow;ctx.shadowColor=b.color;ctx.fillStyle=b.color;
      if(b.trail){ctx.globalAlpha*=.32;ctx.strokeStyle=b.color;ctx.lineWidth=Math.max(1,b.r*.65);ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx*.075,b.y-b.vy*.075);ctx.stroke();ctx.globalAlpha=clamp(fade,0,1);}
      if(b.shape==='diamond'){ctx.translate(b.x,b.y);ctx.rotate(time*1.4+b.phase);ctx.beginPath();ctx.moveTo(0,-b.r*1.35);ctx.lineTo(b.r*.8,0);ctx.lineTo(0,b.r*1.35);ctx.lineTo(-b.r*.8,0);ctx.closePath();ctx.fill();}
      else if(b.shape==='star'){ctx.translate(b.x,b.y);ctx.rotate(time+b.phase);ctx.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=k%2?b.r*.42:b.r*1.2;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();}
      else{ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill();ctx.globalAlpha*=.65;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(b.x-b.r*.25,b.y-b.r*.25,b.r*.34,0,Math.PI*2);ctx.fill();}
      ctx.restore();
    }
  }
  function clear(){bullets.length=0;}
  function presets(){return {
    spiral:()=>addPattern('spiral',{x:.5,y:.2,count:44,arms:3,speed:135,color:palettes.violet,radius:6}),
    radial:()=>addPattern('ring',{x:.5,y:.22,count:36,speed:150,color:palettes.red,radius:6}),
    aimedFan:()=>addPattern('aimed',{x:.5,y:.2,targetX:.5,targetY:.92,count:11,spread:.65,speed:210,color:palettes.gold,radius:7}),
    cross:()=>addPattern('cross',{x:.5,y:.2,count:32,arms:8,speed:125,color:palettes.cyan,shape:'diamond'}),
    wave:()=>addPattern('wave',{x:.5,y:.18,count:25,spread:1.5,speed:155,wave:55,color:palettes.green,radius:6}),
    curtain:()=>addPattern('curtain',{x:.5,y:.18,rows:4,columns:16,span:1.05,speed:175,color:palettes.red,radius:5})
  };}
  global.BWBullets={pattern:addPattern,clear,presets,palettes,get activeCount(){return bullets.length;}};
  BWFX.on('boss-phase',d=>{if(d.pattern) addPattern(d.pattern,d.options||{});});
})(window);
