import test from "node:test";
import assert from "node:assert/strict";
import {createIconLayout,DESKTOP_GRID as GRID} from "../desktop-icons.js";

function drag(layout,id,x,y) {
  const icon=layout.icons.find(icon=>icon.id===id);
  layout.down(icon.x+30,icon.y+25);layout.move(x+30,y+25);layout.up();
}

test("four named icons select independently and require deliberate movement to drag",()=>{
  const layout=createIconLayout();assert.deepEqual(layout.icons.map(i=>i.label),["Lixeira","macronet","CENTRAL.exe","CMD"]);
  layout.down(40,30);layout.move(42,32);
  assert.equal(layout.dragging,false);layout.up();assert.equal(layout.icons[0].selected,true);
  assert.equal(layout.icons[0].column,0);assert.equal(layout.icons[0].row,0);
  layout.down(500,500);assert.equal(layout.icons.some(i=>i.selected),false);
});

test("drag preserves grab offset and snaps to an invisible grid after release",()=>{
  const layout=createIconLayout();layout.down(30,30);layout.move(257,175);
  const moving=layout.icons[0];assert.equal(moving.x,235);assert.equal(moving.y,153);
  assert.equal(layout.dragging,true);layout.up();
  assert.equal(layout.icons[0].x,GRID.margin+2*GRID.cellWidth);
  assert.equal(layout.icons[0].y,GRID.margin+2*GRID.cellHeight);
});

test("occupied cells never stack icons and cancel returns to the original cell",()=>{
  const layout=createIconLayout();drag(layout,"central",8,8);
  const positions=layout.snapshot().map(i=>`${i.column},${i.row}`);
  assert.equal(new Set(positions).size,4);
  const before=layout.snapshot();const icon=layout.icons[0];
  layout.down(icon.x+20,icon.y+20);layout.move(600,300);layout.cancel();
  assert.deepEqual(layout.snapshot(),before);assert.equal(layout.dragging,false);
});

test("all icon artwork and labels remain above the taskbar and inside the desktop",()=>{
  for(const [x,y] of [[-10000,-10000],[10000,-10000],[-10000,10000],[10000,10000]]) {
    const layout=createIconLayout();drag(layout,"central",x,y);
    const icon=layout.icons.find(i=>i.id==="central");
    assert.ok(icon.x>=0&&icon.x+GRID.iconWidth<=GRID.width);
    assert.ok(icon.y>=0&&icon.y+GRID.iconHeight<=GRID.height);
  }
});

test("saved positions restore exactly, malformed saves stay usable and stationary drags avoid redraws",()=>{
  let saved;const layout=createIconLayout([],value=>saved=value);
  drag(layout,"central",8+4*96,8+3*94);drag(layout,"trash",8,8+2*94);
  assert.deepEqual(createIconLayout(saved).snapshot(),layout.snapshot());
  for(const value of [null,{},[{id:"trash",column:999,row:-99},{id:"central",column:0,row:0}]]) {
    const icons=createIconLayout(value).snapshot();assert.equal(new Set(icons.map(i=>`${i.column},${i.row}`)).size,4);
  }
  layout.down(30,8+2*94+25);layout.move(500,300);const revision=layout.revision;
  layout.move(500,300);assert.equal(layout.revision,revision);
});
