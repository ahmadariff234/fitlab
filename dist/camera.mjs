import {clamp,tracker,orient,samplePose} from './body.mjs';
import {makeRenderer} from './render.mjs';
export function fitting($,garment,display,error,scan){
 const video=$('video'),canvas=$('#live'),ctx=canvas.getContext('2d',{willReadFrequently:true});
 const small=document.createElement('canvas'),sc=small.getContext('2d');
 const demo=$('#demo'),dc=demo.getContext('2d',{willReadFrequently:true});
 const render=makeRenderer(),preview=makeRenderer(),badge=$('#tracker');
 const status=document.createElement('p');$('#guide').append(status);
 const adjust={width:1,length:1,height:0};
 const track=tracker();
 let facing='auto',generation=0;
 const faceNames={auto:'Auto',front:'Depan',back:'Belakang'};
 $('#facing').onclick=()=>{
   facing=({auto:'front',front:'back',back:'auto'})[facing];
   $('#facing').textContent='Arah · '+faceNames[facing];
 };
 canvas.onclick=e=>{
   const box=canvas.getBoundingClientRect();
   const k=Math.min(box.width/canvas.width,box.height/canvas.height);
   const x=(e.clientX-box.left-box.width/2)/k+canvas.width/2;
   const y=(e.clientY-box.top-box.height/2)/k+canvas.height/2;
   if(x<0||x>=canvas.width||y<0||y>=canvas.height)return;
   track.select(x,y);mask=null;pose=null;generation++;report('Memilih pemakai…');
 };
 let model,worker,ready=false,busy=false,loading,stream,mode='product',ticket=0,frameId=0,pose=null,lastRun=-1,prevTime=-1,mask,maskTime=-1;
 const report=t=>{if(badge.textContent!==t)badge.textContent=t};
 const path=file=>new URL('./vendor/'+file,import.meta.url).href;
 function prepare(){
   if(loading)return loading;
   status.textContent='Memuatkan model pergerakan badan dan pakaian…';
   loading=(async()=>{
     const {PoseLandmarker,FilesetResolver}=await import('./vendor/vision_bundle.mjs');
     const files=await FilesetResolver.forVisionTasks(path('').slice(0,-1));
     model=await PoseLandmarker.createFromOptions(files,{
       baseOptions:{modelAssetPath:path('pose.task'),delegate:'CPU'},numPoses:2,runningMode:'VIDEO',
       minPoseDetectionConfidence:.45,minTrackingConfidence:.45
     });
     status.textContent='Pengesanan badan sedia. Memuatkan model pakaian…';
     const fail=()=>{
       worker?.terminate();worker=null;ready=false;busy=false;mask=null;
       status.textContent='Pengesanan badan sedia. Pengasingan pakaian tidak tersedia.';
     };
     try{
       worker?.terminate();ready=false;busy=false;
       worker=new Worker(new URL('./mask-worker.js',import.meta.url));
       worker.onerror=fail;
       worker.onmessage=({data})=>{
         busy=false;
         if(data.error){console.warn(data.error);fail();return}
         if(data.ready){ready=true;status.textContent='Model badan dan pengasingan pakaian sedia.'}
         else if(data.token===ticket&&pose&&data.origin.generation===generation)mask=data;
       };
     }catch{fail()}
   })().catch(e=>{console.warn(e);loading=null;status.textContent='Model badan gagal dimuatkan. Muat semula halaman.'});
   return loading;
 }
 const angle=$('#yaw'),spin=$('#spin');
 let spinId=0,drag,spinStart=0,spinOffset=0;
 function refresh(){
   if(mode!=='model')return;
   const deg=Number(angle.value);
   const p=samplePose(demo.width,demo.height,(deg%360)*Math.PI/180);
   preview(dc,p,garment(),{width:1,length:1,height:0},null,true);
   $('#degrees').textContent=deg+'°';
   $('#straight').setAttribute('aria-pressed',String(deg%360===0));
   $('#reverse').setAttribute('aria-pressed',String(deg===180));
 }
 function pause(){
   cancelAnimationFrame(spinId);spinId=0;spin.textContent='▶';
   spin.title='Putar automatik';spin.setAttribute('aria-label',spin.title);spin.setAttribute('aria-pressed','false');
 }
 function rotate(degrees){
   const deg=(Math.round(degrees)%360+360)%360;
   if(+angle.value===deg)return;
   angle.value=String(deg);refresh();
 }
 function animate(t){
   if(mode!=='model')return;
   rotate(spinOffset+(t-spinStart)*.036);
   spinId=requestAnimationFrame(animate);
 }
 spin.onclick=()=>{
   if(spinId){pause();return}
   spinOffset=Number(angle.value);spinStart=performance.now();
   spin.textContent='Ⅱ';spin.title='Hentikan putaran';spin.setAttribute('aria-label',spin.title);
   spin.setAttribute('aria-pressed','true');spinId=requestAnimationFrame(animate);
 };
 angle.onpointerdown=pause;
 angle.oninput=()=>{pause();refresh()};
 $('#straight').onclick=()=>{pause();rotate(0)};
 $('#reverse').onclick=()=>{pause();rotate(180)};
 demo.onpointerdown=e=>{
   pause();drag=[e.clientX,+angle.value];demo.setPointerCapture(e.pointerId);
 };
 demo.onpointermove=e=>{
   if(drag)rotate(drag[1]+360*(e.clientX-drag[0])/Math.max(160,demo.clientWidth*.94));
 };
 demo.onlostpointercapture=()=>drag=null;
 function view(next){
   if(next!=='model'){pause();drag=null}
   mode=next;display(next);
   if(next==='model')refresh();
 }
 function update(){
   adjust.width=+$('#width').value/100;adjust.length=+$('#length').value/100;adjust.height=+$('#height').value/100;
   for(const k of ['width','length','height'])$('#'+k+'Out').textContent=$('#'+k).value+'%';
 }
 for(const k of ['width','length','height'])$('#'+k).oninput=update;
 $('#resetFit').onclick=()=>{$('#width').value='100';$('#length').value='100';$('#height').value='0';update()};
 $('#tune').onclick=()=>{$('#settings').hidden=!$('#settings').hidden;$('#tune').setAttribute('aria-expanded',String(!$('#settings').hidden))};
 $('#done').onclick=()=>$('#tune').click();update();
 function stop(){
   ticket++;cancelAnimationFrame(frameId);track.reset();generation++;
   stream?.getTracks().forEach(t=>t.stop());stream=null;
   video.srcObject=null;canvas.width=1;pose=null;prevTime=-1;mask=null;maskTime=-1;
   $('#settings').hidden=true;$('#tune').setAttribute('aria-expanded','false');
   view('product');
 }
 function draw(now){
   if(mode!=='camera')return;
   frameId=requestAnimationFrame(draw);
   if(video.readyState<2||!video.videoWidth||prevTime===video.currentTime||now-lastRun<32)return;
   prevTime=video.currentTime;lastRun=now;
   const ratio=Math.min(1,864/video.videoWidth,864/video.videoHeight);
   const w=Math.round(video.videoWidth*ratio),h=Math.round(video.videoHeight*ratio);
   if(canvas.width!==w||canvas.height!==h){
     canvas.width=w;canvas.height=h;pose=null;mask=null;track.reset();generation++;
     small.width=Math.round(w*320/Math.max(w,h));small.height=Math.round(h*320/Math.max(w,h));
   }
   ctx.save();ctx.translate(w,0);ctx.scale(-1,1);ctx.drawImage(video,0,0,w,h);ctx.restore();
   if(!model){report(loading?'Memuatkan model…':'Model tidak tersedia · Muat semula halaman');return}
   let state,hint;
   try{
     const res=model.detectForVideo(video,now);
     const result=track.update(res,w,h,now);
     pose=result.pose;state=result.state;hint=scan(result.measurement,h,now);
   }catch(e){
     console.warn(e);model=null;loading=null;
     report('Pengesanan terhenti · Muat semula halaman');return;
   }
   if(!pose){
     report(state==='select'?'Tekan dada pada skrin untuk pilih pemakai':'Pastikan bahu dan pinggang kelihatan');
     mask=null;return;
   }
   if(ready&&!busy&&now-maskTime>80){
     sc.drawImage(canvas,0,0,small.width,small.height);
     const origin={x:pose.x,y:pose.y,unit:pose.unit,yaw:pose.yaw,generation},token=ticket;
     busy=true;maskTime=now;
     createImageBitmap(small).then(frame=>{
       if(!worker||token!==ticket){frame.close();busy=false;return}
       worker.postMessage({frame,time:now,origin,token},[frame]);
     }).catch(()=>{busy=false;ready=false});
   }
   const activeMask=mask&&now-mask.time<650&&Math.cos(pose.yaw-mask.origin.yaw)>.85?mask:null;
   const shown=orient(pose,facing);
   render(ctx,shown,garment(),adjust,activeMask);
   const side=Math.cos(shown.yaw);
   const direction=Math.abs(side)<.34?'Sisi':side<0?'Belakang':'Depan';
   report(hint||direction+' · Saiz '+garment().choice.size+(state==='hold'?' · Mencari…':' · Tekan dada untuk pilih'));
 }
 async function start(){
   if(mode==='camera')return;
   const token=++ticket;
   error('');view('camera');report('Benarkan akses kamera dalam pelayar');
   $('#studio').scrollIntoView({block:'nearest'});prepare();
   try{
     if(!navigator.mediaDevices?.getUserMedia)throw new Error('browser');
     const input=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:960},height:{ideal:720}}});
     if(token!==ticket){input.getTracks().forEach(t=>t.stop());return}
     stream=input;video.srcObject=input;
     input.getVideoTracks()[0].onended=()=>{if(token===ticket){stop();error('Kamera terputus. Sila cuba semula.')}};
     await video.play();
     if(token===ticket)frameId=requestAnimationFrame(draw);
   }catch(e){
     if(token!==ticket)return;
     stop();
     if($('#studio').classList.contains('big'))$('#expand').click();
     const msg={NotAllowedError:'Akses kamera tidak dibenarkan. Benarkan kamera untuk laman ini dan cuba lagi.',NotFoundError:'Kamera tidak dijumpai. Sambungkan kamera dan cuba lagi.',NotReadableError:'Kamera tidak dapat dibuka. Tutup aplikasi lain yang menggunakannya.'};
     error(msg[e.name]||'Kamera tidak tersedia. Buka alamat tempatan ini dalam Chrome atau Edge.');
     $('#error').scrollIntoView({block:'nearest'});
   }
 }
 window.addEventListener('pagehide',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='camera')stop()});
 return {start,stop,prepare,refresh,showModel(){stop();error('');view('model')},get active(){return mode==='camera'}};
}

