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
  const duration=.62;
  let remaining=0;
  function update(speed,dt) {
    const target=Math.min(1,Math.max(0,(speed-9.5)/1.3));
    if (!target && !level && !remaining) return;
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
      remaining=Math.max(0,remaining-dt);
      const t=1-remaining/duration,alpha=Math.sin(Math.PI*t)**.65;
      const radius=.57+.51*(1-(1-t)**1.5);
      // Arcos com rastro se expandem para fora da visão periférica.
      ctx.save();
      ctx.translate(w,h);
      ctx.scale(w,h);
      for(const side of [-1,1]) {
        ctx.save();
        ctx.scale(side,1);
        const fade=ctx.createLinearGradient(0,-.74,0,.74);
        fade.addColorStop(0,'transparent');
        fade.addColorStop(.5,'rgba(235,249,255,'+.88*alpha+')');
        fade.addColorStop(1,'transparent');
        ctx.strokeStyle=fade;
        for(const [offset,width,opacity] of [[0,.047,.16],[0,.013,1],[.046,.006,.68]]) {
          ctx.globalAlpha=opacity;
          ctx.lineWidth=width;
          ctx.beginPath();
          ctx.arc(0,0,radius-offset,-1.35,1.35);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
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
  return {start,update,stop,arc(){remaining=duration;},
    burst:(kind,distance)=>effects?.burst(kind,distance),
    slide:speed=>effects?.slide(speed),
    step:(side,run,bend)=>effects?.step(side,run,bend)
  };
}
