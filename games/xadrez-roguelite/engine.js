import {Chess,DEFAULT_POSITION} from './vendor/chess.js';
export {Chess};
export const FIRST_ROOM_FEN='8/8/8/8/8/8/8/4K3 w - - 0 1';
export const NAMES={k:'Rei',q:'Rainha',r:'Torre',b:'Bispo',n:'Cavalo',p:'Peão'};
export const MODES={room:'Primeira sala',classic:'Xadrez clássico · contra IA',local:'Xadrez clássico · 2 jogadores'};
const FILES='abcdefgh';
function roomFen(square){const rows=Array(8).fill('8'),file=FILES.indexOf(square[0]);rows[8-Number(square[1])]=(file?String(file):'')+'K'+(file<7?String(7-file):'');return rows.join('/')+' w - - 0 1';}
export class ChessBattle{
 constructor(mode='room'){this.reset(mode);}
 reset(mode=this.mode){this.mode=Object.hasOwn(MODES,mode)?mode:'room';this.chess=this.mode==='room'?null:new Chess(DEFAULT_POSITION);this.kingSquare='e1';this.phase='playing';this.pending=null;this.result=null;this.events=[];this.lastMove=null;this.version=(this.version??0)+1;}
 get turn(){return this.chess?.turn()??'w';}get fen(){return this.chess?.fen()??roomFen(this.kingSquare);}get isAI(){return this.mode==='classic';}get pieces(){return this.chess?this.chess.board().flat().filter(Boolean):[{square:this.kingSquare,type:'k',color:'w'}];}get check(){return this.chess?.isCheck()??false;}
 pieceAt(square){return this.chess?this.chess.get(square):square===this.kingSquare?{type:'k',color:'w',square}:undefined;}
 canControl(square){const p=this.pieceAt(square);return !!p&&this.phase==='playing'&&p.color===this.turn&&(!this.isAI||this.turn==='w');}
 legalMoves(square){if(this.phase!=='playing'||this.pending)return [];if(this.chess)return this.chess.moves({square,verbose:true});if(square!==this.kingSquare)return [];const f=FILES.indexOf(square[0]),r=Number(square[1]),out=[];for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){if(!(dx||dy)||f+dx<0||f+dx>7||r+dy<1||r+dy>8)continue;out.push({from:square,to:FILES[f+dx]+(r+dy),piece:'k',color:'w',flags:'n'});}return out;}
 move(from,to,promotion=null){if(this.phase!=='playing')return {ok:false};const legal=this.legalMoves(from).filter(m=>m.to===to);if(!legal.length)return {ok:false};
  if(!this.chess){const move={...legal[0],san:to};this.kingSquare=to;this.lastMove=move;this.events.push(move);this.version++;return {ok:true,move};}
  if(legal.some(m=>m.isPromotion())&&!promotion){this.pending={from,to,fen:this.fen};return {ok:false,promotion:true};}if(promotion&&!['q','r','b','n'].includes(promotion))return {ok:false};let move;try{move=this.chess.move({from,to,...(promotion?{promotion}:{})});}catch{return {ok:false};}this.pending=null;this.lastMove=move;this.events.push({from,to,san:move.san,color:move.color,piece:move.piece,captured:move.captured,promotion:move.promotion});this.version++;this.updateResult();return {ok:true,move};}
 promote(type){const p=this.pending;if(!p||p.fen!==this.fen)return {ok:false};this.pending=null;const result=this.move(p.from,p.to,type);if(!result.ok)this.pending=p;return result;}
 cancelPromotion(){this.pending=null;}
 updateResult(){const c=this.chess;if(!c)return null;if(c.isCheckmate())this.result={winner:this.turn==='w'?'b':'w',reason:'Xeque-mate'};else if(c.isStalemate())this.result={winner:null,reason:'Afogamento: não há lance legal'};else if(c.isInsufficientMaterial())this.result={winner:null,reason:'Material insuficiente'};else if(c.isThreefoldRepetition())this.result={winner:null,reason:'Repetição de posição'};else if(c.isDrawByFiftyMoves())this.result={winner:null,reason:'Regra dos 50 lances'};if(this.result)this.phase='ended';return this.result;}
 resign(){if(!this.chess||this.phase!=='playing')return false;this.result={winner:this.isAI?'b':this.turn==='w'?'b':'w',reason:'Desistência'};this.phase='ended';this.pending=null;this.version++;return true;}
 undo(){this.pending=null;if(!this.events.length)return false;if(!this.chess){this.kingSquare=this.events.pop().from;this.lastMove=this.events.at(-1)??null;this.version++;return true;}const count=this.isAI&&this.chess.turn()==='w'&&this.events.length>1?2:1;for(let i=0;i<count;i++){this.chess.undo();this.events.pop();}this.phase='playing';this.result=null;this.lastMove=this.chess.history({verbose:true}).at(-1)??null;this.version++;return true;}
}
