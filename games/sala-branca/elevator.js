import {meshAim} from './interaction.js';
import * as T from '../novo-jogo/vendor/three.module.js';
import {pieces,lift} from './room.js';
import {box,group} from './pistol.js';

const gold=0xe3ab25,coal=0x1c242b,steel=0x66717c,iron=0x404a55;
const {x,height,floor,rails}=lift;
const ground=.11;
export function liftDrive() {
  let start=ground,target=ground,time=0;
  function request(y,p) {
    if(target!==floor.top || y===target || p.impact || p.climb) return false;
    if(Math.abs(p.x-x)<2.32 && p.z<15.33 && p.z>10.68 &&
      (!p.grounded || Math.abs(p.y-floor.top)>.01)) return false;
    start=floor.top;
    target=y;
    time=0;
    return true;
  }
  function step(p,dt) {
    if(floor.top===target) return;
    const inside=Math.abs(p.x-x)<2.32 && p.z>10.68 && p.z<15.32;
    const aboard=inside && p.y>=floor.top-.001 && p.y<floor.top+2;
    // Evita esmagamento sob a passarela ou sob a plataforma.
    if(inside && (p.impact || p.climb || (aboard && target>start && p.z>14.68 && p.y<height-.3 && p.y+p.height+.36>=height) ||
       (target<start && p.y<floor.top-.001 && p.y+p.height+.45>=floor.top))) return;
    time+=dt;
    const t=T.MathUtils.smoothstep(time,.3,4.6);
    const next=t===1?target:start+(target-start)*t;
    const dy=next-floor.top;
    if(aboard && ((p.grounded && p.y-floor.top<.001) || p.y<next)) {
      p.eye+=next-p.y;
      p.y=next;
    }
    floor.top=next;
    for(const rail of rails) rail.top+=dy;
  }
  return {request,step,get moving(){return target!==floor.top;},get target(){return target;}};
}

function key(parent,y,direction) {
  const base=box(parent,coal,.36,.29,.08,0,y,.035);
  const face=box(base,0x374752,.32,.256,.032,0,0,.048);
  face.material=face.material.clone();
  for(const side of [-1,1]) {
    box(base,0xffe3a0,.14,.036,.014,side*.052,0,.072).rotation.z=-side*direction*.79;
  }
  return {base,face,destination:direction>0?height:ground};
}

export function createElevator(scene,solids,camera,p,click) {
  const drive=liftDrive(),deck=group(scene),buttons=[];
  deck.position.set(x,ground,13);
  const moving=[floor,...rails].map(piece=>{
    const mesh=solids[pieces.indexOf(piece)];
    mesh.userData.door=true;
    if(piece!==floor) mesh.visible=false;
    return {mesh,piece};
  });
  const tread=new T.InstancedMesh(new T.BoxGeometry(.074,.009,.026),
    new T.MeshStandardMaterial({color:0x78818a,metalness:.35}),24*24);
  const matrix=new T.Matrix4();
  for(let i=0;i<24;i++) for(let j=0;j<24;j++) {
    matrix.makeRotationY((i%2?1:-1)*.65).setPosition((i-11.5)*.146,.028,(j-11.5)*.14);
    tread.setMatrixAt(i*24+j,matrix);
  }
  deck.add(tread);
  for(const s of [-1,1]) {
    for(const k of [-1,1]) box(deck,iron,1.79,.025,1.7,s*.92,.012,k*.89);
    for(const z of [-1.86,-.64,.64,1.86]) box(deck,gold,.069,.70,.069,s*1.94,.35,z);
    for(const y of [.29,.69]) {
      box(deck,gold,.076,.066,3.8,s*1.94,y,0);
      box(deck,gold,1.52,.066,.066,s*1.2,y,-1.49);
    }
    box(deck,gold,.068,.69,.068,s*.46,.345,-1.49);
    box(deck,steel,.15,.13,3.96,s*1.9,.065,0);
    box(scene,coal,.19,18.68,.1,x+s*.68,9.35,11.045);
    box(scene,steel,.052,18.68,.07,x+s*.68,9.35,11.13);
    for(let n=0;n<8;n++) {
      box(scene,iron,1.19,2.18,.047,x+s*1.17,1.17+n*2.31,11.007);
      box(scene,steel,.66,.053,.054,x+s*1.2,1.99+n*2.31,11.05);
    }
    for(let j=0;j<2;j++) {
      const y=j?height:0;
      const call=group(scene);
      call.position.set(x+s*2.17,y+1.23,j?15.52:15.29);
      buttons.push(key(call,0,j?1:-1));
    }
  }
  for(let i=0;i<18;i++) box(scene,steel,.83,.085,.065,x,i+1,11.44);
  for(let i=-9;i<=9;i++) box(deck,gold,.096,.012,.191,i*.19,.015,1.87).rotation.y=-.5;
  box(deck,iron,.42,1.1,.24,0,.55,-1.32);
  box(deck,coal,1.12,.81,.23,0,1.21,-1.31);
  box(deck,steel,1.06,.74,.055,0,1.21,-1.17);
  const controls=group(deck);
  controls.position.set(0,1.21,-1.13);
  for(const s of [-1,1]) buttons.push(key(controls,s*.167,s));
  const indicators=[-1,1].map(s=>{
    const light=box(controls,0xffffff,.075,.075,.035,.36,s*.167,.03);
    light.material=new T.MeshBasicMaterial();
    return light;
  });
  const ray=new T.Raycaster(),center=new T.Vector2();
  function focus() {
    if(Math.abs(p.x-x)>5 || p.z<9 || p.z>18) return;
    camera.updateMatrixWorld();
    ray.setFromCamera(center,camera);
    let selected,best=Infinity;
    for(const button of buttons) {
      const hit=ray.intersectObject(button.base,false)[0];
      const score=hit && hit.distance<2.65 && !(ray.intersectObjects(solids,false)[0]?.distance<hit.distance)
        ? -1:meshAim(ray.ray,button.base,2.65,solids);
      if(score<best) {best=score;selected=button;}
    }
    for(const button of buttons) button.face.material.color.set(button===selected?gold:0x374752);
    return selected;
  }
  function press() {
    const button=focus();
    if(!button) return false;
    if(drive.request(button.destination,p)) click();
    return true;
  }
  function step(dt) {
    const running=drive.moving;
    drive.step(p,dt);
    if(running && !drive.moving) click();
    if(!running) return;
    for(const {piece,mesh} of moving) {
      mesh.position.y=piece.top-piece.thickness/2;
      mesh.updateMatrixWorld();
    }
    deck.position.y=floor.top;
    deck.updateMatrixWorld();
    indicators.forEach((light,i)=>light.material.color.set(
      drive.target===(i?height:ground)?(drive.moving?gold:0xa5f8cc):coal));
  }
  indicators[0].material.color.set(0xa5f8cc);
  indicators[1].material.color.set(coal);
  return {step,focus,press};
}
