import test from 'node:test';
import assert from 'node:assert/strict';
import {roomVisibility,fogRects,FOG_COLOR} from '../room-visibility.js';
import {RoomBook,blankRoom,shapeRoom,validateFloors} from '../room-book.js';
import {ChessBattle} from '../engine.js';
const cells=['e1','d1','d2','e2','e3','f3','g3','h3','h4'],dark=['e2','e3','f3','h3','h4'];
const white=square=>({square,type:'k',color:'w'}),black=square=>({square,type:'p',color:'b'});
const view=pieces=>roomVisibility(cells,dark,pieces);
const sorted=set=>[...set].sort();
test('rooms without dark floor keep full visibility',()=>{assert.deepEqual(sorted(roomVisibility(cells,[],[]).visible),[...cells].sort());});
test('only the allied occupied exterior is visible, enemies do not reveal interiors',()=>{assert.deepEqual(sorted(view([white('e1'),black('h4')]).visible),['d1','d2','e1','g3']);});
test('entering any dark cell reveals every dark cell in the room and hides the exterior again',()=>{assert.deepEqual(sorted(view([white('e2')]).visible),['e2','e3','f3','h3','h4']);assert.deepEqual(sorted(view([white('e1')]).visible),['d1','d2','e1','g3']);});
test('separated allied pieces reveal their regions together until the last ally leaves',()=>{assert.deepEqual(sorted(view([white('e2'),{square:'d2',type:'p',color:'w'}]).visible),['d1','d2','e1','e2','e3','f3','g3','h3','h4']);assert.equal(view([white('e2')]).hidden.has('d2'),true);});
test('separated and diagonal dark cells belong to one zone and hide again without allies',()=>{const r=roomVisibility(['a1','b2'],['a1','b2'],[white('a1')]);assert.deepEqual([...r.visible],['a1','b2']);assert.equal(view([]).hidden.size,cells.length);});
test('dark floor survives JSON roundtrip and removing floor trims its metadata',()=>{const r={...blankRoom(8,8),cells,darkCells:dark};const b=new RoomBook([{id:'f',rooms:[r]}]);assert.deepEqual(RoomBook.import(b.export()).floors[0].rooms[0].darkCells,dark);assert.equal(shapeRoom(r,cells.filter(at=>at!=='f3')).darkCells.includes('f3'),false);});
test('invalid, repeated or off-floor dark markers are rejected',()=>{for(const darkCells of[null,['a1'],['e2','e2'],['z9']])assert.throws(()=>validateFloors([{id:'f',rooms:[{...blankRoom(8,8),cells,darkCells}]}]));});
test('fog does not restrict legal entry or stop hidden enemy turns',()=>{const r={...blankRoom(8,8),darkCells:['h7','h6','h5'],pieces:[white('e1'),black('h7')]};const g=new ChessBattle();g.loadCampaign([{id:'f',rooms:[r]}],'f',r.id);assert.ok(g.move('e1','e2').ok);assert.ok(g.enemyMove().ok);assert.ok(g.pieces.some(p=>p.color==='b'&&p.square!=='h7'));assert.ok(g.legalMoves('e2').some(m=>m.to==='e3'));});

test('disconnected ordinary tiles remain visible with any ally outside a dark chain',()=>{
 const r=roomVisibility(['a1','c3','h8','h7'],['h8','h7'],[white('a1')]);
 assert.deepEqual(sorted(r.visible),['a1','c3']);assert.deepEqual(sorted(r.hidden),['h7','h8']);
 const interior=roomVisibility(['a1','c3','h8','h7'],['h8','h7'],[white('h7')]);
 assert.deepEqual(sorted(interior.hidden),['a1','c3']);
});
test('stale dark markers outside the actual floor do not activate exterior hiding',()=>{
 assert.deepEqual(sorted(roomVisibility(['a1','c3'],['h8'],[white('a1')]).visible),['a1','c3']);
});
test('fog is one solid green surface extending over exposed trim without covering revealed neighbors',()=>{
 assert.equal(FOG_COLOR,'#102219');
 const rects=fogRects(['a1','b1','c1'],new Set(['c1']),'abcdefgh',8);
 assert.equal(rects.length,2);
 assert.equal(rects[0].x,2);assert.equal(rects[0].width,102);
 assert.equal(rects[1].x,104);assert.equal(rects[1].width,96);
 assert.equal(rects[1].x+rects[1].width,8+2*96);
 assert.equal(rects[0].height,108);
});
