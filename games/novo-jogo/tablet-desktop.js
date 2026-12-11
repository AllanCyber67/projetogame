import * as THREE from './vendor/three.module.js';
import {createDesktopApps} from './terminal-apps.js';
import {paintGPS} from './gps.js';
import {formatGameTime,GAME_START} from './game-clock.js';
export const TABLET_UI=Object.freeze({width:1024,height:640,header:44,contentScale:596/640});
const BUTTONS=[{id:'home',label:'RADAR',x:12,w:132},{id:'macronet',label:'MACRONET',x:156,w:182},{id:'central',label:'CENTRAL',x:350,w:174},{id:'cmd',label:'CMD',x:536,w:126},{id:'close',label:'[ E ]',x:938,w:74}];
export function createTabletDesktop(display,{canvasFactory=()=>document.createElement('canvas'),landmarks,onClose=()=>{}}={}){
 const canvas=canvasFactory(),appCanvas=canvasFactory(),mapCanvas=canvasFactory(),hidden=new THREE.Group();
 canvas.width=1024;canvas.height=640;mapCanvas.width=mapCanvas.height=256;
 const ctx=canvas.getContext('2d'),mapCtx=mapCanvas.getContext('2d'),base=createDesktopApps(hidden,appCanvas,null,{tablet:true});
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;
 const layer=new THREE.Mesh(new THREE.PlaneGeometry(1.16,.72),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));layer.position.z=.001;display.add(layer);
 let mode='home',pressed=null,pointer={x:0,y:0},open=false,stamp='',revision=-1,lastDraw=-Infinity;
 let reading={player:{x:0,z:0},heading:0,elapsed:0,now:GAME_START};
 const hit=(x,y)=>y>=4&&y<40?BUTTONS.find(b=>x>=b.x&&x<b.x+b.w):null;
 const local=(x,y)=>({x,y:(y-TABLET_UI.header)/TABLET_UI.contentScale});
 const api=Object.create(base);
 Object.assign(api,{
  getMode:()=>mode,
  showHome(){mode='home';base.cancel();base.setViewed(false);stamp='';},
  launch(id){base.cancel();base.central.blurFields();base.cmd.blurBalance();base.macronet.blur();if(!base.launch(id))return false;mode='apps';base.setViewed(open);stamp='';return true;},
  setViewed(value){open=value;base.setViewed(open&&mode==='apps');},
  context(){return false;},
  down(x,y){pointer={x,y};pressed=hit(x,y)?.id??null;if(y<TABLET_UI.header)return;if(mode==='apps'){const p=local(x,y);base.down(p.x,p.y);}},
  move(x,y){pointer={x,y};if(mode==='apps'&&!pressed){const p=local(x,y);base.move(p.x,p.y);}},
  up(now){if(pressed){const id=pressed;pressed=null;if(hit(pointer.x,pointer.y)?.id===id){if(id==='close')onClose();else if(id==='home')api.showHome();else api.launch(id);}return;}if(mode==='apps')base.up(now);},
  cancel(){pressed=null;base.cancel();},
  wheel(delta){return mode==='apps'?base.wheel(delta):false;},
  update(now=GAME_START,seconds=0,state=null){
   if(state)reading={...reading,...state,now};else reading.now=now;
   base.update(now,seconds);
   const time=formatGameTime(now),key=mode+time.time+base.session.snapshot.unread+base.session.snapshot.installed;
   if(!open)return;
   if(key===stamp&&revision===base.revision&&(mode!=='home'||reading.elapsed-lastDraw<.1))return;
   stamp=key;revision=base.revision;lastDraw=reading.elapsed;
   ctx.fillStyle='#101a16';ctx.fillRect(0,0,1024,640);
   if(mode==='apps'){
    ctx.save();ctx.filter='grayscale(1) sepia(.45)';ctx.drawImage(appCanvas,0,0,1024,640,0,44,1024,596);ctx.restore();
   }else{
    ctx.strokeStyle='#3b4a3b';ctx.lineWidth=1;ctx.strokeRect(24.5,64.5,974,550);
    ctx.fillStyle='#bbc8a8';ctx.font='18px monospace';ctx.textAlign='left';ctx.fillText('NAVEGAÇÃO // UNIDADE 01',48,102);
    paintGPS(mapCtx,reading.player,reading.heading,reading.elapsed,false,landmarks);
    ctx.save();ctx.filter='grayscale(1) sepia(.65)';ctx.imageSmoothingEnabled=false;ctx.drawImage(mapCanvas,70,130,432,432);ctx.restore();
    ctx.fillStyle='#a6b497';ctx.font='16px monospace';ctx.fillText(time.date,580,154);ctx.font='bold 40px monospace';ctx.fillText(time.time,578,206);
    ctx.font='16px monospace';ctx.fillText('POSIÇÃO',580,278);ctx.fillText(`X ${reading.player.x.toFixed(1)}`,580,314);ctx.fillText(`Z ${reading.player.z.toFixed(1)}`,580,346);
    // The three applications remain the only factory-installed launchers.
    for(const [i,id]of ['macronet','central','cmd'].entries()){
     const x=580+i*124;ctx.strokeStyle='#65725a';ctx.strokeRect(x,410,106,96);ctx.fillStyle='#cad4b3';ctx.textAlign='center';ctx.font='bold 26px monospace';ctx.fillText(id==='cmd'?'>_':id==='central'?'[C]':'(@)',x+53,450);ctx.font='12px monospace';ctx.fillText(id.toUpperCase(),x+53,484);
    }
    if(base.session.snapshot.installed){ctx.textAlign='left';ctx.font='14px monospace';ctx.fillStyle='#c3cdaa';ctx.fillText('[ CLIMA_AR ]',580,558);}
   }
   // Subtle phosphor scanlines, drawn procedurally over a plain screen.
   ctx.fillStyle='#00000018';for(let y=45;y<640;y+=3)ctx.fillRect(0,y,1024,1);
   ctx.fillStyle='#253126';ctx.fillRect(0,0,1024,44);
   ctx.font='bold 15px monospace';ctx.textAlign='center';
   for(const b of BUTTONS){ctx.strokeStyle='#738066';ctx.strokeRect(b.x+.5,5.5,b.w-1,33);ctx.fillStyle='#d0d7bc';ctx.fillText(b.label,b.x+b.w/2,28);}
   ctx.fillStyle='#c3cdaa';ctx.font='16px monospace';ctx.fillText(time.time,798,28);
   const unread=base.session.snapshot.unread;if(unread){ctx.fillStyle='#d2b265';ctx.beginPath();ctx.arc(510,11,10,0,Math.PI*2);ctx.fill();ctx.fillStyle='#121a13';ctx.font='bold 12px monospace';ctx.fillText(String(unread),510,15);}
   texture.needsUpdate=true;
  },
 });
 // Home launchers use the same press/release rules as the header.
 const down=api.down,up=api.up;let homePress=null;
 api.down=(x,y)=>{homePress=null;if(mode==='home'&&y>=410&&y<=506&&x>=580&&x<934)homePress=['macronet','central','cmd'][Math.floor((x-580)/124)]??null;else if(mode==='home'&&base.session.snapshot.installed&&x>=570&&x<=820&&y>=530&&y<=580)homePress='climar';down(x,y);};
 api.up=now=>{if(homePress){const id=homePress;homePress=null;api.launch(id);return;}up(now);};
 base.setViewed(false);
 return {apps:api,canvas,texture,layer};
}
