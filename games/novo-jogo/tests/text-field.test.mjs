import test from "node:test";
import assert from "node:assert/strict";
import {createTextField} from "../text-field.js";
import {createCentralWindow,centralLayout} from "../central-window.js";
import {createCentralSession} from "../central-session.js";
import {createEditorWindow} from "../editor-window.js";

test("click moves insertion point instead of selecting everything or replacing the draft",()=>{
  const field=createTextField({measure:text=>text.length*10});let native;
  field.setEditor({focus:(...args)=>native=args,blur(){}});field.setValue("5350628");
  field.down(0);field.up(0);assert.deepEqual(native.slice(0,3),["5350628",0,0]);assert.equal(field.value,"5350628");
  field.setValue("05350628",1,1);field.down(30);field.up(30);assert.deepEqual(native.slice(0,3),["05350628",3,3]);
  field.setValue("053X50628",4,4);assert.equal(field.state.focus,4);assert.equal(field.value,"053X50628");
});

test("drag selection supports both directions and native arrow-key caret updates",()=>{
  const field=createTextField({measure:text=>text.length*10});let native;
  field.setEditor({focus:(...args)=>native=args,blur(){}});field.setValue("0123456789");
  field.down(20);field.move(60);field.up(60);assert.deepEqual(native.slice(1),[2,6,"forward"]);
  field.down(60);field.move(20);field.up(20);assert.deepEqual(native.slice(1),[2,6,"backward"]);
  field.syncSelection(1,1);assert.equal(field.state.focus,1);assert.equal(field.state.start,field.state.end);
});

test("long field reveals the actual caret at beginning or end",()=>{
  const field=createTextField({measure:text=>text.length*10,width:40});field.setValue("0123456789");assert.ok(field.state.scroll>0);
  field.syncSelection(0,0);assert.equal(field.state.scroll,0);field.down(20);field.up(20);assert.equal(field.state.focus,2);
  field.syncSelection(10,10);assert.ok(field.state.scroll>0);assert.equal(field.value,"0123456789");
});

test("report retains unsent text across clicks, blur, close and reopen",()=>{
  const session=createCentralSession(),form=createCentralWindow();form.setSession(session);session.chooseReply('antenna-received');session.chooseReply('request-report');session.startJob();form.open();form.editReport("date","01/12/2999");const f=centralLayout(form.state).fields[0];
  form.down(f.x+13,f.y+20);form.up(f.x+13,f.y+20);assert.equal(form.reportFields.date.value,"01/12/2999");assert.equal(form.reportFields.date.state.focus,0);
  form.blurFields();form.close();form.open();assert.equal(form.reportFields.date.value,"01/12/2999");
});

test("CMD caret clicks do not reset an uncommitted balance",()=>{
  const editor=createEditorWindow();editor.setSession(createCentralSession());editor.open();editor.editBalance("123,45");const s=editor.state;
  editor.down(s.x+26,s.y+280);editor.up(s.x+26,s.y+280);assert.equal(editor.state.balanceDraft,"123,45");assert.equal(editor.state.balanceEditing.focus,0);
  editor.blurBalance();editor.close();editor.open();assert.equal(editor.state.balanceDraft,"123,45");
});
