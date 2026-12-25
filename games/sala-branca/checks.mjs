import {Player} from './motion.js';

export function check() {
  function assert(ok,label) {
    if (!ok) throw Error(label);
  }
  function walk(p,n,input) {
    for(let i=0;i<n;i++) p.step(input);
  }
  for(const x of [-7,7]) {
    const p=Object.assign(new Player(),{x,z:11});
    for(const z of [-1,1]) {
      for(let i=0;i<215;i++) {
        p.step({z,run:true});
        assert(p.grounded,'perdeu apoio');
      }
      assert(Math.abs(p.y-(z<0?3.6:0))<.001,'altura da rota');
    }
  }
  const locked=new Player();
  walk(locked,40,{jump:true,crouch:true});
  assert(locked.grounded && locked.bend===1,"sem salto ao agachar");
  locked.step({jump:true});
  assert(locked.grounded,"sem salto enquanto levanta");
  walk(locked,40,{});
  locked.step({jump:true});
  assert(!locked.grounded,"salto em pé");
  while (!locked.grounded) locked.step({crouch:true});
  assert(locked.bend===0,"sem agachar durante o salto");
  const pose=new Player();
  walk(pose,18,{crouch:true});
  assert(Math.abs(pose.height-1.305)<.001 && pose.eye<1.53,"descida gradual");
  walk(pose,20,{crouch:true});
  walk(pose,18,{});
  assert(Math.abs(pose.height-1.305)<.001,"subida gradual");
  const p=new Player();
  walk(p,200,{z:-1,run:true});
  assert(p.z>=8.32 && p.z<8.4,'entrada');
  walk(p,150,{z:-1,crouch:true});
  p.step({jump:true});
  for(let i=0;i<120;i++) {
    p.step({});
    assert(p.height<1 && p.y+p.height<=1.20001,'teto');
  }
  walk(p,600,{z:-1});
  assert(p.height===1.65 && p.z<-5 && p.y===0,'saída sob passarela');
  const q=Object.assign(new Player(),{x:15,z:12.5});
  q.step({jump:true});
  walk(q,8,{z:-1,run:true});
  assert(q.y<.42 && q.z>=12.32,'borda durante subida');
  walk(q,42,{z:-1});
  walk(q,50,{});
  assert(q.y===.6,'pouso');
  const edge=Object.assign(new Player(),{x:0,z:-2.95,y:3.6});
  edge.step({jump:true,z:-1,run:true});
  walk(edge,63,{z:-1,run:true});
  walk(edge,60,{});
  assert(edge.y===4.05,"salto entre plataformas");
  const under=Object.assign(new Player(),{x:15,z:-1});
  under.step({jump:true});
  let peak=0;
  for(let i=0;i<120;i++) {
    under.step({});
    peak=Math.max(peak,under.y);
  }
  assert(Math.abs(peak-.43)<.0001 && under.y===0,"impacto em pé");
  const r=new Player();
  walk(r,120,{x:1,z:1});
  assert(Math.abs(Math.hypot(r.x,r.z-17)-3.4)<1e-6,'diagonal');
  walk(r,900,{x:1,z:1,run:true});
  assert([r.x,r.z].every(v=>v<=23.68 && v>23.61),'canto');
}
check();
