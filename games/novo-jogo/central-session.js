import {DELIVERY_CODE} from "./landmarks.js";
import {GAME_START} from "./game-clock.js";
export const CLIMAR_DELAY=15*60000;
export const CENTRAL_STORAGE_KEY="campo-central-session-v1";
export const WELCOME_MESSAGE=`[CONEXÃO ESTABELECIDA — SETOR 04 // POSTO DE OBSERVAÇÃO]
STATUS DO OPERADOR: ATIVO (UNIDADE #01)
PLANO DE SERVIÇO: BÁSICO (ESTÁGIO PROBATÓRIO)

Bem-vindo ao turno de monitoramento ambiental.
Suas diretrizes são simples:
1. Observe o perímetro e preencha os relatórios climáticos no prazo.
2. Mantenha os sensores externos operacionais e a integridade do terminal.
3. Administre suas ampolas de hidratação sintética conforme a necessidade.

Abra a aba TRABALHOS para iniciar a Vistoria #01.
Bom expediente. A Central está observando.`;
export const formatTrix=cents=>`${(cents/100).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})} Trix`;
export function parseTrix(text) {
  let value=String(text).trim();
  if(value.includes(","))value=value.replace(/\./g,"").replace(",",".");
  if(!/^\d+(\.\d{0,2})?$/.test(value))return null;
  const cents=Math.round(Number(value)*100);
  return Number.isSafeInteger(cents)&&cents<=99999999999?cents:null;
}
export function createCentralSession({storage=null,now=()=>GAME_START}={}) {
  // Notices belong to this run; only the wallet and work status survive reloads.
  let balance=0,job="available",installed=false,messages=[],revision=0,toast=null,toastLife=0,welcomeReadAt=null,packageStatus="locked",packageLocation="",workUnread=false,codeIssued=false,delivery=null;
  try{const saved=JSON.parse(storage?.getItem(CENTRAL_STORAGE_KEY)??"null");if(saved){
    if(Number.isSafeInteger(saved.balance)&&saved.balance>=0&&saved.balance<=99999999999)balance=saved.balance;
    if(saved.job==="active")job="active";
    installed=saved.installed===true;
  }}catch{}
  function save(){try{storage?.setItem(CENTRAL_STORAGE_KEY,JSON.stringify({balance,job,installed}));}catch{}revision++;}
  const api={
    get revision(){return revision;},
    get snapshot(){return {balance,job,jobVisible:welcomeReadAt!==null,messages:messages.map(m=>({...m})),unread:messages.filter(m=>!m.read).length,toast,installed,packageStatus,packageLocation,workUnread,welcomeReadAt,locationCode:codeIssued?DELIVERY_CODE:null,delivery:delivery?{...delivery,progress:Math.max(0,Math.min(1,(now()-delivery.descentAt)/480000))}:null};},
    setBalance(value){const cents=parseTrix(value);if(cents===null)return false;balance=cents;save();return true;},
    startJob(){if(welcomeReadAt===null||job!=="available")return false;job="active";save();return true;},
    publish({id,text,kind="notice",attachment=null}){if(messages.some(m=>m.id===id))return false;messages.push({id,text,kind,attachment,time:now(),read:false});toast={text,kind};toastLife=6;save();return true;},
    markRead(){if(welcomeReadAt===null&&messages.some(m=>m.id==="central:welcome"&&!m.read)){welcomeReadAt=now();workUnread=true;}if(messages.some(m=>!m.read)){messages.forEach(m=>m.read=true);toast=null;toastLife=0;save();}},
    readWork(){if(workUnread){workUnread=false;revision++;}},
    downloadClimar(){
      if(codeIssued||packageStatus==="locked")return false;installed=true;codeIssued=true;
      api.publish({id:"central:location-code",text:`Download confirmado.\n\nCódigo de localização do heliporto: ${DELIVERY_CODE}\n\nDigite esse código no formulário de recebimento da Vistoria 01 e confirme. A entrega ocorrerá em aproximadamente meia hora.`});save();return true;
    },
    submitLocation(value){
      const code=String(value).replace(/\s/g,"");
      if(packageStatus!=="available"||!codeIssued||code!==DELIVERY_CODE||delivery)return false;
      packageLocation=code;packageStatus="scheduled";job="completed";workUnread=true;
      const confirmedAt=now(),dueAt=confirmedAt+1800000;
      delivery={confirmedAt,dueAt,descentAt:dueAt-480000,phase:"scheduled"};save();return true;
    },
    deliveryStatus(orderId,status,item="Pedido"){
      if(!["approaching","arrived"].includes(status))return false;
      return api.publish({id:`delivery:${orderId}:${status}`,kind:"delivery",text:status==="approaching"?`${item} está a caminho. Prepare-se para receber a entrega.`:`${item} chegou ao posto de observação.`});
    },
    update(seconds){
      if(welcomeReadAt!==null&&now()-welcomeReadAt>=CLIMAR_DELAY&&packageStatus==="locked"){
        packageStatus="available";workUnread=true;
        api.publish({id:"central:climar",text:"Operador #01, o utilitário climático está disponível. Baixe o arquivo anexado para adicioná-lo à área de trabalho.\n\nA Vistoria #01 agora requer o recebimento de um pacote. Abra TRABALHOS, clique em Receber pacote e informe a localização de entrega no formulário.",attachment:{name:"Climar_ar.exe",app:"climar"}});
      }
      if(delivery&&now()>=delivery.descentAt&&delivery.phase==="scheduled"){
        delivery.phase="descending";packageStatus="descending";api.deliveryStatus("vistoria-01","approaching","Seu pacote");
      }
      if(delivery&&now()>=delivery.dueAt&&delivery.phase!=="delivered"){
        delivery.phase="delivered";packageStatus="delivered";api.deliveryStatus("vistoria-01","arrived","Seu pacote");
      }
      if(toast){toastLife-=Math.max(0,seconds);if(toastLife<=0){toast=null;revision++;}}},
  };
  api.publish({id:"central:welcome",text:WELCOME_MESSAGE});
  return api;
}
