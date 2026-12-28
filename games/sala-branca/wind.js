import {createEffects} from "./combat-audio.js?v=volume1";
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
  let output,volume=1;
  function setVolume(value) {
    volume=value;
    if(output) output.gain.value=value;
  }
  function start() {
    if (!window.AudioContext) return;
    if (audio) return audio.resume();
    audio=new AudioContext();
    noise=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);
    const samples=noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i]=2*Math.random()-1;
    output=audio.createGain();
    output.gain.value=volume;
    output.connect(audio.destination);
    effects=createEffects(audio,noise,output);
  }
  const duration=.27;
  let remaining=0;
  const cuts=[];
  function arc() {
    remaining=duration;
    cuts.length=0;
    // Um só desenho por salto para os traços não piscarem entre quadros.
    const offset=Math.random()*Math.PI*2;
    const sectors=24;
    for(let i=0;i<sectors;i++) {
      for(let j=0;j<6;j++) {
        const main=j<4;
        const angle=offset+(i+Math.random())*Math.PI*2/sectors;
        cuts.push({
          x:Math.cos(angle),y:Math.sin(angle),
          radius:main ? .93+Math.random()*.14 : .66+Math.random()*.74,
          length:main ? .07+Math.random()*.115 : .05+Math.random()*.13,
          width:main ? 1.2+Math.random()*.8 : 1,
          opacity:main ? .62+Math.random()*.38 : .36+Math.random()*.32
        });
      }
    }
  }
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
      // A concentração forma o anel. Cada risco segue um raio fixo.
      ctx.strokeStyle='#f0fbff';
      for(const cut of cuts) {
        const r=radius*cut.radius;
        const half=Math.min(w,h)*cut.length*(1+t*.6)*.5;
        ctx.globalAlpha=.82*alpha*cut.opacity;
        ctx.lineWidth=cut.width;
        ctx.beginPath();
        ctx.moveTo(cut.x*(r-half),cut.y*(r-half));
        ctx.lineTo(cut.x*(r+half),cut.y*(r+half));
        ctx.stroke();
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
  return {setVolume,start,update,stop,arc,
    burst:(kind,distance,pan)=>effects?.burst(kind,distance,pan),
    slide:speed=>effects?.slide(speed),
    step:(side,run,bend)=>effects?.step(side,run,bend)
  };
}
