import * as THREE from './vendor/three.module.js';
import {createCentralSession,formatTrix,reportErrors} from './central-session.js';
import {createTextField,bindTextField} from './text-field.js';
import {GAME_START,formatGameTime} from './game-clock.js';
import {paintGPS} from './gps.js';
import {windDirectionName} from './weather.js';
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const MENU=['[1] RADAR.EXE       - RADAR DE PROXIMIDADE E MAPA','[2] TELEMETRIA.SYS  - STATUS DO TREM, VELOCIDADE E FREIOS','[3] CENTRAL.EXE     - COMUNICACOES E COMANDO CENTRAL','[4] CARGA_LOG.DAT   - LOGISTICA E MANIFESTO DE CARGA','[5] DIAGNOSTICO.BAT - ANALISE DE SISTEMAS E ENERGIA'];
const REPORT=['date','temperature','humidity','wind'],LABELS=['DATA DE INICIALIZACAO','TEMPERATURA (C)','UMIDADE DO AR (%)','VENTO (km/h)'];
export function createTabletCommandSystem({now=()=>GAME_START,onTyping=()=>{}}={}){
 const session=createCentralSession({now}),field=createTextField({font:'18px monospace',width:560});let page='inicio',typing=false,revision=0,status='',world=null,wind=null,climate=null,train=null,message=0,reportIndex=0,report={date:'',temperature:'',humidity:'',wind:''};
 function endInput(){typing=false;field.blur();onTyping(false);revision++;}
 function go(next){page=next;status='';if(next==='suporte'){message=0;session.markRead();}revision++;}
 function execute(text){const input=String(text).trim(),cmd=clean(input),parts=cmd.split(/\s+/);status='';if(!input){revision++;return true;}
  if(['rampa abrir','abrir rampa','rampa recolher','recolher rampa','rampa fechar','fechar rampa'].includes(cmd)){
   const result=train?.ramp(cmd.includes('abrir')?'abrir':'recolher');const ok=typeof result==='object'?!!result.ok:!!result;status=result?.message??(ok?'RAMPA ACIONADA':'RAMPA INDISPONIVEL');revision++;return ok;
  }
  if(cmd==='parar'||cmd==='frear'){const ok=!!train?.stop();status=ok?'FREANDO O TREM':'TREM INDISPONIVEL';revision++;return ok;}
  if(page==='relatorio'&&reportIndex<4&&!['menu','voltar','inicio','home'].includes(cmd)){report[REPORT[reportIndex]]=cmd==='hoje'&&reportIndex===0?formatGameTime(now()).date:input;reportIndex++;revision++;return true;}
  if(['voltar','inicio','menu','0','home'].includes(cmd)){go('inicio');return true;}
  if(['radar','radar.exe'].includes(cmd)||page==='inicio'&&cmd==='1'){go('radar');return true;}
  if(['telemetria','telemetria.sys'].includes(cmd)||page==='inicio'&&cmd==='2'){go('telemetria');return true;}
  if(['central','central.exe'].includes(cmd)||page==='inicio'&&cmd==='3'){go('central');return true;}
  if(['carga','carga_log.dat'].includes(cmd)||page==='inicio'&&cmd==='4'){go('carga');return true;}
  if(['diagnostico','diagnostico.bat'].includes(cmd)||page==='inicio'&&cmd==='5'){go('diagnostico');return true;}
  if(['cmd','cmd.exe'].includes(cmd)){go('cmd');return true;}
  if(['macronet','macronete'].includes(cmd)){go('macronet');return true;}
  if(['clima','clima_ar','clima_ar.exe'].includes(cmd)){if(session.snapshot.installed)go('clima');else status='CLIMA_AR.EXE NAO INSTALADO';revision++;return session.snapshot.installed;}
  if(['suporte','trabalhos','comercio'].includes(cmd)){go(cmd);return true;}
  if(page==='central'&&['1','2','3'].includes(cmd)){go(['trabalhos','comercio','suporte'][Number(cmd)-1]);return true;}
  if(page==='suporte'){
   const data=session.snapshot,option=data.replyOptions.find((o,i)=>clean(o.text)===cmd||cmd===String(i+1));
   if(option){session.chooseReply(option.id);message=session.snapshot.messages.length-1;status='MENSAGEM ENVIADA';revision++;return true;}
   if(cmd==='baixar'){session.downloadClimar();status='CLIMA_AR.EXE INSTALADO';revision++;return true;}
   if(['proximo','anterior'].includes(cmd)){message=Math.max(0,Math.min(data.messages.length-1,message+(cmd==='proximo'?1:-1)));revision++;return true;}
  }
  if(page==='trabalhos'&&['iniciar','vistoria','1'].includes(cmd)){if(session.startJob()||session.snapshot.job==='active'){reportIndex=0;go('relatorio');return true;}}
  if(page==='relatorio'){
   if(cmd==='enviar'){const errors=reportErrors(report);if(errors.length){reportIndex=REPORT.indexOf(errors[0]);status='VALOR INVALIDO: '+LABELS[reportIndex];}else if(session.submitReport(report)){go('trabalhos');status='RELATORIO ENVIADO';}revision++;return !errors.length;}
  }
  if(page==='cmd'){
   if(parts[0]==='saldo'){const ok=parts.length>1?session.setBalance(input.slice(input.indexOf(' ')+1)):true;status=ok?'SALDO: '+formatTrix(session.snapshot.balance):'VALOR INVALIDO';revision++;return ok;}
   if(parts[0]==='spawn'&&parts[1]==='vigia'&&parts.length===4&&parts.slice(2).every(v=>Number.isFinite(Number(v)))){const ok=!!world?.spawn(Number(parts[2]),Number(parts[3]));status=ok?'O VIGIA CRIADO':'NAO FOI POSSIVEL CRIAR';revision++;return ok;}
   if(cmd==='limpar'){world?.clear();status='CRIATURAS REMOVIDAS';revision++;return true;}
   if(cmd==='calmaria'){wind?.clear();status='CALMARIA';revision++;return true;}
   if(parts[0]==='vento'&&Number.isFinite(Number(parts[1]))&&Number(parts[1])>=0&&Number(parts[1])<=65){const direction=({L:'E',O:'W',SO:'SW',NO:'NW'})[parts[2]?.toUpperCase()]??parts[2]?.toUpperCase();if(['N','NE','E','SE','S','SW','W','NW'].includes(direction)){wind?.add({speedKmh:Number(parts[1]),direction});status='VENTO ATUALIZADO';revision++;return true;}}
   if(/^auto (on|off)$/.test(cmd)){wind?.setAutomatic(parts[1]==='on');status='VENTO AUTOMATICO '+parts[1].toUpperCase();revision++;return true;}
  }
  if(cmd==='ajuda'||cmd==='help'){status='MENU / RADAR / CENTRAL / CMD / CLIMA';revision++;return true;}
  status='COMANDO NAO RECONHECIDO';revision++;return false;
 }
 const api={session,field,get typing(){return typing;},get revision(){return revision+session.revision+field.revision;},
  get state(){return {page,typing,draft:field.value,editing:field.state,status,message,report:{...report},reportIndex,data:session.snapshot};},
  begin(){if(typing)return false;typing=true;field.setValue('');field.focus();onTyping(true);revision++;return true;},
  edit(value,start,end,direction){if(typing)field.setValue(value,start,end,direction);},
  submit(){if(!typing)return false;const text=field.value;endInput();return execute(text);},cancel(){if(typing)endInput();},execute,
  setEditorWorld:value=>{world=value;},setWindSource:value=>{wind=value;},setClimateSource:value=>{climate=value;},setTrainSource:value=>{train=value;},
  getWorld:()=>world?.snapshot()??null,getClimate:time=>climate?.snapshot(time)??null,
  lines(){const data=session.snapshot;
   if(page==='inicio')return MENU.map((line,i)=>i===2&&data.unread?line+' ['+data.unread+']':line);
   if(page==='central')return ['CENTRAL.EXE','[1] TRABALHOS','[2] COMERCIO','[3] SUPORTE'+(data.unread?' ['+data.unread+']':'')];
   if(page==='trabalhos')return ['TRABALHOS',...(data.job==='locked'?['NENHUM RELATORIO DISPONIVEL']:data.job==='completed'?['RELATORIO 1 - RELATORIO ENVIADO']:['RELATORIO 1 - '+formatGameTime(now()).date,'INICIAR'])];
   if(page==='comercio')return ['COMERCIO','SALDO: '+formatTrix(data.balance)];
   if(page==='suporte'){const m=data.messages[message],lines=['CLARA // PESQUISA & CAMPO',`COMUNICADO ${message+1}/${data.messages.length}`,m?.text??''];if(m?.attachment)lines.push('BAIXAR - '+m.attachment.name);lines.push(...data.replyOptions.map((o,i)=>`[${i+1}] ${o.text}`),'ANTERIOR / PROXIMO');return lines;}
   if(page==='relatorio')return ['VISTORIA 01',...REPORT.map((id,i)=>`${i===reportIndex?'>':' '} ${LABELS[i]}: ${report[id]}`),reportIndex===4?'ENVIAR RELATORIO: ENVIAR':''];
   if(page==='telemetria'){const t=train?.snapshot()??{speedKmh:0,brakes:true,state:'PARADO',ramp:'ABERTA',distanceM:0};return ['TELEMETRIA.SYS',`VELOCIDADE: ${t.speedKmh.toFixed(1)} km/h`,'FREIOS: '+(t.brakes?'ACIONADOS':'LIBERADOS'),'TREM: '+t.state,'RAMPA: '+t.ramp,'RAMPA ABRIR / RAMPA RECOLHER','PARAR',`PERCURSO: ${t.distanceM.toFixed(0)} m`];}
   if(page==='carga')return ['CARGA_LOG.DAT','ANTENA METEOROLOGICA 01','ENTREGA: '+(data.delivery.phase==='delivered'?'CONCLUIDA':data.delivery.phase.toUpperCase())];
   if(page==='diagnostico')return ['DIAGNOSTICO.BAT','TERMINAL: OPERACIONAL','REDE: ONLINE','ENERGIA DO TREM: SEM TELEMETRIA'];
   if(page==='cmd')return ['CMD // MODO EDITOR','SALDO <VALOR>','SPAWN VIGIA <X> <Z>','LIMPAR','VENTO <KM/H> <N/NE/L/SE/S/SO/O/NO>','CALMARIA / AUTO ON / AUTO OFF'];
   if(page==='macronet')return ['MACRONET','NENHUMA PAGINA ABERTA'];
   return [];
  },
 };
 return api;
}
export function createTabletCommandDisplay(display,{canvasFactory=()=>document.createElement('canvas'),landmarks}={}){
 let time=GAME_START,visible=false,reading={player:{x:0,z:0},heading:0,elapsed:0};const system=createTabletCommandSystem({now:()=>time});
 if(typeof document!=='undefined'){const input=bindTextField(system.field,{label:'Comando do tablet',onEdit:system.edit,onEnter:system.submit,onEscape:system.cancel});input.addEventListener('blur',()=>{if(system.typing)system.cancel();});}
 const canvas=canvasFactory();canvas.width=640;canvas.height=550;const ctx=canvas.getContext('2d'),mapCanvas=canvasFactory();mapCanvas.width=mapCanvas.height=256;
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;const layer=new THREE.Mesh(new THREE.PlaneGeometry(1.16,.72),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));layer.position.z=.001;display.add(layer);
 let stamp='',lastDraw=-Infinity;
 function text(str,x,y,color='#e3934b',font=18){ctx.fillStyle=color;ctx.font=font+'px monospace';ctx.textAlign='left';ctx.save();ctx.scale(.82,1);ctx.fillText(str,x/.82,y);ctx.restore();}
 function wrap(str,max=65){const result=[];for(const paragraph of str.split('\n')){let line='';for(const word of paragraph.split(' ')){if((line+' '+word).length>max&&line){result.push(line);line=word;}else line+=(line?' ':'')+word;}result.push(line);}return result;}
 const apps=Object.create(system);
 Object.assign(apps,{setViewed(value){visible=value;if(!value)system.cancel();},cancel:system.cancel,wheel:()=>false,
  update(now=time,seconds=0,state=null){time=now;if(state)reading={...reading,...state};system.session.update(seconds);if(!visible)return;
   const key=system.revision+':'+Math.floor(time/1000);if(key===stamp&&reading.elapsed-lastDraw<.1)return;stamp=key;lastDraw=reading.elapsed;
   const s=system.state,clock=formatGameTime(time).time+':'+String(new Date(time).getUTCSeconds()).padStart(2,'0');ctx.fillStyle='#1b100a';ctx.fillRect(0,0,640,550);
   text('SYS://TREM-OS v1.04 [ONLINE]',24,34);text(clock,522,34);text('------------------------------------------------------------',24,58);
   if(s.page!=='inicio')text('VOLTAR - TELA PRINCIPAL',24,74,'#edaa6c',16);
   if(s.page==='radar'){const mc=mapCanvas.getContext('2d');paintGPS(mc,reading.player,reading.heading,reading.elapsed,false,landmarks);ctx.save();ctx.filter='grayscale(1) sepia(1) saturate(2)';ctx.drawImage(mapCanvas,170,76,300,300);ctx.restore();}
   else if(s.page==='clima'){const t=system.getClimate(time),w=t?.connected?t.weather:null;const lines=['CLIMA_AR.EXE // ANTENA_01',t?.connected?'STATUS: CONECTADA':'STATUS: DESCONECTADA'];if(w)lines.push(`TEMPERATURA: ${w.temperatureC.toFixed(1)} C`,`UMIDADE: ${w.humidityPct?.toFixed(0)??w.humidity?.toFixed(0)??'--'}%`,`VENTO: ${w.wind?.speedKmh?.toFixed(1)??0} km/h`,`DIRECAO: ${w.wind?.speedKmh>0?windDirectionName(w.wind.directionDegrees):'SEM'}`,'QUALIDADE DO AR: '+(w.airQuality??'OK'));lines.forEach((v,i)=>text(v,24,105+i*35));}
   else{let lines=system.lines().flatMap(line=>wrap(line));const spacing=s.page==='inicio'?54:s.page==='suporte'?23:34;const limit=s.page==='suporte'?13:9;lines.slice(0,limit).forEach((line,i)=>text(line,24,(s.page==='inicio'?112:94)+i*spacing));}
   if(s.status)text(s.status,24,374,'#ffb56c',16);
   text('------------------------------------------------------------',24,394);text('MEM: 612KB / 640KB FREE',24,420);text('STATUS: ESTAVEL [OK]',414,420);
   text(`TRAIN LINK: CONECTADO [${Math.round(Math.abs(reading.player.x))}m]`,24,446);text('SINAL: EXCELENTE',453,446);text('------------------------------------------------------------',24,474);
   const path=s.page==='inicio'?'TREM':'TREM\\'+s.page.toUpperCase(),prefix='C:\\'+path+'> ',draft=s.typing?s.draft:'',focus=s.typing?s.editing.focus:0,offset=Math.max(0,focus-40),shown=draft.slice(offset);
   ctx.save();ctx.beginPath();ctx.rect(24,490,592,42);ctx.clip();ctx.font='18px monospace';
   const advance=str=>(ctx.measureText(str)?.width??str.length*10.8)*.82;
   if(s.typing&&s.editing.start!==s.editing.end){const start=Math.max(offset,s.editing.start),end=Math.max(start,s.editing.end);ctx.fillStyle='#6c3e1d';ctx.fillRect(24+advance(prefix+draft.slice(offset,start)),498,advance(draft.slice(start,end)),24);}
   text(prefix+shown,24,518,'#f4a35c');if(!s.typing||Math.floor(reading.elapsed*2)%2===0)text('_',24+advance(prefix+draft.slice(offset,focus)),518,'#f4a35c');ctx.restore();
   ctx.fillStyle='#0000001a';for(let y=0;y<550;y+=3)ctx.fillRect(0,y,640,1);texture.needsUpdate=true;
  },
 });return {apps,canvas,texture,layer};
}
