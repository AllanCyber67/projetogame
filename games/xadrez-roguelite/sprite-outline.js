// Applied after downsampling: remove partial-alpha noise, fill single-pixel
// defects and add an opaque one-pixel silhouette, including inner contours.
export function outlinePixels(pixels,width,height,color=[43,49,40]){
 const mask=new Uint8Array(width*height),out=new Uint8ClampedArray(pixels.length);
 for(let i=0;i<mask.length;i++)mask[i]=pixels[i*4+3]>=96?1:0;
 const clean=mask.slice();
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){let neighbours=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)neighbours+=mask[(y+dy)*width+x+dx];const i=y*width+x;if(mask[i]&&neighbours===0)clean[i]=0;else if(!mask[i]&&neighbours===8)clean[i]=1;}
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=y*width+x,p=i*4;if(clean[i]){if(mask[i])out.set(pixels.subarray(p,p+3),p);else{const n=[-1,1,-width,width].map(d=>(i+d)*4).find(n=>n>=0&&n+3<pixels.length&&pixels[n+3]>=96);out.set(n===undefined?color:pixels.subarray(n,n+3),p);}out[p+3]=255;continue;}let edge=false;for(let dy=-1;dy<=1&&!edge;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx>=0&&xx<width&&yy>=0&&yy<height&&clean[yy*width+xx]){edge=true;break;}}if(edge){out.set(color,p);out[p+3]=255;}}
 return out;
}
