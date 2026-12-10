export function createWatcherAudio() {
  let context=null,master,breath,loopNoise,lastCry=-100;
  function unlock(){
    if(!context){
      const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return;
      context=new Audio();master=context.createGain();master.gain.value=.16;master.connect(context.destination);
      const buffer=context.createBuffer(1,context.sampleRate*2,context.sampleRate),data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      loopNoise=buffer;
      const source=context.createBufferSource();source.buffer=buffer;source.loop=true;
      const filter=context.createBiquadFilter();filter.type="lowpass";filter.frequency.value=450;
      breath=context.createGain();breath.gain.value=0;source.connect(filter).connect(breath).connect(master);source.start();
    }
    context.resume().catch(()=>{});
  }
  function cry(distance=10,propagation={gain:1,cutoffHz:14000}){
    if(!context||context.state!=="running"||context.currentTime-lastCry<.6)return;
    const t=context.currentTime;lastCry=t;
    const noise=context.createBufferSource();noise.buffer=loopNoise;noise.loop=true;
    const filter=context.createBiquadFilter();filter.type="bandpass";filter.frequency.setValueAtTime(850,t);filter.frequency.exponentialRampToValueAtTime(320,t+1.5);filter.Q.value=2;
    const distortion=context.createWaveShaper(),curve=new Float32Array(512);
    for(let i=0;i<512;i++){const x=i/256-1;curve[i]=Math.tanh(x*6);}distortion.curve=curve;
    const gain=context.createGain();gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.9*(propagation.gain??1)/(1+distance*.055),t+.09);gain.gain.exponentialRampToValueAtTime(.001,t+1.7);
    const throat=context.createOscillator();throat.type="sawtooth";throat.frequency.setValueAtTime(78,t);throat.frequency.exponentialRampToValueAtTime(38,t+1.6);
    const throatGain=context.createGain();throatGain.gain.value=.25;throat.connect(throatGain).connect(distortion);
    const air=context.createBiquadFilter();air.type="lowpass";air.frequency.value=propagation.cutoffHz??14000;noise.connect(filter).connect(distortion).connect(gain).connect(air).connect(master);noise.start();throat.start();noise.stop(t+1.8);throat.stop(t+1.8);
    noise.onended=()=>{noise.disconnect();air.disconnect();filter.disconnect();distortion.disconnect();gain.disconnect();throatGain.disconnect();};
  }
  return {unlock,cry,
    update(elapsed,exhaustion,hunting,distance,active,propagation){
      if(!context)return;
      const pulse=Math.max(0,Math.sin(elapsed*(2.1+exhaustion*2.7)));
      breath.gain.setTargetAtTime(active?exhaustion*.22*pulse:0,context.currentTime,.08);
      if(active&&hunting&&context.currentTime-lastCry>2.8)cry(distance,propagation);
    },
  };
}
