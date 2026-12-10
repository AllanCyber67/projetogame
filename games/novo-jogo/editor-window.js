import {createTextField,drawFieldText} from "./text-field.js";
import {createCentralWindow,drawWindowFrame} from "./central-window.js";
export function createEditorWindow() {
  const base=createCentralWindow({x:112,y:42,width:800,height:500});
  let session=null,balanceDirty=false,balanceError="",onWind=()=>{};
  const balanceField=createTextField({font:"14px monospace",width:162});
  let source=null,data={player:{x:0,z:0},gazebo:{x:0,z:0},creatures:[]},revision=0,pending=null,hover=null,message="Selecione O Vigia e clique no mapa.",selected="vigia",lastRefresh=0,fingerprint="";
  const mapRect=()=>{const s=base.state;return {x:s.x+222,y:s.y+82,width:s.width-246,height:s.height-124};};
  function inRect(x,y,r){return x>=r.x&&x<r.x+r.width&&y>=r.y&&y<r.y+r.height;}
  function world(x,y){const r=mapRect();return {x:data.gazebo.x+(x-r.x-r.width/2)*160/r.width,z:data.gazebo.z+(y-r.y-r.height/2)*160/r.width};}
  function refresh(force=false){if(!source||!base.state.open||base.state.minimized)return;const now=Date.now();if(!force&&now-lastRefresh<100)return;lastRefresh=now;data=source.snapshot();const key=JSON.stringify(data);if(key!==fingerprint){fingerprint=key;revision++;}}
  return {
    get state(){return {...base.state,data,message,selected,hover,map:mapRect(),balance:session?.snapshot.balance??0,balanceDraft:balanceField.value,balanceFocused:balanceField.focused,balanceEditing:balanceField.state,balanceError};},get revision(){return base.revision+revision+(session?.revision??0)+balanceField.revision;},
    setSession(value){session=value;balanceField.setValue((session.snapshot.balance/100).toFixed(2).replace(".",","));},balanceField,setBalanceEditor(value){balanceField.setEditor(value);},
    editBalance(value,start,end,direction){balanceField.setValue(value,start,end,direction);balanceDirty=true;balanceError="";revision++;},
    applyBalance(){if(!session?.setBalance(balanceField.value)){balanceError="Valor inválido. Use 0,00.";revision++;return false;}balanceDirty=false;balanceError="";balanceField.blur();revision++;return true;},
    blurBalance(){balanceField.blur();},
    setWindHandler(value){onWind=value;},
    setSource(value){source=value;refresh(true);},
    open(){base.open();if(!balanceDirty)balanceField.setValue(((session?.snapshot.balance??0)/100).toFixed(2).replace(".",","));refresh(true);},close(){base.close();balanceField.blur();},toggleTask(){base.toggleTask();balanceField.blur();refresh(true);},tick(){refresh();},
    down(x,y){
      const s=base.state;if(!s.open||s.minimized||!inRect(x,y,s))return false;
      if(y<s.y+38)return base.down(x,y);
      pending={x,y,action:x>=s.x+18&&x<s.x+196&&y>=s.y+382&&y<s.y+416?"wind":x>=s.x+18&&x<s.x+196&&y>=s.y+262&&y<s.y+297?"balance":x>=s.x+18&&x<s.x+196&&y>=s.y+307&&y<s.y+340?"apply":inRect(x,y,mapRect())?"spawn":x<s.x+204&&y>=s.y+86&&y<s.y+150?"select":x<s.x+204&&y>s.y+s.height-66?"clear":"body"};if(pending.action==="balance")balanceField.down(x-s.x-26);return true;
    },
    move(x,y){base.move(x,y);if(pending?.action==="balance")balanceField.move(x-base.state.x-26);const point=inRect(x,y,mapRect())?{x,y}:null;if(point?.x!==hover?.x||point?.y!==hover?.y){hover=point;revision++;}},
    up(x,y){
      if(!pending){base.up(x,y);if(!base.state.open||base.state.minimized)this.blurBalance();return;}const p=pending;pending=null;
      if(p.action==="balance"){balanceField.up(x-base.state.x-26);balanceError="";revision++;return;}
      if(Math.hypot(x-p.x,y-p.y)>5)return;

      if(p.action==="wind")onWind();
      if(p.action==="apply")this.applyBalance();
      if(p.action==="select"){selected="vigia";message="Clique no mapa para criar O Vigia.";revision++;}
      if(p.action==="clear"){source?.clear();message="Criaturas removidas.";refresh(true);revision++;}
      if(p.action==="spawn"&&selected&&inRect(x,y,mapRect())){
        const point=world(x,y),created=source?.spawn(point.x,point.z);
        message=created?"O Vigia criado no mapa.":"Limite de 8 criaturas atingido.";refresh(true);revision++;
      }
    },
    cancel(){pending=null;balanceField.cancel();base.cancel();},
  };
}

export function drawEditorWindow(ctx,s) {
  if(!s.open||s.minimized)return;
  drawWindowFrame(ctx,s,"CMD · Editor",">");
  const {x,y,width:w,height:h,data,map:r}=s;
  ctx.fillStyle="#090f11";ctx.fillRect(x+1,y+38,w-2,h-39);
  ctx.textAlign="left";ctx.fillStyle="#78c9ad";ctx.font="bold 13px monospace";ctx.fillText("MODO EDITOR",x+18,y+66);
  ctx.fillStyle="#b4c6bf";ctx.font="12px monospace";ctx.fillText("CRIATURAS",x+18,y+88);
  ctx.fillStyle="#19332b";ctx.fillRect(x+16,y+98,183,46);ctx.strokeStyle="#589e83";ctx.strokeRect(x+16.5,y+98.5,182,45);
  ctx.fillStyle="#b9e9d5";ctx.font="bold 14px monospace";ctx.fillText("O Vigia",x+30,y+126);
  ctx.fillStyle="#778f85";ctx.font="12px monospace";ctx.fillText(`No mapa: ${data.creatures.length}/8`,x+18,y+171);
  ctx.fillText("Selecione e posicione",x+18,y+198);ctx.fillText("com um clique.",x+18,y+216);
  ctx.fillStyle="#b4c6bf";ctx.font="12px monospace";ctx.fillText("SALDO · TRIX",x+18,y+244);
  ctx.fillStyle=s.balanceFocused?"#233d36":"#131e1b";ctx.fillRect(x+18,y+262,178,35);
  ctx.strokeStyle=s.balanceFocused?"#9fdfc0":"#4c665b";ctx.strokeRect(x+18.5,y+262.5,177,34);
  drawFieldText(ctx,s.balanceEditing,{x:x+18,y:y+262,width:178,height:35,padding:8,color:"#dcf3e4"});
  ctx.fillStyle="#345c4c";ctx.fillRect(x+18,y+307,178,33);ctx.fillStyle="#e1f5e8";ctx.font="12px monospace";ctx.fillText("Aplicar saldo",x+35,y+329);
  ctx.fillStyle=s.balanceError?"#ed9e8b":"#778f85";ctx.font="10px monospace";ctx.fillText(s.balanceError||"Clique no valor para editar.",x+18,y+361);
  ctx.fillStyle="#254c48";ctx.fillRect(x+18,y+382,178,34);ctx.fillStyle="#d1e7e1";ctx.font="13px monospace";ctx.fillText("VENTOS",x+74,y+404);
  ctx.fillStyle="#28352f";ctx.fillRect(x+16,y+h-56,183,34);ctx.fillStyle="#d1ddd6";ctx.fillText("Limpar criaturas",x+30,y+h-34);
  ctx.fillStyle="#b7cec3";ctx.font="13px monospace";ctx.fillText("MAPA · VISTA SUPERIOR",r.x,y+66);
  ctx.fillStyle="#263b27";ctx.fillRect(r.x,r.y,r.width,r.height);
  ctx.save();ctx.beginPath();ctx.rect(r.x,r.y,r.width,r.height);ctx.clip();
  const project=(wx,wz)=>({x:r.x+r.width/2+(wx-data.gazebo.x)*r.width/160,y:r.y+r.height/2+(wz-data.gazebo.z)*r.width/160});
  ctx.strokeStyle="#3c5139";ctx.lineWidth=1;
  for(let n=-80;n<=80;n+=20){const px=project(data.gazebo.x+n,data.gazebo.z),pz=project(data.gazebo.x,data.gazebo.z+n);ctx.beginPath();ctx.moveTo(px.x,r.y);ctx.lineTo(px.x,r.y+r.height);ctx.moveTo(r.x,pz.y);ctx.lineTo(r.x+r.width,pz.y);ctx.stroke();}
  if(data.helipad){const pad=project(data.helipad.x,data.helipad.z);ctx.strokeStyle="#d6bb52";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(pad.x,pad.y,data.helipad.radius*r.width/160,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#e5cf74";ctx.font="bold 11px monospace";ctx.fillText("H",pad.x-3,pad.y+4);}
  const g=project(data.gazebo.x,data.gazebo.z),scale=r.width/160;
  if(data.train){const t=data.train,p=project(t.entryX,t.z);ctx.fillStyle='#616c64';ctx.fillRect(r.x,p.y-t.width/2*scale,r.width,t.width*scale);ctx.fillStyle='#a4aa83';ctx.fillRect(p.x-t.rampWidth/2*scale,p.y+(t.rampEndZ-t.z)*scale,t.rampWidth*scale,(t.rampStartZ-t.rampEndZ)*scale);ctx.fillStyle='#d0d7c9';ctx.font='11px monospace';ctx.fillText('Trem',p.x+20,p.y-12);}else{
  ctx.fillStyle="#8b9286";ctx.beginPath();ctx.arc(g.x,g.y,4.15*scale,0,Math.PI*2);ctx.fill();
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])ctx.fillRect(g.x+dx*5.15*scale-(dx?1.15:1.3)*scale,g.y+dz*5.15*scale-(dz?1.15:1.3)*scale,(dx?2.3:2.6)*scale,(dz?2.3:2.6)*scale);
  ctx.fillStyle="#d0d7c9";ctx.font="11px monospace";ctx.fillText("Gazebo",g.x+22,g.y-15);
  }
  for(const creature of data.creatures){const p=project(creature.x,creature.z);ctx.fillStyle=creature.state==="watching"?"#db9b77":"#fa6464";ctx.beginPath();ctx.arc(p.x,p.y,4.5,0,Math.PI*2);ctx.fill();ctx.fillText(`Vigia #${creature.id}`,p.x+8,p.y+4);}
  const player=project(data.player.x,data.player.z);ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(player.x,player.y,4,0,Math.PI*2);ctx.fill();ctx.fillText("Você",player.x+8,player.y+4);
  if(s.hover){ctx.strokeStyle="#afd6a3";ctx.beginPath();ctx.moveTo(s.hover.x-7,s.hover.y);ctx.lineTo(s.hover.x+7,s.hover.y);ctx.moveTo(s.hover.x,s.hover.y-7);ctx.lineTo(s.hover.x,s.hover.y+7);ctx.stroke();}
  ctx.restore();ctx.strokeStyle="#5a7566";ctx.strokeRect(r.x+.5,r.y+.5,r.width-1,r.height-1);
  ctx.fillStyle="#91a99c";ctx.font="11px monospace";ctx.fillText(s.message,r.x,y+h-17);
}
