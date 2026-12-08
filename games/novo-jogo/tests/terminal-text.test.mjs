import test from "node:test";
import assert from "node:assert/strict";
import {createCentralSession,CLIMAR_DELAY} from "../central-session.js";
import {createCentralWindow,centralTextLayout} from "../central-window.js";
import {DELIVERY_CODE} from "../landmarks.js";
import {GAME_START} from "../game-clock.js";
function ready(){let now=GAME_START;const session=createCentralSession({now:()=>now});session.markRead();now+=CLIMAR_DELAY;session.update(.01);session.downloadClimar();const app=createCentralWindow();app.setSession(session);app.open();app.selectTab(2);app.tick();return {app,session};}

test("drag selects just the numeric code in either direction, preserving leading zeroes",()=>{
  const {app,session}=ready();let copied="";app.setSelectionHandler(value=>copied=value);
  const line=centralTextLayout(app.state).lines.find(line=>line.text.includes(DELIVERY_CODE));
  const x=line.x+line.text.indexOf(DELIVERY_CODE)*7.2,y=line.y-5,end=x+DELIVERY_CODE.length*7.2;
  for(const [from,to] of [[x,end],[end,x]]){app.down(from,y);app.move(to,y);app.up(to,y);assert.equal(app.selectedText,DELIVERY_CODE);assert.equal(copied,DELIVERY_CODE);assert.equal(app.state.selection.focus===app.state.selection.anchor,false);}
  assert.equal(session.snapshot.messages.filter(m=>m.id==="central:location-code").length,1);
});

test("select all includes the full conversation, and leaving Support clears only the selection",()=>{
  const {app}=ready();let bridge="";app.setSelectionHandler(value=>bridge=value);app.selectAllText();
  assert.ok(app.selectedText.includes("CONEXÃO ESTABELECIDA"));assert.ok(app.selectedText.includes(DELIVERY_CODE));assert.equal(bridge,app.selectedText);
  app.selectTab(0);assert.equal(app.selectedText,"");assert.equal(bridge,"");assert.equal(app.state.data.messages.length,3);
  app.selectTab(2);app.selectAllText();app.cancel();assert.equal(app.selectedText,"");
});
