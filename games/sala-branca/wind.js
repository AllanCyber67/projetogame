import {createEffects} from "./combat-audio.js";
// Traços radiais apenas na periferia da visão.
export function createWind() {
  const canvas=document.createElement('canvas');
  canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
  document.body.append(canvas);
  const ctx=canvas.getContext('2d');
  const lines=Array.from({length:54},()=>({
    angle:Math.random()*Math.PI*2,phase:Math.random(),speed:1.6+Math.random()*1.4
  }));
  let audio,effects,noise,level=0,phase=0;
  function start() {
    if (!window.AudioContext) return;
    if (audio) return audio.resume();
    audio=new AudioContext();
    noise=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);
    const samples=noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i]=2*Math.random()-1;
    effects=createEffects(audio,noise);
  }
  const duration=.27;
  const cuts=[];
  function arc() {
    remaining=duration;
    cuts.length=0;
    // Um só desenho por salto para os traços não piscarem entre quadros.
    const rotation=Math.random()*Math.PI*2;
    for(let i=0;i<13;i++) {
      const angle=rotation+(i+Math.random()*.65)*Math.PI*2/13;
      const radius=.84+Math.random()*.22;
      for(let j=0;j<5;j++) {
        cuts.push({angle:angle+Math.random()*.32,radius:radius+Math.random()*.21,
          length:j===0 ? .28+Math.random()*.27:.06+Math.random()*.23,
          width:j===0 ? .023:.004+Math.random()*.009,
          drift:Math.random()*.09,opacity:j===0?1:.35+Math.random()*.55});
      }
    }
  }
  let remaining=0;
  function update(speed,dt) {
    const target=Math.min(1,Math.max(0,(speed-9.5)/1.3));
    if (!target && !level && !remaining) {
      if(cuts.length) {
        ctx.clearRect(0,0,canvas.width,canvas.height);
        cuts.length=0;
      }
      return;
    }
    level+=(target-level)*(1-Math.exp(-dt*10));
    if (!target && level<.005) level=0;
    if (canvas.width!==innerWidth || canvas.height!==innerHeight) {
      canvas.width=innerWidth;
      canvas.height=innerHeight;
    }
    ctx.clearRect(0,0,innerWidth,innerHeight);
    phase+=dt;
    const w=innerWidth/2,h=innerHeight/2;
    if(remaining>0) {
      const t=1-remaining/duration;
      const alpha=(1-t)**1.35;
      const radius=Math.min(w,h)*(.63+1.12*t);
      ctx.save();
      ctx.translate(w,h);
      ctx.fillStyle='#f0fbff';
      for(const cut of cuts) {
        const r=radius*cut.radius;
        const a=cut.angle+.33*t,span=cut.length*(1-.42*t);
        const start=a-span/2,end=a+span/2;
        const tip=r*(1+cut.drift);
        const mid=(r+tip)*(.5+span*span/16);
        const width=cut.width*Math.min(w,h);
        const x=tip*Math.cos(end),y=tip*Math.sin(end);
        // Duas curvas que se encontram nas pontas, como um reflexo de lâmina.
        ctx.globalAlpha=.82*alpha*cut.opacity;
        ctx.beginPath();
        ctx.moveTo(r*Math.cos(start),r*Math.sin(start));
        ctx.quadraticCurveTo((mid+width)*Math.cos(a),(mid+width)*Math.sin(a),x,y);
        ctx.quadraticCurveTo((mid-width)*Math.cos(a),(mid-width)*Math.sin(a),
          r*Math.cos(start),r*Math.sin(start));
        ctx.fill();
      }
      ctx.restore();
      remaining=Math.max(0,remaining-dt);
    }
    ctx.lineWidth=1.6;
    for (const line of lines) {
      const t=(phase*line.speed+line.phase)%1;
      const x=Math.cos(line.angle)*w,y=Math.sin(line.angle)*h;
      const r=.68+t*.64;
      ctx.strokeStyle='rgba(255,255,255,'+(.65*level*Math.sin(Math.PI*t))+')';
      ctx.beginPath();
      ctx.moveTo(w+x*r,h+y*r);
      ctx.lineTo(w+x*(r+.13),h+y*(r+.13));
      ctx.stroke();
    }
  }
  function stop() {
    remaining=0;
    effects?.slide(0);
    level=0;
    ctx.clearRect(0,0,canvas.width,canvas.height);
  }
  return {start,update,stop,arc,
    burst:(kind,distance)=>effects?.burst(kind,distance),
    slide:speed=>effects?.slide(speed),
    step:(side,run,bend)=>effects?.step(side,run,bend)
  };
}
