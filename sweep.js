function installSweep(){
 const folio=document.querySelector('.folio');
 if(!folio)return;
 const original=folio.querySelector(':scope > img');
 const frame=document.createElement('div');
 frame.className='sweep-image';
 original.replaceWith(frame);
 frame.append(original);
 const layers=['color','mono'].map(tone=>{
   const layer=original.cloneNode();
   layer.className='layer '+tone;
   layer.alt='';
   frame.append(layer);
   return layer;
 });
 const line=document.createElement('span');
 line.className='sweep-line';
 folio.append(line);
 const title=folio.querySelector('h1');
 const inkLayers=['#B7060B','#161515'].map(color=>{
   const overlay=document.createElement('span');
   overlay.innerHTML=title.innerHTML;
   overlay.className=color==='#B7060B'?'ink-layer red-ink':'ink-layer';
   overlay.style.color=color;
   overlay.setAttribute('aria-hidden','true');
   return overlay;
 });
 title.append(...inkLayers);
 let previous=null, runs=[];
 function reset(){
   previous=null;runs=[];
   folio.classList.remove('active');
   for(const layer of [...layers,...inkLayers])layer.style.clipPath='inset(0 100% 0 0)';
 }
 function track(event){
   if(!event.isPrimary)return;
   const x=event.clientX;
   const bounds=folio.getBoundingClientRect();
   line.style.left=Math.max(0,Math.min(bounds.width,x-bounds.left))+'px';
   folio.classList.add('active');
   if(previous===null){previous=x;return;}
   if(Math.abs(x-previous)<1)return;
   const image=bounds;
   const percent=point=>Math.max(0,Math.min(100,100*(point-image.left)/image.width));
   const start=percent(Math.min(previous,x)),end=percent(Math.max(previous,x));
   const tone=x>previous?0:1;
   previous=x;
   if(start===end)return;
   const next=[];
   for(const part of runs){
     if(part.end<=start||part.start>=end){next.push(part);continue;}
     if(part.start<start)next.push({...part,end:start});
     if(part.end>end)next.push({...part,start:end});
   }
   next.push({start,end,tone});next.sort((a,b)=>a.start-b.start);
   runs=[];
   for(const part of next){
     const last=runs[runs.length-1];
     if(last&&last.tone===part.tone&&last.end===part.start)last.end=part.end;
     else runs.push(part);
   }
   [...layers,...inkLayers].forEach((layer,i)=>{
     const box=(i<2?frame:title).getBoundingClientRect();
     const local=p=>Math.max(0,Math.min(100,(bounds.left+p*bounds.width/100-box.left)*100/box.width));
     const strips=runs.filter(part=>part.tone===i%2).map(p=>({start:local(p.start),end:local(p.end)})).filter(p=>p.end>p.start);
     layer.style.clipPath=strips.length?'polygon(0 0,'+strips.map(({start,end})=>
       start+'% 0,'+start+'% 100%,'+end+'% 100%,'+end+'% 0').join(',')+',0 0)':'inset(0 100% 0 0)';
   });
 }
 folio.addEventListener('pointerenter',track);
 folio.addEventListener('pointermove',track);
 folio.addEventListener('pointerleave',reset);
 folio.addEventListener('pointercancel',reset);
 folio.addEventListener('pointerup',event=>{if(event.pointerType!=='mouse')reset()});
}


