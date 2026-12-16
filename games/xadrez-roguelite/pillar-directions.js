export function pillarDirection(from,to){if(from[0]!==to[0])return to[0]>from[0]?'east':'west';return Number(to[1])>Number(from[1])?'north':'south';}
export const FALLEN_PILLARS=['north','south','east','west'].map(direction=>'pillar-fallen-'+direction);
const STEPS={north:[0,1],south:[0,-1],east:[1,0],west:[-1,0]};
export function nextPillarSquare(at,direction){const[dx,dy]=STEPS[direction];const file='abcdefgh'.indexOf(at[0])+dx,rank=Number(at[1])+dy;return file>=0&&file<8&&rank>=1&&rank<=8?'abcdefgh'[file]+rank:null;}
export function obstacleCells(obstacle){return obstacle.direction?[obstacle.square,nextPillarSquare(obstacle.square,obstacle.direction)]:[obstacle.square];}
export function landingCells(at,direction){const first=nextPillarSquare(at,direction);return first?[first,nextPillarSquare(first,direction)]:[null,null];}
