import {createCentralWindow} from './central-window.js';
import {GAME_START} from './game-clock.js';
import {windDirectionName} from './weather.js';
const SAMPLE_INTERVAL=5*60000;
export function createClimateWindow(){
  const base=createCentralWindow({x:86,y:34,width:852,height:544});let source=null,telemetry={connected:false,antennaId:'ANTENA_01',weather:null},revision=0,lastBucket=null,lastConnected=null,lastWindBucket=null,lastLevel=null,time=GAME_START;
  function refresh(force=false){if(!source||!base.state.open||base.state.minimized)return;const current=source.snapshot(time),connected=!!current?.connected,bucket=Math.floor(time/SAMPLE_INTERVAL),windBucket=Math.floor(time/12000),wind=current?.weather?.wind,level=wind?.level??(wind?.speedKmh>0?1:0),thermal=force||bucket!==lastBucket||connected!==lastConnected,windDue=windBucket!==lastWindBucket&&(level>0||lastLevel>0)||level!==lastLevel;
    if(!thermal&&!windDue)return;lastBucket=bucket;lastConnected=connected;lastWindBucket=windBucket;lastLevel=level;telemetry={connected,antennaId:'ANTENA_01',weather:connected?(thermal?current.weather:{...telemetry.weather,wind}):null};revision++;}

  return {get state(){return {...base.state,telemetry};},get revision(){return base.revision+revision;},setSource(value){source=value;lastBucket=null;refresh(true);},tick(now){time=Number.isFinite(now)?now:time;refresh();},open(){base.open();refresh(true);},close(){base.close();},toggleTask(){base.toggleTask();refresh(true);},down:(x,y)=>base.down(x,y),move:(x,y)=>base.move(x,y),up:(x,y)=>base.up(x,y),cancel:()=>base.cancel()};
}
const WHITE='#e0e6e7',MUTED='#889399',GREEN='#31ed59',EDGE='#69767d';
const number=value=>Number(value).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
export function drawWindDial(ctx,{x,y,radius=45,speedKmh=0,directionDegrees=null}){
  const active=speedKmh>0&&Number.isFinite(directionDegrees),selected=active?windDirectionName(directionDegrees):null;
  ctx.strokeStyle='#68767d';ctx.lineWidth=1.3;
  for(let i=0;i<32;i++){const a=i/32*Math.PI*2;ctx.beginPath();ctx.moveTo(x+Math.sin(a)*radius,y-Math.cos(a)*radius);ctx.lineTo(x+Math.sin(a)*(radius+(i%4===0?6:2)),y-Math.cos(a)*(radius+(i%4===0?6:2)));ctx.stroke();}
  for(let i=0;i<32;i++){const start=i/32*Math.PI*2;ctx.beginPath();ctx.arc(x,y,radius,start,start+Math.PI/32);ctx.stroke();}
  ctx.font='15px monospace';ctx.textAlign='center';for(const[direction,a]of[['N',0],['NE',45],['L',90],['SE',135],['S',180],['SO',225],['O',270],['NO',315]]){const angle=a*Math.PI/180;ctx.fillStyle=selected===direction?GREEN:MUTED;ctx.fillText(direction,x+Math.sin(angle)*(radius+22),y-Math.cos(angle)*(radius+22)+4);}
  if(active){const angle=directionDegrees*Math.PI/180,dx=Math.sin(angle),dy=-Math.cos(angle),tip=radius*.73;ctx.strokeStyle=GREEN;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-dx*9,y-dy*9);ctx.lineTo(x+dx*tip,y+dy*tip);ctx.stroke();ctx.fillStyle=GREEN;ctx.beginPath();ctx.moveTo(x+dx*tip,y+dy*tip);ctx.lineTo(x+dx*(tip-12)-dy*6,y+dy*(tip-12)+dx*6);ctx.lineTo(x+dx*(tip-12)+dy*6,y+dy*(tip-12)-dx*6);ctx.closePath();ctx.fill();}
  ctx.textAlign='left';
}
export function drawClimateWindow(ctx,s){
  if(!s.open||s.minimized)return;const{x,y,width:w,height:h}=s,t=s.telemetry??{},data=t.connected?t.weather:null;
  ctx.fillStyle='#0007';ctx.fillRect(x+5,y+6,w,h);ctx.fillStyle='#69757b';ctx.fillRect(x,y,w,h);const background=ctx.createLinearGradient?.(x,y,x+w,y+h);if(background?.addColorStop){background.addColorStop(0,'#1b2125');background.addColorStop(1,'#111619');}ctx.fillStyle=background?.addColorStop?background:'#141a1e';ctx.fillRect(x+4,y+4,w-8,h-8);
  ctx.fillStyle='#2a343b';ctx.fillRect(x+4,y+4,w-8,34);ctx.strokeStyle=EDGE;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+4,y+38);ctx.lineTo(x+w-4,y+38);ctx.stroke();
  ctx.fillStyle='#b3c1c6';ctx.fillRect(x+13,y+12,13,14);ctx.fillStyle='#5c7786';ctx.fillRect(x+15,y+14,9,7);ctx.fillStyle=WHITE;ctx.font='bold 20px monospace';ctx.textAlign='left';ctx.fillText('Clima_Ar.exe',x+35,y+27);
  for(const[offset,name]of[[78,'minimize'],[42,'close']]){const bx=x+w-offset;ctx.fillStyle=s.hover===name?'#a5b0b5':'#7c8a91';ctx.fillRect(bx,y+8,27,24);ctx.strokeStyle='#c3cdd1';ctx.lineWidth=1;ctx.strokeRect(bx+.5,y+8.5,26,23);ctx.strokeStyle='#243239';ctx.lineWidth=2;ctx.beginPath();if(name==='minimize'){ctx.moveTo(bx+6,y+25);ctx.lineTo(bx+20,y+25);}else{ctx.moveTo(bx+7,y+13);ctx.lineTo(bx+20,y+26);ctx.moveTo(bx+20,y+13);ctx.lineTo(bx+7,y+26);}ctx.stroke();}
  const status=t.connected?'CONECTADA':'DESCONECTADA',font='bold 25px monospace';ctx.font=font;const statusWidth=(ctx.measureText?.('STATUS: '+status)?.width??340)+24,left=x+(w-statusWidth)/2;ctx.fillStyle=WHITE;ctx.fillText('STATUS:',left,y+87);const prefix=ctx.measureText?.('STATUS: ')?.width??110;ctx.fillStyle=t.connected?GREEN:MUTED;ctx.fillText(status,left+prefix,y+87);const tail=ctx.measureText?.(status)?.width??170;ctx.fillRect(left+prefix+tail+12,y+72,13,13);
  const panelTop=y+132,panelHeight=h-190,panelWidth=(w-72)/2,lx=x+24,rx=lx+panelWidth+24;ctx.strokeStyle=EDGE;ctx.lineWidth=2;ctx.strokeRect(lx,panelTop,panelWidth,panelHeight);ctx.strokeRect(rx,panelTop,panelWidth,panelHeight);
  ctx.fillStyle=WHITE;ctx.font='bold 24px monospace';ctx.textAlign='center';ctx.fillText('VENTO',lx+panelWidth/2,panelTop+39);ctx.fillText('CONDIÇÕES',rx+panelWidth/2,panelTop+39);
  const wind=data?.wind??{speedKmh:0,directionDegrees:null};drawWindDial(ctx,{x:lx+panelWidth/2,y:panelTop+137,...wind});
  ctx.fillStyle=WHITE;ctx.font='bold 22px monospace';ctx.textAlign='center';ctx.fillText('VELOCIDADE: '+(data?Number(wind.speedKmh).toLocaleString('pt-BR',{maximumFractionDigits:1}):'—')+' km/h',lx+panelWidth/2,panelTop+panelHeight-72);ctx.fillText('DIREÇÃO: '+(data?(wind.speedKmh>0?windDirectionName(wind.directionDegrees):'SEM'):'—'),lx+panelWidth/2,panelTop+panelHeight-32);
  ctx.textAlign='left';ctx.font='bold 25px monospace';ctx.fillText('TEMP: '+(data?number(data.temperatureC):'—')+' °C',rx+25,panelTop+126);ctx.font='bold 23px monospace';ctx.fillText('UMIDADE: '+(data?Math.round(data.humidityPct):'—')+'%',rx+25,panelTop+190);
  const filled=data?Math.round(data.humidityPct/10):0;for(let i=0;i<10;i++){ctx.strokeStyle='#65757d';ctx.lineWidth=1;const bx=rx+panelWidth-123+i*10;ctx.strokeRect(bx,panelTop+175,6,17);if(i<filled){ctx.fillStyle=GREEN;ctx.fillRect(bx,panelTop+175,6,17);}}
  ctx.font='bold 22px monospace';ctx.fillStyle=data?GREEN:MUTED;const quality='QUALIDADE DO AR: '+(data?data.airQuality:'—');ctx.fillText(quality,rx+25,panelTop+258);if(data){const qualityWidth=ctx.measureText?.(quality)?.width??230;ctx.fillRect(rx+36+qualityWidth,panelTop+244,12,12);}
  ctx.strokeStyle='#48565e';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+4,y+h-38);ctx.lineTo(x+w-4,y+h-38);ctx.stroke();ctx.fillStyle=WHITE;ctx.font='15px monospace';ctx.fillText('ID: ANTENA_01',x+15,y+h-14);
}
