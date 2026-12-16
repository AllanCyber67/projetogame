const FILES='abcdefgh',VALUE={p:100,n:320,b:330,r:500,q:900,k:0};
const coords=s=>[FILES.indexOf(s?.[0]),Number(s?.[1])],valid=(f,r)=>f>=0&&f<8&&r>=1&&r<=8,square=(f,r)=>FILES[f]+r;
const clone=pieces=>pieces.map(p=>({...p}));
function attacks(from,to,pieces){const [f,r]=coords(from.square),[x,y]=coords(to),dx=x-f,dy=y-r;if(!dx&&!dy)return false;if(from.type==='p')return Math.abs(dx)===1&&dy===(from.color==='b'?-1:1);if(from.type==='k')return Math.max(Math.abs(dx),Math.abs(dy))===1;if(from.type==='n')return Math.abs(dx)*Math.abs(dy)===2;const diagonal=Math.abs(dx)===Math.abs(dy),straight=!dx||!dy;if(!((from.type==='b'&&diagonal)||(from.type==='r'&&straight)||(from.type==='q'&&(diagonal||straight))))return false;const sx=Math.sign(dx),sy=Math.sign(dy);for(let xx=f+sx,yy=r+sy;xx!==x||yy!==y;xx+=sx,yy+=sy)if(pieces.some(p=>p.square===square(xx,yy)))return false;return true;}
export class RoomCampaign{
 constructor(){this.room=1;this.pieces=[{square:'e1',type:'k',color:'w'}];this.turn='w';this.history=[];this.lastMove=null;this.result=null;this.needsPlacement=false;this.enPassant=null;}
 get kingSquare(){return this.pieces.find(p=>p.type==='k'&&p.color==='w')?.square;}
 get hasEnemies(){return this.pieces.some(p=>p.color==='b');}
 get check(){return this.attacked(this.kingSquare,'b');}
 attacked(at,color,pieces=this.pieces){return !!at&&pieces.some(p=>p.color===color&&attacks(p,at,pieces));}
 pieceAt(at){return this.pieces.find(p=>p.square===at);}
 fen(){const rows=[];for(let r=8;r>=1;r--){let row='',empty=0;for(let f=0;f<8;f++){const p=this.pieceAt(square(f,r));if(p){if(empty){row+=empty;empty=0;}row+=p.color==='w'?p.type.toUpperCase():p.type;}else empty++;}if(empty)row+=empty;rows.push(row);}return rows.join('/')+` ${this.turn} - - 0 ${1+Math.floor(this.history.length/2)}`;}
 get placementSquares(){return this.needsPlacement&&this.turn==='w'&&!this.result?[...FILES].map(f=>f+'2').filter(s=>!this.pieceAt(s)):[];}
 deployPawn(to){if(!this.placementSquares.includes(to))return {ok:false};this.history.push(this.snapshot());this.pieces.push({square:to,type:'p',color:'w'});this.needsPlacement=false;this.enPassant=null;this.lastMove={from:null,to,color:'w',piece:'p',flags:'drop',san:'@'+to};this.turn=this.hasEnemies?'b':'w';return {ok:true,move:this.lastMove,deployment:true};}
 legalMoves(from,{ignoreTurn=false}={}){const p=this.pieceAt(from);if(!p||this.result||this.needsPlacement||!ignoreTurn&&p.color!==this.turn)return [];const [f,r]=coords(from),moves=[];
  const add=(x,y)=>{if(!valid(x,y))return;const to=square(x,y),target=this.pieceAt(to);if(target?.color===p.color||target?.type==='k')return;const ep=p.type==='p'&&to===this.enPassant&&!target&&x!==f,removed=ep?square(x,r):to;const after=this.pieces.filter(q=>q.square!==from&&q.square!==removed).concat({...p,square:to});const king=after.find(q=>q.type==='k'&&q.color===p.color);if(king&&this.attacked(king.square,p.color==='w'?'b':'w',after))return;moves.push({from,to,color:p.color,piece:p.type,captured:ep?'p':target?.type,flags:ep?'e':target?'c':'n',...(p.type==='p'&&(y===1||y===8)?{promotion:'q'}:{})});};
  if(p.type==='k'){for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(dx||dy)add(f+dx,r+dy);}
  else if(p.type==='p'){const step=p.color==='b'?-1:1;if(valid(f,r+step)&&!this.pieceAt(square(f,r+step))){add(f,r+step);if(r===(p.color==='b'?7:2)&&!this.pieceAt(square(f,r+step*2)))add(f,r+step*2);}for(const dx of[-1,1]){const target=valid(f+dx,r+step)&&this.pieceAt(square(f+dx,r+step));if(target&&target.color!==p.color||valid(f+dx,r+step)&&square(f+dx,r+step)===this.enPassant&&this.pieceAt(square(f+dx,r))?.type==='p'&&this.pieceAt(square(f+dx,r))?.color!==p.color)add(f+dx,r+step);}}
  else if(p.type==='n'){for(const[dx,dy]of[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]])add(f+dx,r+dy);}
  else{const dirs=p.type==='b'?[[1,1],[1,-1],[-1,1],[-1,-1]]:p.type==='r'?[[1,0],[-1,0],[0,1],[0,-1]]:[[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]];for(const[dx,dy]of dirs)for(let x=f+dx,y=r+dy;valid(x,y);x+=dx,y+=dy){add(x,y);if(this.pieceAt(square(x,y)))break;}}
  return moves;
 }
 snapshot(){return {room:this.room,pieces:clone(this.pieces),turn:this.turn,lastMove:this.lastMove,result:this.result,needsPlacement:this.needsPlacement,enPassant:this.enPassant};}
 restore(s){this.room=s.room;this.pieces=clone(s.pieces);this.turn=s.turn;this.lastMove=s.lastMove;this.result=s.result;this.needsPlacement=s.needsPlacement;this.enPassant=s.enPassant;}
 move(from,to,promotion=null){const legal=this.legalMoves(from).find(m=>m.to===to);if(!legal)return {ok:false};const before=this.snapshot();this.history.push(before);const p=this.pieceAt(from),move={...legal,san:to};const removed=legal.flags==='e'?to[0]+from[1]:to;this.pieces=this.pieces.filter(p=>p.square!==removed);this.enPassant=p.type==='p'&&Math.abs(Number(to[1])-Number(from[1]))===2?to[0]+((Number(to[1])+Number(from[1]))/2):null;p.square=to;if(legal.promotion){p.type=['q','r','b','n'].includes(promotion)?promotion:'q';move.promotion=p.type;}this.lastMove=move;
  if(this.room<3&&p.color==='w'&&p.type==='k'&&to[1]==='8'){this.room++;const enemies=this.room===3?['d7','e7','f7']:['e7'];this.pieces=[{square:to[0]+'1',type:'k',color:'w'},...enemies.map(square=>({square,type:'p',color:'b'}))];this.turn='w';this.needsPlacement=this.room===3;this.enPassant=null;this.lastMove=null;return {ok:true,move,transition:true};}
  this.turn=this.hasEnemies?(p.color==='w'?'b':'w'):'w';if(this.turn==='w'&&this.check&&!this.pieces.some(p=>p.color==='w'&&this.legalMoves(p.square).length))this.result={winner:'b',reason:'Xeque-mate'};return {ok:true,move};
 }
 enemyMoves(){if(this.turn!=='b'||this.result)return [];return this.pieces.filter(p=>p.color==='b').flatMap(p=>this.legalMoves(p.square));}
 enemyMove(){if(this.turn!=='b'||this.result)return {ok:false};const moves=this.enemyMoves();if(!moves.length){this.history.push(this.snapshot());this.turn='w';this.enPassant=null;return {ok:true,pass:true};}
  const king=this.kingSquare,[kx,ky]=coords(king);let chosen=moves[0],best=-Infinity;for(const m of moves){const after=this.pieces.filter(p=>p.square!==m.from&&p.square!==m.to).concat({square:m.to,color:'b',type:m.promotion??m.piece}),[x,y]=coords(m.to),distance=Math.max(Math.abs(x-kx),Math.abs(y-ky)),capturable=distance===1&&!this.attacked(m.to,'b',after.filter(p=>p.square!==m.to));let score=(m.captured?VALUE[m.captured]:0)+(m.promotion?VALUE[m.promotion]:0)+(this.attacked(king,'b',after)?35:0)+(8-y)*3-(capturable?450:0);if(m.piece!=='p')score+=Math.min(4,distance)*4;if(score>best){best=score;chosen=m;}}return this.move(chosen.from,chosen.to,chosen.promotion);
 }
 undo(){const state=this.history.pop();if(!state)return false;this.restore(state);return true;}
}
