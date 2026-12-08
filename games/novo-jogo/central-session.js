import {GAME_START} from "./game-clock.js";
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
  let balance=0,job="available",messages=[],revision=0,toast=null,toastLife=0;
  try{const saved=JSON.parse(storage?.getItem(CENTRAL_STORAGE_KEY)??"null");if(saved){
    if(Number.isSafeInteger(saved.balance)&&saved.balance>=0&&saved.balance<=99999999999)balance=saved.balance;
    if(saved.job==="active")job="active";
    if(Array.isArray(saved.messages))messages=saved.messages.filter(m=>typeof m.id==="string"&&typeof m.text==="string"&&Number.isFinite(m.time)).map(m=>({...m,read:m.read===true}));
  }}catch{}
  function save(){try{storage?.setItem(CENTRAL_STORAGE_KEY,JSON.stringify({balance,job,messages}));}catch{}revision++;}
  const api={
    get revision(){return revision;},
    get snapshot(){return {balance,job,messages:messages.map(m=>({...m})),unread:messages.filter(m=>!m.read).length,toast};},
    setBalance(value){const cents=parseTrix(value);if(cents===null)return false;balance=cents;save();return true;},
    startJob(){if(job!=="available")return false;job="active";save();return true;},
    publish({id,text,kind="notice"}){if(messages.some(m=>m.id===id))return false;messages.push({id,text,kind,time:now(),read:false});toast={text,kind};toastLife=6;save();return true;},
    markRead(){if(messages.some(m=>!m.read)){messages.forEach(m=>m.read=true);toast=null;toastLife=0;save();}},
    deliveryStatus(orderId,status,item="Pedido"){
      if(!["approaching","arrived"].includes(status))return false;
      return api.publish({id:`delivery:${orderId}:${status}`,kind:"delivery",text:status==="approaching"?`${item} está a caminho. Prepare-se para receber a entrega.`:`${item} chegou ao posto de observação.`});
    },
    update(seconds){if(toast){toastLife-=Math.max(0,seconds);if(toastLife<=0){toast=null;revision++;}}},
  };
  api.publish({id:"central:welcome",text:WELCOME_MESSAGE});
  return api;
}
