// Parametric garment in shoulder-width units. Torso sections are elliptical
// rings. Sleeves have independent local coordinate frames along the humeri.
import {clamp} from './body.mjs';
const PI=Math.PI, {sin,cos,sqrt,abs}=Math;
const lerp=(a,b,f)=>a+(b-a)*f;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export const patterns={
 tshirt_001:{center:654,half:316,top:266,edge:133,shoulder:302,hem:1097,neck:.405,base:[37,67,108],
   cuffs:[[99,663,270,776],[1210,649,1037,776]],roots:[[294,312,341,407],[1012,319,988,407]]},
 shirt_002:{center:543,half:254,top:350,edge:258,shoulder:387,hem:1201,neck:.405,base:[39,39,42],
   cuffs:[[90,622,228,753],[997,621,860,747]],roots:[[246,392,302,479],[842,392,780,479]]},
 tshirt_003:{center:627,half:282,top:225,edge:121,shoulder:301,hem:1151,neck:.407,base:[174,148,110],
   cuffs:[[135,618,301,701],[1120,612,947,704]],roots:[[300,304,385,385],[948,304,866,385]]}
};
export function buildMesh(p,id,choice,base,adjust,preview=false){
 const f=patterns[id],shirt=id==='shirt_002';
 const width=adjust.width*choice.chest_width_flat_cm/base.chest_width_flat_cm;
 const length=adjust.length*choice.body_length_cm/base.body_length_cm;
 const loose=width-1;
 const height=clamp(p.hipLength+.304,1.58,2.07)*length;
 const topShift=adjust.height;
 const vertices=[],indices=[];
 function surface(cols,rows,vertex){
   const offset=vertices.length;
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
     vertices.push(vertex(i/cols,j/rows));
     if(i&&j){const k=offset+j*(cols+1)+i;indices.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)}
   }
 }
 function project(x,y,z,u,v,light,part){
   // Weak perspective, with a small depth-dependent magnification.
   const mag=clamp(1+z*.055,.92,1.08);
   return {x:p.x+p.unit*x*mag,y:p.y+p.unit*(y*mag+topShift),z,u,v,light,part};
 }
 // The neckline maps only to the outside front fabric, never the inner label.
 for(const front of [true,false])surface(48,36,(i,t)=>{
   const theta=(i-.5)*PI+(front?0:PI),s=sin(theta),c=cos(theta);
   const q=abs(s),n=Math.min(1,q/f.neck),neckCurve=shirt?1-n**.85:sqrt(1-n*n);
   const outer=Math.max(0,(q-f.neck)/(1-f.neck));
   const slope=.151*outer**1.4;
   const neckDip=(shirt?.212:.148)*neckCurve;
   let top=-.275+slope+(front?neckDip:.028*neckCurve);
   // Keep the far neckline behind the wearer from either direction.
   if(!preview){
     const far=(front?-1:1)*cos(p.yaw);
     top+=smooth((far+.12)/.84)*neckCurve*(front?.045:.198);
   }
   const hem=height+(shirt?.072:.018)*(1-q*q)+.009*sin(14*theta+.5);
   const localY=lerp(top,hem,t);
   const vBody=smooth((localY+.05)/Math.max(.01,p.hipLength));
   const yaw=lerp(p.yaw,p.hipYaw,vBody),tilt=lerp(p.tilt,p.hipTilt,vBody);
   const waist=.042*Math.exp(-(((t-.6)/.23)**2));
   const drape=.009*sin(theta*13+2*t+p.shift*3)+.006*cos(theta*18-t*2);
   const rad=(.584+.02*cos(2*PI*t)-waist+.025*t+loose*(.26+.27*t)+drape*t);
   const depth=(.25+.112*sin(PI*(t*.72+.12))+.05*loose+drape)*(.58+.42*smooth(t/.19));
   const X=rad*s*(1-.145*(1-smooth(t/.065))),Z=depth*c;
   const x1=X*cos(yaw)+Z*sin(yaw),z1=Z*cos(yaw)-X*sin(yaw);
   const x=x1*cos(tilt)+p.shift*(localY/p.hipLength);
   const y=localY+x1*sin(tilt);
   const uvTop=front?f.edge+neckCurve*(f.top-f.edge)+outer*(f.shoulder-f.edge):f.top+96;
   const u=front?f.center+s*f.half*(1-.102*outer*(1-smooth(t/.6))):f.center-f.half*(.41+.19*s);
   const v=front?lerp(uvTop,f.hem,t):lerp(uvTop,f.hem-28,t);
   let light=.77+.235*Math.max(0,cos(theta+yaw-.38))+.026*sin(theta*13+3*t)-.12*(1-smooth(t/.055))*(q<.51?1:0);
   if(!front){
     // Plain back panel sampled away from the placket. Model the yoke,
     // binding, hem and drape separately from the front texture.
     const fold=sin(17*s+2*t)*.037+sin(29*s-3*t)*.026;
     light+=fold*(.35+.65*t);
     if(t<.025&&q<.48)light-=.12;
     if(shirt&&abs(t-.1667)<.006)light-=.083;
     if(t>.985)light-=.087;
   }
   return project(x,y,z1,u,v,light,0);
 });
 // Bridge the two top edges from the collar out to each armhole.
 // Without this panel the neckline has two spikes when seen in profile.
 const backOffset=49*37;
 for(const sign of [-1,1]){
   surface(17,8,(i,t)=>{
     const col=24+sign*(7+Math.round(17*i));
     const a=vertices[col],b=vertices[backOffset+48-col];
     const rise=sin(PI*t)*(.018+.018*i)*(1-i);
     return {x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)-p.unit*rise,z:lerp(a.z,b.z,t),
       u:f.center-f.half*(.22+.25*i),v:f.top+70+48*t,light:.905+.08*sin(PI*t)-.065*i,part:0};
   });
 }
 for(let idx=0;idx<2;idx++){
   const side=idx?1:-1,arm=p.arms[idx];
   const {ax,ay,az}=arm;
   const mag=Math.max(.01,Math.hypot(ax,ay,az)),flat=Math.max(.01,Math.hypot(ax,ay));
   const dx=ax/mag,dy=ay/mag,dz=az/mag;
   // Orthonormal radial vectors, one projects outwards and the other forwards.
   const outward=side*(cos(p.yaw)<0?-1:1);
   const ux=outward*ay/flat,uy=-outward*ax/flat;
   const vx=-ax/flat*dz,vy=-ay/flat*dz,vz=flat/mag;
   const sx=side*.488*cos(p.yaw)*cos(p.tilt),sy=side*.488*cos(p.yaw)*sin(p.tilt)+.005,sz=-side*.488*sin(p.yaw);
   const len=clamp(mag,.63,.96)*(shirt?.82:.765)*choice.sleeve_length_cm/base.sleeve_length_cm*(.6+.4*adjust.length);
   const root=f.roots[idx],cuff=f.cuffs[idx];
   const sleeveStart=vertices.length;
   surface(32,16,(i,t)=>{
     const a=i*2*PI,c=cos(a),s=sin(a);
     const r=(.189+.13*loose+(shirt?.012:0)+.009*t)*(.39+.61*Math.sqrt(smooth(t/.225)));
     const u=c*r, v=s*r*.94;
     const d=lerp(-.14,len,t)+.022*c*t*abs(cos(p.yaw));
     const x=sx+dx*d+ux*u+vx*v+side*.038*t*cos(p.yaw);
     const y=sy+dy*d+uy*u+vy*v+.024*(1-smooth(t/.25));
     const z=sz+dz*d+vz*v+.012;
     const k=(1-c*(.55+.45*abs(cos(p.yaw))))*.5;
     const tx=lerp(lerp(root[0],root[2],k),lerp(cuff[0],cuff[2],k),t);
     const ty=lerp(lerp(root[1],root[3],k),lerp(cuff[1],cuff[3],k),t);
     const light=.73+.285*Math.max(0,s)+.056*outward*c*abs(cos(p.yaw))-.09*k+.035*cos(a*8+t)-.106*smooth((t-.92)/.08);
     return project(x,y,z,tx,ty,light,idx+1);
   });
   // Recessed lining in the sleeve opening prevents the body texture
   // from spilling through the cuff on oblique views.
   const end=sleeveStart+16*33,mid=vertices.length;
   const a=vertices[end],b=vertices[end+16];
   vertices.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2-.015,
    u:(a.u+b.u)/2,v:(a.v+b.v)/2,light:.46,part:idx+1});
   for(let k=0;k<32;k++)indices.push(mid,end+k,end+k+1);
 }
 return {vertices,indices,height,pattern:f,width};
}

