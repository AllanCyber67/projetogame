import {RoomCampaign} from './room-campaign.js';
import {Chess,DEFAULT_POSITION} from './vendor/chess.js';
export {Chess};
export const FIRST_ROOM_FEN='8/8/8/8/8/8/8/4K3 w - - 0 1';
export const NAMES={k:'Rei',q:'Rainha',r:'Torre',b:'Bispo',n:'Cavalo',p:'Peão'};
export const MODES={room:'Primeira sala',classic:'Xadrez clássico · contra IA',local:'Xadrez clássico · 2 jogadores'};
export class ChessBattle{
 constructor(mode='room'){this.reset(mode);}
 reset(mode=this.mode){this.mode=Object.hasOwn(MODES,mode)?mode:'room';this.chess=this.mode==='room'?null:new Chess(DEFAULT_POSITION);this.room=this.mode==='room'?new RoomCampaign():null;this.phase='playing';this.pending=null;this.result=null;this.events=[];this.lastMove=null;this.version=(this.version??0)+1;}
 loadCampaign(floors,floorId,roomId,options={}){this.reset('room');this.room.configureCampaign(floors,floorId,roomId,options);this.version++;}
 containsSquare(at){return this.room?this.room.contains(at):/^[a-h][1-8]$/.test(at);}
 get rows(){return this.room?.rows??8;}get floorNumber(){return this.room?.floor??1;}
 get activeFiles(){return this.room?.activeFiles??'abcdefgh';}get obstacles(){return this.room?.obstacles??[];}obstacleAt(at){return this.room?.obstacleAt(at);}
 editPlace(id,to){return this.editRoom('editPlace',id,to);}editRemove(at){return this.editRoom('editRemove',at);}editRoom(method,...args){if(!this.room||!this.room[method](...args))return false;this.room.refreshArrival();this.pending=null;this.result=null;this.phase='playing';this.events.push({edit:true});this.version++;return true;}
 get needsPlacement(){return this.room?.needsPlacement??false;}get placementSquares(){return this.phase==='playing'?this.room?.placementSquares??[]:[];}
 deployPawn(to){if(!this.room||this.phase!=='playing'||this.pending)return {ok:false};const result=this.room.deployPawn(to);if(result.ok){this.lastMove=result.move;this.events.push(result.move);this.version++;}return result;}
 get isRoom(){return !!this.room;}get roomNumber(){return this.room?.room??null;}get kingSquare(){return this.room?.kingSquare;}get turn(){return this.chess?.turn()??this.room.turn;}get fen(){return this.chess?.fen()??this.room.fen();}get isAI(){return this.mode==='classic';}get pieces(){return this.chess?this.chess.board().flat().filter(Boolean):this.room.pieces;}get check(){return this.chess?.isCheck()??this.room.check;}
 pieceAt(square){return this.chess?this.chess.get(square):this.room.pieceAt(square);}
 canControl(square){const p=this.pieceAt(square);return !!p&&this.phase==='playing'&&!this.room?.arrivalBlocked&&!this.needsPlacement&&p.color===this.turn&&(this.room?p.color==='w':!this.isAI||this.turn==='w');}
 legalMoves(square){if(this.phase!=='playing'||this.pending)return [];return this.chess?this.chess.moves({square,verbose:true}):this.room.legalMoves(square);}
 move(from,to,promotion=null){if(this.phase!=='playing')return {ok:false};const legal=this.legalMoves(from).filter(m=>m.to===to);if(!legal.length)return {ok:false};
  if(!this.chess){if(legal.some(m=>m.promotion)&&this.turn==='w'&&!promotion){this.pending={from,to,fen:this.fen};return {ok:false,promotion:true};}if(promotion&&!['q','r','b','n'].includes(promotion))return {ok:false};const result=this.room.move(from,to,promotion);if(result.ok){this.pending=null;this.lastMove=this.room.lastMove;this.events.push({...result.move,transition:result.transition});this.result=this.room.result;if(this.result)this.phase='ended';this.version++;}return result;}
  if(legal.some(m=>m.isPromotion())&&!promotion){this.pending={from,to,fen:this.fen};return {ok:false,promotion:true};}if(promotion&&!['q','r','b','n'].includes(promotion))return {ok:false};let move;try{move=this.chess.move({from,to,...(promotion?{promotion}:{})});}catch{return {ok:false};}this.pending=null;this.lastMove=move;this.events.push({from,to,san:move.san,color:move.color,piece:move.piece,captured:move.captured,promotion:move.promotion});this.version++;this.updateResult();return {ok:true,move};}
 promote(type){const p=this.pending;if(!p||p.fen!==this.fen)return {ok:false};this.pending=null;const result=this.move(p.from,p.to,type);if(!result.ok)this.pending=p;return result;}
 enemyMove(){if(!this.room)return {ok:false};const result=this.room.enemyMove();if(result.ok){this.lastMove=this.room.lastMove;this.events.push(result.move??{color:'b',pass:true});this.result=this.room.result;if(this.result)this.phase='ended';this.version++;}return result;}
 cancelPromotion(){this.pending=null;}
 updateResult(){const c=this.chess;if(!c)return null;if(c.isCheckmate())this.result={winner:this.turn==='w'?'b':'w',reason:'Xeque-mate'};else if(c.isStalemate())this.result={winner:null,reason:'Afogamento: não há lance legal'};else if(c.isInsufficientMaterial())this.result={winner:null,reason:'Material insuficiente'};else if(c.isThreefoldRepetition())this.result={winner:null,reason:'Repetição de posição'};else if(c.isDrawByFiftyMoves())this.result={winner:null,reason:'Regra dos 50 lances'};if(this.result)this.phase='ended';return this.result;}
 resign(){if(!this.chess||this.phase!=='playing')return false;this.result={winner:this.isAI?'b':this.turn==='w'?'b':'w',reason:'Desistência'};this.phase='ended';this.pending=null;this.version++;return true;}
 undo(){this.pending=null;if(!this.events.length)return false;if(!this.chess){if(!this.room.undo())return false;this.events.pop();this.lastMove=this.room.lastMove;this.result=this.room.result;this.phase=this.result?'ended':'playing';this.version++;return true;}const count=this.isAI&&this.chess.turn()==='w'&&this.events.length>1?2:1;for(let i=0;i<count;i++){this.chess.undo();this.events.pop();}this.phase='playing';this.result=null;this.lastMove=this.chess.history({verbose:true}).at(-1)??null;this.version++;return true;}
}
