export function pillarDirection(from,to){if(from[0]!==to[0])return to[0]>from[0]?'east':'west';return Number(to[1])>Number(from[1])?'north':'south';}
export const FALLEN_PILLARS=['north','south','east','west'].map(direction=>'pillar-fallen-'+direction);
