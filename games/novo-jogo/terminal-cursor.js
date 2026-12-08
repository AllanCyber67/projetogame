import * as THREE from "./vendor/three.module.js";

// Classic Windows arrow: its hotspot is the upper-left tip, not its bounds.
export function createTerminalCursor() {
  const cursor=new THREE.Group();cursor.name="Cursor da área de trabalho";cursor.visible=false;
  const pixel=.72/640;
  function layer(points,color,order) {
    const shape=new THREE.Shape();
    points.forEach(([x,y],index)=>index?shape.lineTo(x*pixel,-y*pixel):shape.moveTo(x*pixel,-y*pixel));shape.closePath();
    const material=new THREE.MeshBasicMaterial({color,transparent:true,depthTest:false,depthWrite:false,toneMapped:false});
    material.onBeforeCompile=shader=>{
      shader.uniforms.cursorHotspot={value:cursor.position};
      shader.vertexShader='varying vec2 desktopPoint;\nuniform vec3 cursorHotspot;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndesktopPoint=cursorHotspot.xy+position.xy;');
      shader.fragmentShader='varying vec2 desktopPoint;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('void main() {','void main() {\nif(desktopPoint.x < -.58 || desktopPoint.x > .58 || desktopPoint.y < -.36 || desktopPoint.y > .36) discard;');
    };
    material.customProgramCacheKey=()=>"terminal-arrow-clipped-v1";
    const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),material);mesh.renderOrder=order;cursor.add(mesh);
  }
  layer([[0,0],[0,20],[5,15],[9,24],[12,22],[8,14],[15,14]],0x080808,10);
  layer([[1,2],[1,17],[5,12],[10,22],[11,21],[7,13],[12,13]],0xffffff,11);
  return cursor;
}
