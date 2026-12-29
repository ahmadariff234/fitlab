// Run the heavier clothing segmentation separately. Keep just one frame in flight.
const asset=name=>new URL('./vendor/'+name,self.location.href).href;
async function create(){
 const {ImageSegmenter,FilesetResolver}=await import('./vendor/vision_bundle.mjs');
 const files=await FilesetResolver.forVisionTasks(asset('').slice(0,-1));
 return ImageSegmenter.createFromOptions(files,{
   baseOptions:{modelAssetPath:asset('outfit.tflite'),delegate:'CPU'},
   outputCategoryMask:true,outputConfidenceMasks:false,runningMode:'VIDEO',
   canvas:new OffscreenCanvas(1,1)
 });
}
create().then(segmenter=>{
 self.onmessage=({data:{frame,time,origin,token}})=>{
   try{
     segmenter.segmentForVideo(frame,time,res=>{
       const m=res.categoryMask,data=m.getAsUint8Array().slice();
       self.postMessage({width:m.width,height:m.height,data,time,origin,token},[data.buffer]);
     });
   }catch(err){self.postMessage({error:String(err)})}
   finally{frame.close()}
 };
 self.postMessage({ready:true});
}).catch(err=>self.postMessage({error:String(err)}));
