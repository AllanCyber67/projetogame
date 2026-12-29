// Camadas curtas sobre o mesmo ruído, com pontos de partida diferentes a cada toque.
export function createEffects(ctx,noise,master=ctx.destination) {
  let suppressed;
  fetch(new URL('./suppress.wav',import.meta.url)).then(r=>r.arrayBuffer())
    .then(data=>ctx.decodeAudioData(data)).then(buffer=>suppressed=buffer).catch(()=>{});
  const mix=ctx.createDynamicsCompressor();
  mix.threshold.value=-9;
  mix.knee.value=6;
  mix.ratio.value=7;
  mix.attack.value=.002;
  mix.release.value=.11;
  mix.connect(master);

  function layer(start,length,level,from,to,tone=false,pan=0) {
    const src=tone?ctx.createOscillator():ctx.createBufferSource();
    const gain=ctx.createGain();
    let output=src;
    if(!tone) {
      src.buffer=noise;
      output=ctx.createBiquadFilter();
      output.type='lowpass';
      src.connect(output);
    }
    output.frequency.setValueAtTime(from,start);
    output.frequency.exponentialRampToValueAtTime(to,start+length*.46);
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(level,start+.002);
    gain.gain.exponentialRampToValueAtTime(.0001,start+length);
    output.connect(gain);
    if(pan) {
      const stereo=ctx.createStereoPanner();
      stereo.pan.value=pan;
      gain.connect(stereo).connect(mix);
    } else gain.connect(mix);
    if(tone) src.start(start);
    else src.start(start,Math.random()*(noise.duration-length));
    src.stop(start+length);
  }

  function step(side,run,bend) {
    const t=ctx.currentTime,pan=side*.16;
    const power=(.09+.085*run)*(1-.62*bend);
    const pitch=.89+Math.random()*.22;
    layer(t,.15,power*.57,122*pitch,61,true,pan);
    layer(t,.16,power,620*pitch,160,false,pan);
    layer(t+.052-.02*run,.13,power*.26,850*pitch,230,false,pan);
  }

  function burst(kind,distance=0,pan=0,muffled=false,echo=1,speed=1) {
    const t=ctx.currentTime,pitch=.93+Math.random()*.14;
    const level=(muffled?.57:1)/(1+.084*distance);
    if(kind==='caster'){
      layer(t,.18,.14*speed,440,105);
      for(const offset of [0,.045,.102]) layer(t+offset,.037,.08*speed,1200*pitch,240);
      layer(t+.06,.08,.022*speed,790*pitch,615,true);
      return;
    }
    if(kind==='locked'){
      for(const offset of [0,.075,.192]){
        layer(t+offset,.045,.21,2800,590);
        layer(t+offset,.083,.16,182,68,true);
      }
      layer(t+.207,.14,.085,710,410,true);
      return;
    }
    if(kind==='denied'){
      layer(t,.105,.14,360,292,true);
      layer(t+.114,.18,.15,228,156,true);
      return;
    }
    if(kind==='dryFire'){
      layer(t,.023,.26,5600,1900);
      layer(t+.009,.04,.15,1850,480);
      layer(t+.012,.045,.057,690,310,true);
      return;
    }
    if(kind==='servo'){
      const motor=level*speed;
      for(const [freq,power] of [[330,.038],[660,.012]]){
        const osc=ctx.createOscillator(),env=ctx.createGain();
        osc.frequency.value=freq*(.65+.35*speed);
        env.gain.setValueAtTime(0,t);
        env.gain.linearRampToValueAtTime(power*motor,t+.055);
        env.gain.linearRampToValueAtTime(0,t+.17);
        osc.connect(env).connect(mix);
        osc.start(t); osc.stop(t+.17);
      }
      layer(t,.14,.038*motor,1850,910);
      return;
    }
    if(kind==='cameraBreak'){
      layer(t,.49,1.1*level,7900,510);
      layer(t,.33,.69*level,192,43,true);
      for(let i=0;i<9;i++){
        const at=t+.04+i*.043, f=2100+Math.random()*4200;
        layer(at,.12,.15*level,8000,1700);
        layer(at,.19,.049*level,f,f*.93,true);
      }
      return;
    }
    if(kind==='detect'){
      layer(t,.22,.56*level,3800,1550);
      layer(t,.24,.21*level,310,83,true);
      for(let i=1;i<=5;i++) layer(t+.04*i,.085,.085*i*level,2600,490);
      return;
    }
    if(kind==='slam'){
      layer(t,.63,1.32*level,3200,165);
      layer(t,.78,.9*level,109,36,true);
      for(const delay of [0,.13,.29]){
        const gain=level/(1+delay*17);
        layer(t+delay,.88,.19*gain,428,410,true);
        layer(t+delay,.48,.58*gain,1340,170);
      }
      return;
    }
    if(kind==='railCatch' || kind==='railGrip' || kind==='ledgeGrip') {
      const catchRail=kind==='railCatch',power=catchRail?1:.54;
      layer(t,.13,.23*power,1560*pitch,260,false,pan);
      layer(t,.14,.116*power,160*pitch,70,true,pan);
      if(kind!=='ledgeGrip') {
        layer(t+.004,.27,.044*power,458,434,true,pan);
        layer(t+.003,.15,.02*power,1070,1025,true,pan);
      }
      if(catchRail) layer(t+.058,.11,.13,1020,195,false,-pan);
      return;
    }
    if(kind==='railSlip' || kind==='pullUp') {
      const slide=kind==='railSlip';
      layer(t,slide?.26:.31,slide?.046:.096,slide?1150:770,190,false,pan);
      layer(t+.048,.16,.042,480,130,false,-pan);
      return;
    }
    if(kind==='wall') {
      layer(t,.046,.53*level,10900*pitch,1450,false,pan);
      layer(t,.128,.23*level,510*pitch,99,true,pan);
      layer(t+.015,.22,.075*level,2760*pitch,2050,true,pan);
      layer(t+.063*echo,.33*echo,.17*level,2400,190,false,-pan*.65);
      return;
    }
    if(kind===true || kind==='rifle') {
      layer(t,.064,.34*level,305,72,true,pan);
      for(const [delay,gain] of [[.086,.22],[.164,.13],[.296,.073]])
        layer(t+delay*echo,.49*echo,gain*level,muffled?670:3200/(1+delay*6),125,false,delay<.15?-.7:.65);
    }
    if(kind==='rifle') {
      layer(t,.078,.52*level,muffled?1400:9200,510,false,pan);
      layer(t,.22,.55*level,1950,105,false,pan);
      layer(t,.24,.35*level,146,43,true,pan);
      layer(t+.074,.41,.13*level,1190,120,false,pan);
      return;
    }
    if(kind==='whiz') {
      const force=.45+.55*Math.max(0,1-distance/1.55);
      layer(t,.036,.45*force,12400,3400,false,pan);
      layer(t,.18,.29*force,6500,390,false,pan);
      layer(t+.006,.118,.072*force,2140*pitch,470,true,pan);
      return;
    }
    if(kind==='swing' || kind==='punch') {
      layer(t,.14,.12,710,200);
      if(kind==='punch') {
        layer(t,.16,.46*level,177,48,true);
        layer(t,.051,.27*level,4700,980,false);
        layer(t+.026,.15,.17*level,870,140,false);
        layer(t,.089,.35,2580,175);
      }
      return;
    }
    if(kind==='dispatch') {
      layer(t,.24,.08*level,1820,610,false,pan);
      layer(t,.08,.046*level,890,790,true,pan);
      layer(t+.12,.16,.043*level,620,590,true,pan);
      return;
    }
    if(kind==='guardStep' || kind==='guardRun') {
      const power=(kind==='guardRun'?.29:.21)*level;
      layer(t+.024,.127,power*.28,520*pitch,86,true,pan);
      layer(t+.073,.071,power*.41,1620*pitch,430,false,pan);
      layer(t,.11,power*.43,157*pitch,74,true,pan);
      layer(t,.105,power,(muffled?520:1050)*pitch,290,false,pan);
      layer(t+.043,.09,power*.36,720*pitch,180,false,pan);
      return;
    }
    if(kind==='guardReady') {
      layer(t,.21,.12*level,1120,280,false,pan);
      layer(t+.08,.042,.19*level,2400,790,false,pan);
      layer(t+.145,.06,.16*level,1500,450,false,pan);
      return;
    }
    if(kind==='guardWake' || kind==='guardSearch' || kind==='guardSpot') {
      const search=kind==='guardSearch',spot=kind==='guardSpot';
      const power=level*(spot?.112:.085);
      // Estalo de atenção, inflexão de dúvida ou ataque curto de confirmação.
      layer(t,.052,power,1850,360,false,pan);
      if(search) {
        layer(t,.105,power*.72,345,318,true,pan);
        layer(t+.079,.19,power*.66,392,517,true,pan);
      } else if(spot) {
        layer(t,.17,power,875,445,true,pan);
        layer(t+.035,.135,power*.46,1280,670,true,pan);
      } else {
        // Apito curto com ataque de ar, subida rápida e leve queda no fim.
        const volume=.154/(1+(distance/8)**1.65);
        const whistle=ctx.createOscillator(),gain=ctx.createGain(),stereo=ctx.createStereoPanner();
        stereo.pan.value=pan;
        whistle.frequency.setValueAtTime(1190,t);
        whistle.frequency.exponentialRampToValueAtTime(1880,t+.047);
        whistle.frequency.linearRampToValueAtTime(1920,t+.145);
        whistle.frequency.exponentialRampToValueAtTime(1690,t+.225);
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(volume,t+.018);
        gain.gain.linearRampToValueAtTime(volume*.78,t+.156);
        gain.gain.exponentialRampToValueAtTime(.0001,t+.255);
        whistle.connect(gain).connect(stereo).connect(mix);
        whistle.start(t);
        whistle.stop(t+.26);
        layer(t,.18,volume*.48,3150,1610,false,pan);
      }
      return;
    }
    if(kind==='lever') {
      layer(t,.09,.21,2400,330);
      layer(t+.035,.32,.145,510,125);
      for(const delay of [.092,.177,.236]) layer(t+delay,.071,.12,1500,300);
      layer(t+.305,.38,.29,136,51,true);
      layer(t+.31,.23,.31,2100,180);
      layer(t+.334,.33,.031,595,535,true);
      return;
    }
    if(kind==='relay') {
      layer(t,.086,.21,3000,520);
      layer(t+.026,.18,.075,129,72,true);
      return;
    }
    if(kind==='short') {
      for(let i=0;i<5;i++) layer(t+i*.029,.063,.14*pitch,4600*pitch,890);
      layer(t,.23,.047,1390,230,true);
      return;
    }
    if(kind==='hum') {
      // Duas cornetas desafinadas, com subida lenta e desaceleração do rotor.
      const phase=distance;
      const rotor=t=>183+225*Math.sin(Math.PI*Math.min(1,t/5))**1.4;
      for(const ratio of [1,1.021]) {
        const osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
        osc.type='sawtooth';
        osc.frequency.setValueAtTime(rotor(phase)*ratio,t);
        osc.frequency.linearRampToValueAtTime(rotor(phase+.39)*ratio,t+.39);
        filter.type='lowpass';
        filter.frequency.value=1200;
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(.049,t+.14);
        gain.gain.setValueAtTime(.049,t+.25);
        gain.gain.linearRampToValueAtTime(0,t+.39);
        osc.connect(filter).connect(gain).connect(mix);
        osc.start(t);osc.stop(t+.4);
      }
      return;
    }
    if(kind==='fieldOn' || kind==='fieldOff') {
      const on=kind==='fieldOn';
      layer(t,1.65,.145,on?53:176,on?157:42,true);
      layer(t+.045,1.22,.061,on?330:940,on?940:122,true);
      layer(t,.89,.17,on?280:2300,on?2550:180);
      return;
    }
    if(kind==='grind') {
      // Fatias sobrepostas acompanham a velocidade e param junto com a simulação.
      const speed=distance;
      layer(t,.71,.28+.32*speed,440+speed*910,155+speed*450);
      layer(t,.49,.098+speed*.094,54+speed*31,44+speed*30,true);
      layer(t+.035,.25,.012+speed*.024,310*pitch,288*pitch,true);
      if(speed>.45) layer(t+.09,.31,.12*speed,1900,230);
      return;
    }
    if(kind==='lock') {
      layer(t,1.85,.95,112,33,true);
      layer(t,1.24,1.16,480,72);
      for(let i=1;i<=8;i++) {
        const delay=.165*i+.013*(i%3), power=.76*Math.pow(.73,i);
        const pan=i%2?.68:-.68;
        layer(t+delay,1.32,power,1450/(1+i*.32),98,false,pan);
        layer(t+delay,1.6,power*.5,87,48,true,-pan);
        layer(t+delay+.06,1.25,power*.11,226,218,true,pan);
      }
      layer(t,.91,.88,2350,113);
      layer(t+.085,.52,.51,960,140);
      layer(t+.1,1.2,.037,415,395,true);
      return;
    }
    if(kind==='call') {
      layer(t,.075,.14,2600,620);
      layer(t+.035,.16,.033,840,820,true);
      return;
    }
    if(kind==='motor') {
      layer(t,2.2,.082,66,107,true);
      layer(t,2.2,.19,270,510);
      return;
    }
    if(kind==='doors') {
      layer(t,.74,.13,1150,310);
      layer(t+.57,.2,.09,104,56,true);
      return;
    }
    if(kind==='chime') {
      layer(t,.78,.045,880,880,true);
      layer(t+.12,.68,.021,1320,1320,true);
      return;
    }
    if(kind==='ring') {
      const ring=ctx.createOscillator(), level=ctx.createGain();
      ring.frequency.setValueAtTime(2370,t);
      level.gain.setValueAtTime(0,t);
      level.gain.linearRampToValueAtTime(.009,t+.16);
      level.gain.exponentialRampToValueAtTime(.00001,t+2.4);
      ring.connect(level).connect(master);
      ring.start(t);
      ring.stop(t+2.41);
    } else if(kind==='land') {
      const force=.45+.55*distance;
      layer(t,.26,.26*force,140*pitch,48,true);
      layer(t,.23,.55*force,1040*pitch,180);
      layer(t+.042,.19,.29*force,760*pitch,160);
    } else if(kind==='head' || kind==='body') {
      const body=kind==='body';
      const hit=t+.063+Math.min(.055,distance/340);
      const v=.34+.16*level;
      layer(hit,.095,(body?.43:.60)*v,body?2800:7100,490);
      layer(hit,body?.22:.17,.40*v,(body?185:260)*pitch,body?52:73,true);
      // Estalo seguido por respingos irregulares.
      for(let i=0;i<7;i++) {
        const at=hit+.018+i*.019+Math.random()*.014;
        const f=(470+Math.random()*800)*(body?.64:1);
        layer(at,.075,v*.39,f*2,210);
        layer(at,.048,v*.086,f,155,true);
      }
    } else if(kind==='suppressed' && suppressed) {
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      src.buffer=suppressed;
      src.playbackRate.value=.94+.05*Math.random();
      filter.frequency.value=muffled?980:Math.max(2600,14800-distance*380);
      const gain=ctx.createGain(),stereo=ctx.createStereoPanner();
      gain.gain.value=.88*level;
      stereo.pan.value=pan;
      src.connect(filter).connect(gain).connect(stereo).connect(mix);
      const echo=ctx.createDelay(),tail=ctx.createGain();
      echo.delayTime.value=.064;
      tail.gain.value=.13;
      gain.connect(echo).connect(tail).connect(stereo);
      src.start(t);
      layer(t,.115,.095*level,158,58,true,pan);
    } else if(kind==='suppressed') {
      layer(t,.15,.17*level,225*pitch,58,true,pan);
      layer(t,.18,.29*level,(muffled?640:1320)*pitch,210,false,pan);
      layer(t+.035,.055,.105*level,muffled?920:4400,650,false,pan);
      layer(t+.083,.07,.075*level,muffled?840:2900,510,false,pan);
    } else if(kind===true) {
      layer(t,.13,.88*level,11200*pitch,1700);
      layer(t,.32,.76*level,2200*pitch,210);
      layer(t,.31,.43*level,154*pitch,46,true);
      layer(t+.059,.09,.26*level,5800,750);
      for(const side of [-1,1])
        layer(t+(.095+side*.019)*echo,.66*echo,.16*level,2550,310,false,side*.67);
    } else layer(t,.055,.12,2400,900);
  }
  let friction;
  function slide(speed) {
    const t=ctx.currentTime;
    if(speed<.3) {
      if(!friction) return;
      friction.volume.gain.setTargetAtTime(0,t,.018);
      friction.src.stop(t+.12);
      friction=null;
      return;
    }
    if(!friction) {
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain();
      src.buffer=noise;
      src.loop=true;
      filter.type='bandpass';
      filter.Q.value=.55;
      volume.gain.value=0;
      src.connect(filter).connect(volume).connect(mix);
      src.start(t,Math.random());
      friction={src,filter,volume};
      layer(t,.19,.024,590,180);
    }
    const strength=Math.min(1,speed/12);
    friction.filter.frequency.setTargetAtTime(170+220*strength,t,.04);
    friction.volume.gain.setTargetAtTime(.01+.022*strength,t,.075);
  }
  return {step,burst,slide};
}
