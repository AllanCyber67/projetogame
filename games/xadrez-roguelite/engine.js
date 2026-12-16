import {Chess,DEFAULT_POSITION} from './vendor/chess.js';
export {Chess};
export const ENCOUNTER_FEN='4k3/2p2p2/8/8/8/8/3P4/4K3 w - - 0 1';
export const NAMES={k:'Rei',q:'Rainha',r:'Torre',b:'Bispo',n:'Cavalo',p:'Peão'};
export const MODES={encounter:'Batalha inicial',classic:'Xadrez clássico · contra IA',local:'Xadrez clássico · 2 jogadores'};
export class ChessBattle{
 constructor(mode='encounter'){this.reset(mode);}
 reset(mode=this.mode){this.mode=Object.hasOwn(MODES,mode)?mode:'encounter';this.chess=new Chess(this.mode==='encounter'?ENCOUNTER_FEN:DEFAULT_POSITION);this.phase=this.mode==='encounter'?'preparation':'playing';this.pending=null;this.result=null;this.events=[];this.lastMove=null;this.version=(this.version??0)+1;}
 get turn(){return this.chess.turn();}get fen(){return this.chess.fen();}get isAI(){return this.mode!=='local';}get pieces(){return this.chess.board().flat().filter(Boolean);}get check(){return this.chess.isCheck();}
 canControl(square){const piece=this.chess.get(square);return !!piece&&(this.phase==='preparation'?piece.color==='w':this.phase==='playing'&&piece.color===this.turn&&(!this.isAI||this.turn==='w'));}
 legalMoves(square){if(this.phase!=='playing'||this.pending)return [];return this.chess.moves({square,verbose:true});}
 deploymentSquares(square){const p=this.chess.get(square);if(this.phase!=='preparation'||p?.color!=='w')return [];const ranks=p.type==='p'?[2]:[1,2],out=[];for(const r of ranks)for(const f of'abcdefgh'){const s=f+r;if(!this.chess.get(s))out.push(s);}return out;}
 deploy(from,to){if(!this.deploymentSquares(from).includes(to))return false;const p=this.chess.remove(from);this.chess.put(p,to);this.version++;return true;}
 start(){if(this.phase!=='preparation')return false;this.chess=new Chess(this.fen);this.phase='playing';this.version++;return true;}
 move(from,to,promotion=null){if(this.phase!=='playing')return {ok:false};const legal=this.chess.moves({square:from,verbose:true}).filter(m=>m.to===to);if(!legal.length)return {ok:false};if(legal.some(m=>m.isPromotion())&&!promotion){this.pending={from,to,fen:this.fen};return {ok:false,promotion:true};}if(promotion&&!['q','r','b','n'].includes(promotion))return {ok:false};let move;try{move=this.chess.move({from,to,...(promotion?{promotion}:{})});}catch{return {ok:false};}this.pending=null;this.lastMove=move;this.events.push({from,to,san:move.san,color:move.color,piece:move.piece,captured:move.captured,promotion:move.promotion});this.version++;this.updateResult();return {ok:true,move};}
 promote(type){const p=this.pending;if(!p||p.fen!==this.fen)return {ok:false};return this.move(p.from,p.to,type);}
 cancelPromotion(){this.pending=null;}
 updateResult(){const c=this.chess;if(c.isCheckmate())this.result={winner:this.turn==='w'?'b':'w',reason:'Xeque-mate'};else if(c.isStalemate())this.result={winner:null,reason:'Afogamento: não há lance legal'};else if(c.isInsufficientMaterial())this.result={winner:null,reason:'Material insuficiente'};else if(c.isThreefoldRepetition())this.result={winner:null,reason:'Repetição de posição'};else if(c.isDrawByFiftyMoves())this.result={winner:null,reason:'Regra dos 50 lances'};if(this.result)this.phase='ended';return this.result;}
 resign(){if(this.phase!=='playing')return false;this.result={winner:this.isAI?'b':this.turn==='w'?'b':'w',reason:'Desistência'};this.phase='ended';this.pending=null;this.version++;return true;}
 undo(){this.pending=null;if(!this.events.length)return false;const count=this.isAI&&this.chess.turn()==='w'&&this.events.length>1?2:1;for(let i=0;i<count;i++){this.chess.undo();this.events.pop();}this.phase='playing';this.result=null;this.lastMove=this.chess.history({verbose:true}).at(-1)??null;this.version++;return true;}
}
