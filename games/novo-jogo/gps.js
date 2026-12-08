import {GAZEBO,HELIPAD} from "./landmarks.js";
export const GPS=Object.freeze({width:256,height:256,metersPerPixel:.5,padding:22});
// World axes: -Z north, +X east. The map rotates around the fixed player dot.
export function projectGPS(point,player,heading,clampToEdge=true) {
  const dx=point.x-player.x,dz=point.z-player.z,cos=Math.cos(heading),sin=Math.sin(heading);
  let x=(dx*cos-dz*sin)/GPS.metersPerPixel,y=(dx*sin+dz*cos)/GPS.metersPerPixel;
  const radius=GPS.width/2-GPS.padding,divisor=Math.max(1,Math.hypot(x,y)/radius),offscreen=divisor>1;
  if(clampToEdge){x/=divisor;y/=divisor;}
  return {x:GPS.width/2+x,y:GPS.height/2+y,offscreen,distance:Math.hypot(dx,dz)};
}
export function compassGPS(heading){
  const center={x:0,z:0},distance=118*GPS.metersPerPixel;
  return [["N",0,-1],["S",0,1],["L",1,0],["O",-1,0]].map(([label,x,z])=>({label,...projectGPS({x:x*distance,z:z*distance},center,heading,false)}));
}
export function paintGPS(ctx,player,heading,elapsed,night=false) {
  const cx=GPS.width/2,cy=GPS.height/2;
  ctx.save();ctx.clearRect(0,0,GPS.width,GPS.height);ctx.beginPath();ctx.arc(cx,cy,127,0,Math.PI*2);ctx.clip();
  ctx.fillStyle=night?"#54782e":"#789c3c";ctx.fillRect(0,0,GPS.width,GPS.height);
  ctx.save();ctx.translate(cx,cy);ctx.rotate(heading);ctx.scale(1/GPS.metersPerPixel,1/GPS.metersPerPixel);ctx.translate(-player.x,-player.z);
  // Small terrain patches are anchored to the world, so they scroll and rotate
  // along with the actual structures rather than behaving as a static backdrop.
  const extent=94,tile=4;
  for(let z=Math.floor((player.z-extent)/tile)*tile;z<player.z+extent;z+=tile)for(let x=Math.floor((player.x-extent)/tile)*tile;x<player.x+extent;x+=tile){
    const n=Math.abs(Math.imul(x|0,73856093)^Math.imul(z|0,19349663))%7;
    ctx.fillStyle=night?["#52762e","#587d32","#5d8135"][n%3]:["#73983a","#7ba03f","#80a442"][n%3];ctx.fillRect(x,z,tile,tile);
    ctx.strokeStyle=night?"#658a3b":"#8eae4d";ctx.lineWidth=.22;ctx.beginPath();ctx.moveTo(x+n*.35,z+1);ctx.lineTo(x+.5+n*.35,z+2);ctx.stroke();
  }
  ctx.save();ctx.translate(HELIPAD.x,HELIPAD.z);
  ctx.fillStyle=night?"#677e38":"#8b9c4b";ctx.beginPath();ctx.arc(0,0,HELIPAD.clearingRadius,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#ebcf49";ctx.lineWidth=.5;ctx.beginPath();ctx.arc(0,0,HELIPAD.radius-.25,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle="#ebcf49";ctx.fillRect(-2.475,-3.5,.65,7);ctx.fillRect(1.825,-3.5,.65,7);ctx.fillRect(-2.15,-.325,4.3,.65);ctx.restore();
  ctx.save();ctx.translate(GAZEBO.x,GAZEBO.z);
  ctx.fillStyle="#b7c19a";
  for(let turn=0;turn<4;turn++){ctx.save();ctx.rotate(turn*Math.PI/2);ctx.fillRect(-1.3,3.8,2.6,2.36);ctx.restore();}
  ctx.fillStyle="#cad0b0";ctx.beginPath();ctx.arc(0,0,GAZEBO.radius,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#445b3b";ctx.lineWidth=.22;
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*4.15,Math.sin(a)*4.15);ctx.stroke();}
  ctx.strokeStyle="#354f36";ctx.lineWidth=.5;ctx.beginPath();ctx.arc(0,0,4.15,0,Math.PI*2);ctx.stroke();ctx.restore();ctx.restore();
  // A restrained range grid overlays the actual map, not a blank radar screen.
  ctx.strokeStyle=night?"#304e383f":"#35542b3f";ctx.lineWidth=.6;
  for(const radius of [32,64,96]){ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.stroke();}
  const gazebo=projectGPS(GAZEBO,player,heading);
  ctx.fillStyle="#153f9c";ctx.beginPath();ctx.arc(gazebo.x,gazebo.y,3.6,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#63acff";ctx.beginPath();ctx.arc(gazebo.x,gazebo.y,2.4,0,Math.PI*2);ctx.fill();
  ctx.font="bold 12px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
  for(const point of compassGPS(heading)){
    ctx.fillStyle="#29442c";ctx.beginPath();ctx.arc(point.x,point.y,8,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=point.label==="N"?"#ffffff":"#e0ebc0";ctx.fillText(point.label,point.x,point.y+.5);
  }
  ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(cx,cy,2,0,Math.PI*2);ctx.fill();ctx.restore();
  return {gazebo,helipad:projectGPS(HELIPAD,player,heading)};
}
