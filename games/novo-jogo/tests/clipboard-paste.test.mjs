import test from "node:test";
import assert from "node:assert/strict";
import {createPackageBrowser} from "../terminal-web.js";
import {createCentralWindow,centralTextLayout} from "../central-window.js";
import {createCentralSession} from "../central-session.js";

test("paste preserves the whole selected text, beyond the old 32-character cut",()=>{
  const session=createCentralSession(),window=createPackageBrowser(session);
  const text="Código de localização do heliporto: 05350628 — conteúdo inteiro, sem cortar os caracteres finais.";
  window.open();window.edit(text);
  assert.equal(window.state.draft,text);assert.ok(window.state.draft.length>32);
  assert.equal(window.submit(),false);assert.equal(window.state.draft,text);
});

test("multiline drag in either direction copies exactly the highlighted visual range",()=>{
  const session=createCentralSession();session.publish({id:"selection-check",text:"Primeira linha com acentuação e palavras suficientes para passar dos trinta e dois caracteres.\nSegunda linha: 05350628 — fim da seleção."});
  const window=createCentralWindow();window.setSession(session);window.open();window.selectTab(2);window.tick();
  const layout=centralTextLayout(window.state),a=layout.lines.find(line=>line.text.startsWith("Primeira linha")),b=layout.lines.find(line=>line.text.startsWith("Segunda linha"));
  const from={x:a.x+5*7.2,y:a.y-5},to={x:b.x+b.text.length*7.2,y:b.y-5};
  const expected=layout.text.slice(a.start+5,b.end);assert.ok(expected.length>32);
  for(const [start,end] of [[from,to],[to,from]]){
    let bridge="";window.setSelectionHandler(text=>bridge=text);window.down(start.x,start.y);window.move(end.x,end.y);window.up(end.x,end.y);
    assert.equal(window.selectedText,expected);assert.equal(bridge,expected);
    const form=createPackageBrowser(session);form.edit(bridge);assert.equal(form.state.draft,expected);
  }
});
