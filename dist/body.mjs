// The display is mirrored. X grows to the right, Z towards the viewer.
export const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
const {abs,atan2,sin,cos,hypot,PI}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const good=(p,t=.3)=>p&&Number.isFinite(p.x+p.y+p.z)&&(p.visibility??1)>=t;
const wrap=a=>atan2(sin(a),cos(a));
const near=(a,ref)=>ref+wrap(a-ref);
const center=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
function measure(lm,world,w,h){
 if(!good(lm?.[11],.09)||!good(lm[12],.09)||!good(lm[11],.5)&&!good(lm[12],.5))return null;
 const points=lm.map(p=>({x:(1-p.x)*w,y:p.y*h,z:-p.z*w,visibility:p.visibility}));
 const [l,r]=[points[11],points[12]],{x,y}=center(l,r);
 const dx=r.x-l.x,dy=r.y-l.y,span=hypot(dx,dy);
 const hl=points[23],hr=points[24],hips=good(hl,.33)&&good(hr,.33);
 const hip=hips?center(hl,hr):null;
 const torso=hips&&hip.y>y?hypot(hip.x-x,hip.y-y):0;
 const depth=(a,b)=>world?.[b]&&Number.isFinite(world[b].z-world[a].z)
   ?[world[a].x-world[b].x,world[b].z-world[a].z]:[points[b].x-points[a].x,points[a].z-points[b].z];
 const [wx,wz]=depth(11,12);
 // The sign of dx is the distinction between a front and a back view.
 const worldCos=abs(wx)/Math.max(.0001,hypot(wx,wz));
 const scaleHint=torso/1.46;
 const tilt=clamp(atan2(dy*Math.sign(dx),abs(dx)),-.57,.57);
 const foreshortened=span/Math.max(.29,worldCos);
 const unit=scaleHint>0?clamp(foreshortened,scaleHint*.84,scaleHint*1.2):foreshortened;
 if(!Number.isFinite(unit)||x<0||x>w||y<0||y>h||unit>1.65*w)return null;
 return {x,y,points,world,depth,dx,span,wz,worldCos,tilt,unit,hip,torso,scaleHint};
}
function solve(m,prev,w,h){
 const {x,y,dx,span,wz,worldCos,tilt,points,world,depth,hip,torso,scaleHint}=m;
 const side=worldCos<.55||abs(dx)<.42*(prev?.unit||scaleHint||span);
 const prior=prev?.unit||scaleHint||m.unit;
 let measured=side?prior:m.unit;
 if(side&&scaleHint)measured=prev?mix(prior,clamp(scaleHint,.91*prior,1.09*prior),.24):scaleHint;
 if(!side&&worldCos>.93)measured=mix(measured,span,.7);
 if(measured<w*.048||measured>1.25*w)return null;
 const unit=prev?mix(prior,clamp(measured,prior*.81,prior*1.21),clamp(.16+abs(measured/prior-1)*2,.16,.62)):measured;
 // Unwrap across ±pi before smoothing, so a turn never swings through the front.
 const polarity=abs(wz)>.001?Math.sign(wz):Math.sign(sin(prev?.yaw||0))||1;
 const cosine=clamp(dx/unit,-1,1);
 const horizontal=Math.sign(dx)*worldCos;
 const ratio=clamp(mix(cosine,horizontal,side?.17:.32),-1,1);
 let angle=polarity*Math.acos(ratio);
 if(abs(ratio)>.97)angle=dx<0?PI:0;
 if(prev){
   const delta=wrap(angle-prev.yaw);
   angle=prev.yaw+clamp(delta,-.99,.99)*clamp(.26+abs(delta),.26,.86);
 }
 const turn=abs(cos(angle));
 const shoulderTilt=turn<.34?(prev?.tilt||0)*.87:tilt;
 const hipLength=torso?clamp((hip.y-y)/unit,1.18,1.78):prev?.hipLength??1.46;
 const shift=torso?clamp((hip.x-x)/unit,-.8,.8):-sin(shoulderTilt)*.65;
 let hipYaw=angle,hipTilt=shoulderTilt*.55;
 if(torso){
   const [hx,hz]=depth(23,24);
   const hipDir=near(atan2(hz,hx),angle);
   hipYaw=angle+clamp(hipDir-angle,-.35,.35)*.65;
   const dh=points[24].x-points[23].x;
   if(abs(dh)>.24*unit)hipTilt=clamp(atan2((points[24].y-points[23].y)*Math.sign(dh),abs(dh)),-.4,.4);
 }
 const jump=prev?hypot(prev.x-x,prev.y-y)/unit:1;
 const pos=clamp(.31+jump*4.8,.31,.96);
 const p={x,y,tilt:shoulderTilt,yaw:angle,unit,hipLength,shift,hipTilt,hipYaw};
 if(prev){
   for(const k of ['x','y'])p[k]=mix(prev[k],p[k],pos);
   for(const k of ['tilt','hipLength','shift','hipTilt'])p[k]=mix(prev[k],p[k],.31);
   p.hipYaw=angle+mix(wrap(prev.hipYaw-prev.yaw),hipYaw-angle,.33);
 }
 p.arms=[-1,1].map((sign,i)=>{
   const a=points[11+i],b=points[13+i],c=points[15+i],old=prev?.arms[i];
   const length=good(b,.32)?hypot(b.x-a.x,b.y-a.y)/unit:0;
   const valid=length>.1&&length<1.34;
   const target=valid?{ax:(b.x-a.x)/unit,ay:(b.y-a.y)/unit,az:clamp(world?.[13+i]?(world[11+i].z-world[13+i].z)/.38:(b.z-a.z)/unit,-.7,.72)}
     :{ax:sign*.14*cos(angle),ay:.74,az:-sign*.14*sin(angle)};
   if(old){
     const alpha=valid?clamp(.28+hypot(target.ax-old.ax,target.ay-old.ay)*1.8,.28,.92):.16;
     for(const k of ['ax','ay','az'])target[k]=mix(old[k],target[k],alpha);
   }
   if(valid&&good(c,.33))target.forearm=[b,c,good(points[19+i])?points[19+i]:c];
   return target;
 });
 return p;
}
export function readPose(lm,world,w,h,prev){
 const m=measure(lm,world,w,h);
 return m?solve(m,prev,w,h):null;
}
// Use spatial continuity only. A tap selects the closest detected torso.
// Never transfer a lost track to an unrelated, distant bystander.
export function tracker(){
 let previous=null,last=-Infinity,point=null;
 function reset(){previous=null;last=-Infinity;point=null}
 function select(x,y){reset();point={x,y}}
 function update(res,w,h,now){
   const age=now-last;
   const candidates=[];
   for(const [i,lm] of res.landmarks.entries()){
     const m=measure(lm,res.worldLandmarks?.[i],w,h);
     if(!m)continue;
     const p=solve(m,previous,w,h);
     if(!p)continue;
     let cost;
     if(point){
       const dy=point.y-clamp(point.y,m.y-.13*p.unit,m.y+1.35*p.unit);
       cost=hypot(point.x-m.x,dy)/p.unit;
       if(cost>.87)continue;
     }else if(previous){
       const dist=hypot(previous.x-m.x,previous.y-m.y)/previous.unit;
       const change=abs(Math.log(Math.max(.001,m.unit/previous.unit)));
       const sideways=abs(cos(p.yaw))<.64||m.worldCos<.56;
       if(dist>clamp(.34+age*.0013,.42,.93)||(!sideways&&change>.53))continue;
       cost=dist+(sideways?.06:.55)*change+.12*abs(wrap(p.yaw-previous.yaw));
     }else{
       cost=abs(m.x/w-.5)*1.45-.72*p.unit/w;
     }
     candidates.push({p,cost,m});
   }
   const best=candidates.sort((a,b)=>a.cost-b.cost)[0];
   if(best){
     previous=best.p;last=now;point=null;
     return {pose:previous,state:'tracking',measurement:best.m};
   }
   if(previous&&age<=450)return {pose:previous,state:'hold'};
   return {pose:null,state:point||previous?'select':'search'};
 }
 return {update,reset,select};
}
export function orient(p,mode){
 if(mode==='auto'||(mode==='back')===(cos(p.yaw)<0))return p;
 const offset=cos(p.yaw)<0?-PI:PI;
 return {...p,yaw:p.yaw+offset,hipYaw:p.hipYaw+offset,arms:[p.arms[1],p.arms[0]]};
}
export function samplePose(w,h,yaw=0){
 const unit=Math.min(h*.374,w*.47);
 return {x:w*.5,y:h*.203,yaw,tilt:0,unit,hipLength:1.44,shift:0,hipTilt:0,hipYaw:yaw,
   arms:[-1,1].map(side=>({ax:side*.28*cos(yaw),ay:.73,az:-side*.28*sin(yaw)}))};
}

