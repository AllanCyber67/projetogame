// Traços radiais apenas na periferia da visão.
export function createWind() {
  const canvas=document.createElement('canvas');
  canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
  document.body.append(canvas);
  const ctx=canvas.getContext('2d');
  const lines=Array.from({length:54},()=>({
    angle:Math.random()*Math.PI*2,phase:Math.random(),speed:1.6+Math.random()*1.4
  }));
  let audio,noise,gain,level=0,phase=0;
  function start() {
    if (!window.AudioContext) return;
    if (audio) return audio.resume();
    audio=new AudioContext();
    noise=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);
    const samples=noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i]=2*Math.random()-1;
    const source=audio.createBufferSource();
    source.buffer=noise;
    source.loop=true;
    const filter=audio.createBiquadFilter();
    filter.type='lowpass';
    filter.frequency.value=850;
    gain=audio.createGain();
    gain.gain.value=0;
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start();
  }
  function update(speed,dt) {
    const target=Math.min(1,Math.max(0,(speed-9.5)/1.3));
    if (!target && !level) return;
    level+=(target-level)*(1-Math.exp(-dt*10));
    if (!target && level<.005) level=0;
    if (gain) gain.gain.setTargetAtTime(.20*level,audio.currentTime,.055);
    if (canvas.width!==innerWidth || canvas.height!==innerHeight) {
      canvas.width=innerWidth;
      canvas.height=innerHeight;
    }
    ctx.clearRect(0,0,innerWidth,innerHeight);
    phase+=dt;
    const w=innerWidth/2,h=innerHeight/2;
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
    level=0;
    if (gain) gain.gain.setTargetAtTime(0,audio.currentTime,.02);
    ctx.clearRect(0,0,canvas.width,canvas.height);
  }
  function burst(shot=false) {
    if(!audio) return;
    const source=audio.createBufferSource(),filter=audio.createBiquadFilter();
    const volume=audio.createGain(),now=audio.currentTime;
    source.buffer=noise;
    filter.frequency.setValueAtTime(shot?4800:2400,now);
    filter.frequency.exponentialRampToValueAtTime(shot?140:900,now+(shot?.11:.03));
    volume.gain.setValueAtTime(shot?.46:.12,now);
    volume.gain.exponentialRampToValueAtTime(.0001,now+(shot?.34:.055));
    source.connect(filter).connect(volume).connect(audio.destination);
    source.start();
    source.stop(now+.35);
    if(shot) {
      const thump=audio.createOscillator(),body=audio.createGain();
      thump.frequency.setValueAtTime(175,now);
      thump.frequency.exponentialRampToValueAtTime(48,now+.1);
      body.gain.setValueAtTime(.34,now);
      body.gain.exponentialRampToValueAtTime(.0001,now+.24);
      thump.connect(body).connect(audio.destination);
      thump.start(now);
      thump.stop(now+.25);
    }
  }
  return {start,update,stop,burst};
}
