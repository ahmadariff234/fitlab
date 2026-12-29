import {clamp} from './body.mjs';
import {buildMesh} from './mesh.mjs';
const textures=new WeakMap();
function texture(image){
 if(!textures.has(image)){
   const c=document.createElement('canvas');
   c.width=image.naturalWidth;c.height=image.naturalHeight;
   const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
   textures.set(image,ctx.getImageData(0,0,c.width,c.height));
 }
 return textures.get(image);
}
// CPU z-buffer keeps the camera compositor usable on laptops without a dedicated GPU.
export function raster(mesh,tex,w,h,zbuf,pixels,parts){
 zbuf.fill(-100);parts.fill(0);
 const vert=mesh.vertices,ind=mesh.indices,tw=tex.width,src=tex.data,base=mesh.pattern.base;
 for(let k=0;k<ind.length;k+=3){
   const a=vert[ind[k]],b=vert[ind[k+1]],c=vert[ind[k+2]];
   const bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y;
   const det=bx*cy-cx*by;
   if(Math.abs(det)<.001)continue;
   const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))), x1=Math.min(w-1,Math.floor(Math.max(a.x,b.x,c.x)));
   const y0=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y))), y1=Math.min(h-1,Math.floor(Math.max(a.y,b.y,c.y)));
   const inv=1/det;
   for(let y=y0;y<=y1;y++){
     for(let x=x0;x<=x1;x++){
       const X=x-a.x,Y=y-a.y;
       const j=(X*cy-Y*cx)*inv,l=(Y*bx-X*by)*inv,m=1-j-l;
       if(j<-.0001||l<-.0001||m<-.0001)continue;
       const i=y*w+x,z=m*a.z+j*b.z+l*c.z;
       if(z<zbuf[i])continue;
       const u=(m*a.u+j*b.u+l*c.u+.5)|0,v=(m*a.v+j*b.v+l*c.v+.5)|0;
       const ix=(v*tw+u)*4,d=i*4,light=m*a.light+j*b.light+l*c.light;
       const ok=src[ix+3]>200;
       zbuf[i]=z;parts[i]=a.part+1;
       pixels[d]=(ok?src[ix]:base[0])*light;
       pixels[d+1]=(ok?src[ix+1]:base[1])*light;
       pixels[d+2]=(ok?src[ix+2]:base[2])*light;
     }
   }
 }
}
function nearLine(x,y,a,b,r){
 const dx=b.x-a.x,dy=b.y-a.y;
 const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy+.001),0,1);
 const u=x-a.x-dx*t,v=y-a.y-dy*t;
 return u*u+v*v<r*r;
}
function foreground(x,y,p){
 for(const arm of p.arms){
   if(!arm.forearm)continue;
   const [a,b,c]=arm.forearm;
   if(nearLine(x,y,a,b,.132*p.unit)||nearLine(x,y,b,c,.149*p.unit))return true;
 }
 return false;
}
export function makeRenderer(){
 let depth,parts,colors;
 return function draw(ctx,p,{item,choice},adjust,mask=null,preview=false){
   const {width:w,height:h}=ctx.canvas,n=w*h;
   if(!depth||depth.length!==n){
     depth=new Float32Array(n);colors=new Uint8ClampedArray(n*4);parts=new Uint8Array(n);
   }
   const base=item.sizes.find(s=>s.size==='M');
   const mesh=buildMesh(p,choice.id,choice,base,adjust,preview);
   raster(mesh,texture(item.image),w,h,depth,colors,parts);
   const frame=preview?ctx.createImageData(w,h):ctx.getImageData(0,0,w,h);
   const out=frame.data,unit=p.unit;
   // The segmenter sees the mirrored frame. Labels are background, hair,
   // body skin, face skin, clothing, and other accessories, in that order.
   const mw=mask?.width,mh=mask?.height,labels=mask?.data;
   const ratio=mask?.origin?clamp(mask.origin.unit/unit,.76,1.3):1;
   const sx=mw/w*ratio,sy=mh/h*ratio;
   const ox=mask?.origin?(mask.origin.x-p.x*ratio)*mw/w:0;
   const oy=mask?.origin?(mask.origin.y-p.y*ratio)*mh/h:0;
   const x0=0,x1=w;
   // Only restore foreground near the head and lower arms, never clip
   // the torso to a delayed coarse silhouette or copy patterns through it.
   function coverage(tx,ty,arm){
     const x=Math.floor(tx),y=Math.floor(ty);
     if(x<0||y<0||x>=mw-1||y>=mh-1)return 0;
     const accept=k=>k===1||k===3||k===2||arm&&k===5?1:0;
     const k=y*mw+x,a=tx-x,b=ty-y;
     return (1-b)*((1-a)*accept(labels[k])+a*accept(labels[k+1]))
           +b*((1-a)*accept(labels[k+mw])+a*accept(labels[k+mw+1]));
   }
   for(let y=0;y<h;y++){
     const row=(y*sy+oy|0)*mw;
     const ry=(y-p.y)/unit-adjust.height;
     const center=p.x+p.shift*unit*ry/p.hipLength;
     for(let x=x0;x<x1;x++){
       const i=y*w+x,d=i*4,part=parts[i];
       if(preview){
         if(part){out[d]=colors[d];out[d+1]=colors[d+1];out[d+2]=colors[d+2];out[d+3]=255}
         continue;
       }
       if(!part)continue;
       const rx=Math.abs(x-center)/unit;
       const mx=x*sx+ox,my=y*sy+oy;
       const arm=foreground(x,y,p);
       let blend=1;
       if(labels){
         const head=ry<.015&&rx<.31;
         const hair=ry<.34&&rx<.41;
         if(head||arm)blend-=coverage(mx,my,arm);
         else if(hair&&labels[row+Math.floor(mx)]===1)blend=0;
         // Only trust face labels away from the neck when the mask
         // places them near a plausible head location.
         if(ry<.52&&rx<.38&&labels[row+Math.floor(mx)]===3)blend=0;
       }else if(arm&&ry>.27&&rx<.56)blend=0;
       if(!blend)continue;
       if(!parts[i-1]||!parts[i+1]||!parts[i-w]||!parts[i+w])blend*=.76;
       out[d]=colors[d]*blend+out[d]*(1-blend);
       out[d+1]=colors[d+1]*blend+out[d+1]*(1-blend);
       out[d+2]=colors[d+2]*blend+out[d+2]*(1-blend);
     }
   }
   ctx.putImageData(frame,0,0);
 };
}

