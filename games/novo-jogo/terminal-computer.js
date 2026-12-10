import * as THREE from './vendor/three.module.js';
import {createDesktopApps} from './terminal-apps.js';
import {createTerminalCursor} from './terminal-cursor.js';
import {createTaskbar} from './terminal-desktop.js';
// The same interactive screen is installed in the garden and in the train.
export function createTerminalComputer(parent,{canvas=null,position=[0,1.48,0],tilt=-.10,color=0x243c36}={}){
 const screenCanvas=canvas??document.createElement('canvas'),screenRig=new THREE.Group();screenRig.name='Computador · terminal';screenRig.position.set(...position);screenRig.rotation.x=tilt;parent.add(screenRig);
 const chassis=new THREE.Mesh(new THREE.BoxGeometry(1.2,.76,.16),new THREE.MeshStandardMaterial({color,metalness:.35,roughness:.55}));chassis.name='Computador';chassis.castShadow=chassis.receiveShadow=true;screenRig.add(chassis);
 screenCanvas.width=1024;screenCanvas.height=640;const ctx=screenCanvas.getContext('2d');ctx.fillStyle='#397ad6';ctx.fillRect(0,0,1024,640);
 const texture=new THREE.CanvasTexture(screenCanvas);texture.colorSpace=THREE.SRGBColorSpace;
 const display=new THREE.Mesh(new THREE.PlaneGeometry(1.16,.72),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));display.name='Área de trabalho do terminal';display.position.z=.081;screenRig.add(display);
 if(typeof document!=='undefined')new THREE.TextureLoader().load(new URL('./assets/terminal-wallpaper.png',import.meta.url).href,wallpaper=>{wallpaper.colorSpace=THREE.SRGBColorSpace;display.material.map=wallpaper;display.material.needsUpdate=true;texture.dispose();});
 const apps=createDesktopApps(display,typeof document!=='undefined'?document.createElement('canvas'):screenCanvas);apps.setViewed(false);apps.update();
 const cursor=createTerminalCursor();display.add(cursor);const taskbar=createTaskbar(display,typeof document!=='undefined'?document.createElement('canvas'):screenCanvas);taskbar.update();
 return{screenRig,display,cursor,apps,taskbar};
}
