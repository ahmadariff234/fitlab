import {readSizes,recommend} from './size.mjs';
import {fitting} from './camera.mjs';
const $=s=>document.querySelector(s);
const icons={
 shirt:"M8 3a4 4 0 0 0 8 0l6 3-2.6 5-2.4-1v11H7V10l-2.4 1L2 6z",
 camera:"M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
 expand:"M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5",
 shrink:"M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5",
 prev:"m14.5 6-6 6 6 6",next:"m9.5 6 6 6-6 6",check:"m5 12 4.5 4.5L19 7",
 close:"m6 6 12 12M6 18 18 6",
 help:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 2.85c-1 .4-1 1-1 2M12 17h.01",
 ruler:"m2 16 14-14 6 6L8 22zM6 12l2 2m1-5 3 3m0-6 2 2",
 spark:"M10 4c1.5 7 2.5 8 9 9-6.5 1-7.5 2-9 9-1-7-2-8-8-9 6-1 7-2 8-9Zm9-2v6m-3-3h6",
 lock:"M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2"
};
function icon(id){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const names=[['T-shirt Navy','Biru navy','Leher bulat','#203c61'],['Kemeja Hitam','Hitam','Kolar berbutang','#29292c'],['T-shirt Khaki','Khaki','Leher bulat','#b39b75']];
const get=async p=>{const r=await fetch('dataset/'+p); if(!r.ok)throw Error(p);return r};
let current=0,selected='M',profile=null,items,rows,choice;
const form=$('form'),hero=$('#hero'),studio=$('#studio');
const err=t=>{$('#error').textContent=t;$('#error').hidden=!t};
const setPressed=(el,b)=>el.setAttribute('aria-pressed',b);
function buttons(id,list,fn){
 const group=$(id);
 group.replaceChildren(...list.map((item,i)=>{
   const b=document.createElement('button');
   b.onclick=()=>fn(i); b.innerHTML=item.content;
   b.setAttribute('aria-label',item.name);b.title=item.name;
   return b;
 }));
}
function groups(id,ind){[...$(id).children].forEach((b,i)=>setPressed(b,i===ind))}
import {scanner,styles} from './scan.mjs';
const meter=scanner(),labels=['Kemas','Normal','Baggy'];
let heightCm=0,shoulder=null,styleIndex=1;
function resetScan(){
 meter.reset();heightCm=0;shoulder=null;styleIndex=1;
 $('#setupScan').hidden=false;$('#rescan').hidden=true;
 $('#styleCards').replaceChildren();$('#scanNote').textContent='';
 $('#scanPanel').hidden=!cam.active;
}
$('#rescan').onclick=()=>{resetScan();if(!cam.active)cam.start()};
$('#beginScan').onclick=()=>{
 if(!$('#stature').reportValidity())return;
 meter.reset();heightCm=$('#stature').valueAsNumber;
 profile=null;pickSize(selected);
 $('#setupScan').hidden=true;$('#rescan').hidden=false;
 $('#scanNote').textContent='Ikut arahan pada kamera. Berdiri diam kira-kira 2 saat.';
 studio.scrollIntoView({block:'center'});
};
function cards(){
 if(!shoulder)return;
 const list=styles(rows,shoulder);
 $('#scanNote').textContent='Bacaan dikunci · Tinggi '+heightCm+' cm · Bahu kira-kira '+Math.round(shoulder)+' cm'+(list.some(x=>!x)?' · — di luar carta':'');
 buttons('#styleCards',labels.map((name,i)=>({name:name+' '+(list[i]?.size??'di luar carta'),content:name+'<b>'+(list[i]?.size??'—')+'</b>'})),i=>{
   styleIndex=i;pickSize(list[i].size);
 });
 [...$('#styleCards').children].forEach((b,i)=>{b.disabled=!list[i];setPressed(b,list[i]?.size===selected)});
}
function scan(m,h,t){
 if(!heightCm||shoulder)return;
 const result=meter.read(m,h,heightCm,t);
 if(!result.shoulder)return result.hint;
 shoulder=result.shoulder;
 const list=styles(rows,shoulder);
 styleIndex=list[1]?1:list.findIndex(Boolean);
 pickSize(list[styleIndex]?.size??selected);
 return 'Saiz dikunci · '+(list[styleIndex]?.size??'Di luar carta');
}
const suggestion=()=>profile?recommend(rows,profile.chest,profile.ease):null;
function pickSize(s){
 selected=s;choice=rows.find(r=>r.size===s);
 groups('#sizes',rows.indexOf(choice));
 $('#measure').textContent='Dada baju '+choice.chest_circumference_cm+' cm  ·  Panjang '+choice.body_length_cm+' cm  ·  Contoh';
 cards();cam.refresh();
 const sug=suggestion();
 $('#result').textContent=profile?(sug?'Cadangan contoh: '+sug.size+' · Ubah ukuran':'Di luar carta · Ubah ukuran'):'Semak dengan ukuran dada';
}
function pick(i){
 current=(i+items.length)%items.length;
 const item=items[current], [title,color,neck,hex]=names[current];
 $('#title').textContent=title;$('#color').textContent=color;$('#neck').textContent=neck;$('#swatch').style.background=hex;
 $('#count').textContent=(current+1)+' / '+items.length;
 hero.src=item.image.src;hero.alt=title;
 $('#chartTitle').textContent=$('#finderTitle').textContent=title+' · Data contoh';
 groups('#choices',current);groups('#dots',current);
 rows=item.sizes;
 buttons('#sizes',rows.map(s=>({name:'Saiz '+s.size,content:s.size})),j=>pickSize(rows[j].size));
 pickSize((shoulder?styles(rows,shoulder)[styleIndex]?.size:suggestion()?.size)??selected);
}
function enlarge(){
 const big=studio.classList.toggle('big');
 $('#expand').innerHTML=icon(big?'shrink':'expand');
 $('#expand').setAttribute('aria-label',big?'Kembali':'Besarkan paparan');
}
$('#expand').onclick=enlarge;
document.onkeydown=e=>{
 if($('dialog[open]'))return;
 if(e.key==='Escape'&&studio.classList.contains('big'))enlarge();
 if(e.target?.matches?.('input[type=range]'))return;
 if(items&&e.key==='ArrowLeft')pick(current-1);
 if(items&&e.key==='ArrowRight')pick(current+1);
};
let startX;
studio.ontouchstart=e=>{startX=e.target.closest('#demo,#rotate,#settings,button')?null:e.touches[0].clientX};
studio.ontouchend=e=>{if(startX==null)return;const dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>60)pick(current-Math.sign(dx))};
document.querySelectorAll('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d && !d.matches(':hover'))d.close()};
});
$('#help').onclick=()=>$('#guide').showModal();
$('#chartBtn').onclick=()=>{
 $('tbody').replaceChildren(...rows.map(r=>{
   const tr=document.createElement('tr');
   tr.className=selected===r.size?'selected':'';
   tr.innerHTML='<td><button>'+r.size+'</button></td>'+[r.chest_circumference_cm,r.shoulder_width_cm,r.body_length_cm,r.sleeve_length_cm].map(n=>'<td>'+n+'</td>').join('');
   tr.onclick=()=>{pickSize(r.size);$('#chart').close()};
   return tr;
 }));
 $('#chart').showModal();
};
function resetForm(){
 $('#answer').textContent='';form.querySelector('.primary').textContent='Semak saiz';form.dataset.accept='';
}
$('#suggest').onclick=()=>{
 resetForm();$('#clear').hidden=!profile;$('#chest').value=profile?.chest??'';form.elements.fit.value=profile?.ease??12;
 $('#finder').showModal();$('#chest').focus();
};
form.oninput=resetForm;
form.onsubmit=e=>{
 e.preventDefault();
 const info={chest:$('#chest').valueAsNumber,ease:Number(form.elements.fit.value)};
 const s=recommend(rows,info.chest,info.ease);
 if(form.dataset.accept&&s){
    resetScan();profile=info;pickSize(s.size);$('#finder').close();return;
 }
 $('#answer').textContent=s?'Cadangan '+s.size+' · Lilitan baju '+s.chest_circumference_cm+' cm, lebih '+Number((s.chest_circumference_cm-info.chest).toFixed(1))+' cm daripada ukuran badan.':'Tiada saiz yang sepadan dalam carta contoh ini. Cuba pilihan potongan lain atau semak ukuran.';
 if(s){form.dataset.accept='yes';form.querySelector('.primary').textContent='Pilih saiz '+s.size}
};
$('#clear').onclick=()=>{profile=null;form.reset();resetForm();pickSize('M');$('#finder').close()};
function showCamera(mode){
 const active=mode==='camera'; if(!active&&!shoulder)resetScan(); $('#scanPanel').hidden=!active&&!shoulder;
 setPressed($('#product'),mode==='product');setPressed($('#camMode'),active);setPressed($('#model'),mode==='model');
 $('.display').hidden=mode!=='product';$('#dots').hidden=mode!=='product';
 for(const id of ['#live','#tracker','#adjust'])$(id).hidden=!active;
 $('#demo').hidden=$('#rotate').hidden=mode!=='model';
 $('#tryLabel').textContent=active?'Matikan kamera':'Buka kamera & imbas saiz';
 $('#try i').innerHTML=icon(active?'close':'camera');
}
const cam=fitting($,()=>({item:items[current],choice}),showCamera,err,scan);
async function main(){
 const sizes=readSizes(await (await get('sizes.csv')).text());
 const catalog=await (await get('catalog.json')).json();
 items=await Promise.all(catalog.items.map(async row=>{
   const image=new Image();image.src='dataset/'+row.ai_preview;
   const meta=await (await get(row.metadata)).json();
   await image.decode();
   return {image,meta:meta.ai_preview,sizes:sizes.filter(s=>s.id===row.id)};
 }));
 buttons('#choices',items.map((t,i)=>({name:names[i][0],content:'<img alt="" src="'+t.image.src+'"><i>'+icon('check')+'</i>'})),pick);
 buttons('#dots',items.map((t,i)=>({name:'Papar '+names[i][0],content:''})),pick);
 pick(0);
 $('#prev').onclick=()=>pick(current-1);$('#next').onclick=()=>pick(current+1);
 $('#product').onclick=cam.stop;$('#model').onclick=cam.showModel;$('#camMode').onclick=cam.start;
 $('#try').onclick=()=>cam.active?cam.stop():cam.start();
 cam.prepare();
}
main().catch(()=>err('Gagal memuatkan dataset. Jalankan main.py dan muat semula halaman ini.'));

