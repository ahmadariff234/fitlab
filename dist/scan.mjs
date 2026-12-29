export function scanner(){
 let samples=[];
 function reset(){samples=[]}
 function read(m,h,height,t){
   const wait=hint=>{reset();return {hint}};
   if(!m)return wait('Berdiri di tengah kamera');
   if(!m.hip||m.dx<=0||m.worldCos<.94||Math.abs(m.tilt)>.14)return wait('Hadap kamera dan ratakan bahu');
   const p=m.points;
   if([2,5,11,12,23,24,25,26,29,30].some(i=>!p[i]||p[i].visibility<.65||p[i].y<.02*h||p[i].y>.98*h))
     return wait('Undur hingga kepala dan kaki kelihatan');
   const eyes=(p[2].y+p[5].y)/2, heels=(p[29].y+p[30].y)/2;
   const span=heels-eyes;
   if(span<.53*h)return wait('Dekat sedikit ke kamera');
   if(span>.91*h||eyes<.055*h)return wait('Undur sedikit dari kamera');
   if(Math.abs(p[29].y-p[30].y)>.045*span||Math.abs(m.hip.x-m.x)>.08*span||
      [25,26].some(i=>p[i].y<m.hip.y+.12*span))return wait('Berdiri tegak, kaki selari');
   // Approximate eye-to-heel distance relative to standing height.
   const width=m.span*height*.93/span;
   if(!Number.isFinite(width)||width<20||width>75)return wait('Semak tinggi dan kedudukan kamera');
   if(samples.length&&(t-samples.at(-1).t>550||Math.abs(span/samples[0].span-1)>.055))reset();
   samples.push({width,t,span});
   const sorted=samples.map(s=>s.width).sort((a,b)=>a-b),n=sorted.length;
   const progress=Math.min(n/12,(t-samples[0].t)/1600);
   if(progress<1)return {hint:'Berdiri diam · '+Math.floor(progress*100)+'%'};
   if(sorted[Math.floor(n*.9)]-sorted[Math.floor(n*.1)]>2.2)return wait('Bacaan berubah · Cuba berdiri diam');
   const shoulder=sorted[Math.floor(n/2)];
   reset();return {shoulder};
 }
 return {reset,read};
}
// Illustrative shoulder allowances, not a measurement of chest circumference.
export function styles(rows,width){
 width=Math.round(width*10)/10; const field='shoulder_width_cm';
 let index=0;
 rows.forEach((r,i)=>{if(Math.abs(r[field]-width-5)<Math.abs(rows[index][field]-width-5))index=i});
 const step=rows[1][field]-rows[0][field];
 if(width+5<rows[0][field]-step/2)index=Math.round((width+5-rows[0][field])/step);
 if(width+5>rows.at(-1)[field]+step/2)index=rows.length-1+Math.round((width+5-rows.at(-1)[field])/step);
 return [rows[index-1],rows[index],rows[index+1]];
}


