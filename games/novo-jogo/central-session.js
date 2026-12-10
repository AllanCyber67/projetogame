import {GAME_START} from './game-clock.js';
export const WELCOME_MESSAGE='Olá, operador. Sou a Clara, coordenadora de campo. Serei responsável por orientar suas atividades de pesquisa e coleta durante seu turno na Unidade #01.';
export const ANTENNA_MESSAGE='Já enviei a antena meteorológica para o SETOR 04 - DROP AREA [N: 120 / E: 045]. Quando ela chegar, me avise para que eu disponibilize o relatório.';
export const ANTENNA_GUIDANCE='É só colocar a antena em um ambiente longe de coberturas ou paredes. O aplicativo já vai pegar o sinal.';
const DIALOGUE={
  receipt:[{id:'antenna-received',text:'Recebi a antena.',response:ANTENNA_GUIDANCE,responseId:'clara:antenna-guidance',next:'report'}],
  report:[{id:'request-report',text:'Já pode mandar o relatório.',response:'Ok',responseId:'clara:report-ready',next:'complete',unlock:true}],
  complete:[],
};
export const formatTrix=cents=>`${(cents/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})} Trix`;
export function parseTrix(text){let value=String(text).trim();if(value.includes(','))value=value.replace(/\./g,'').replace(',','.');if(!/^\d+(\.\d{0,2})?$/.test(value))return null;const cents=Math.round(Number(value)*100);return Number.isSafeInteger(cents)&&cents<=99999999999?cents:null;}
export function reportErrors(report){
  const errors=[];const match=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(report.date??'').trim());
  if(!match)errors.push('date');else{const[,d,m,y]=match,date=new Date(Date.UTC(+y,+m-1,+d));if(date.getUTCDate()!==+d||date.getUTCMonth()!==+m-1||date.getUTCFullYear()!==+y)errors.push('date');}
  for(const key of ['temperature','humidity','wind']){const value=String(report[key]??'').trim().replace(',','.');if(!/^-?\d+(\.\d+)?$/.test(value)||!Number.isFinite(Number(value))||key==='humidity'&&(Number(value)<0||Number(value)>100)||key==='wind'&&Number(value)<0)errors.push(key);}
  return errors;
}
export function createCentralSession({now=()=>GAME_START}={}){
  // Every invocation is a fresh run. Never read or write terminal storage.
  let balance=0,job='locked',dialogue='receipt',workUnread=false,installed=false,messages=[],revision=0,report=null,toast=null,toastLife=0;
  const delivery={confirmedAt:GAME_START-1800000,descentAt:GAME_START-780000,dueAt:GAME_START-300000,phase:'delivered'};
  const api={get revision(){return revision;},get snapshot(){return {now:now(),balance,job,jobVisible:dialogue==='complete',dialogue,replyOptions:DIALOGUE[dialogue].map(({id,text})=>({id,text})),report:report?{...report}:null,installed,messages:messages.map(m=>({...m,attachment:m.attachment?{...m.attachment}:null})),unread:messages.filter(m=>!m.read).length,toast,workUnread,delivery:{...delivery,progress:1},packageStatus:'delivered',packageLocation:''};},
    setBalance(value){const cents=parseTrix(value);if(cents===null)return false;balance=cents;revision++;return true;},
    startJob(){if(dialogue!=='complete'||job!=='available')return false;job='active';revision++;return true;},
    submitReport(value){if(job!=='active'||reportErrors(value).length)return false;report={date:value.date.trim(),temperature:String(value.temperature).trim(),humidity:String(value.humidity).trim(),wind:String(value.wind).trim(),sentAt:now()};job='completed';revision++;return true;},
    publish({id,text,kind='notice',attachment=null,read=false}){if(messages.some(m=>m.id===id))return false;messages.push({id,text,kind,attachment,time:now(),read});if(!read){toast={text,kind};toastLife=6;}revision++;return true;},
    markRead(){if(messages.some(m=>!m.read)){messages.forEach(m=>m.read=true);toast=null;toastLife=0;revision++;}},readWork(){if(workUnread){workUnread=false;revision++;}},
    downloadClimar(){if(installed)return false;installed=true;revision++;return true;},
    chooseReply(id){
      const option=DIALOGUE[dialogue].find(option=>option.id===id);if(!option)return false;
      api.publish({id:'operator:'+option.id,text:option.text,kind:'operator',read:true});
      dialogue=option.next;if(option.unlock){job='available';workUnread=true;}
      api.publish({id:option.responseId,text:option.response});
      revision++;return true;
    },
    sendMessage(text){const option=DIALOGUE[dialogue].find(option=>option.text===String(text).trim());return option?api.chooseReply(option.id):false;},
    deliveryStatus(orderId,status,item='Pedido'){if(!['approaching','arrived'].includes(status))return false;return api.publish({id:`delivery:${orderId}:${status}`,kind:'delivery',text:status==='approaching'?`${item} está a caminho.`:`${item} chegou.`});},
    update(seconds){if(toast){toastLife-=Math.max(0,seconds);if(toastLife<=0){toast=null;revision++;}}},
  };
  api.publish({id:'central:welcome',text:WELCOME_MESSAGE});api.publish({id:'central:antenna',text:ANTENNA_MESSAGE,attachment:{name:'Clima_Ar.exe',version:'v1.0',app:'climar'}});toast=null;toastLife=0;
  return api;
}
