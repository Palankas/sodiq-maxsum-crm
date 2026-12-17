/* Original occlusal FDI tooth drawings; shared by the interactive chart and PDF. */
const OrthoChart=(()=>{
 const W=460,H=750;
 const forms={
  incisor:{outer:'M-23 -20 Q-13 -27 0 -25 Q15 -28 23 -19 Q26 -9 19 10 Q10 27 0 29 Q-11 26 -19 11 Q-26 -8 -23 -20Z',grooves:'M-16 -15 Q0 -20 16 -15 M-11 -8 Q-8 1 -3 7 M11 -8 Q8 1 3 7 M0 11 L0 20'},
  lateral:{outer:'M-20 -20 Q-8 -27 5 -23 Q18 -24 23 -13 Q24 1 15 19 Q7 28 -3 25 Q-15 22 -20 7 Q-26 -8 -20 -20Z',grooves:'M-13 -14 Q0 -20 14 -13 M-10 -5 Q-9 5 -3 10 M10 -4 Q7 4 3 10'},
  canine:{outer:'M-21 -19 Q-5 -33 12 -24 Q26 -17 26 -2 Q24 13 6 28 Q0 32 -8 23 Q-27 6 -27 -6 Q-27 -14 -21 -19Z',grooves:'M-15 -15 Q0 -23 15 -15 M0 -15 Q-5 -3 0 10 Q3 17 0 22 M-17 0 Q-13 6 -8 10 M17 0 Q13 6 8 10'},
  premolar:{outer:'M-24 -12 Q-19 -28 -3 -28 Q12 -30 23 -18 Q30 -6 27 9 Q21 26 4 28 Q-12 29 -23 18 Q-31 6 -24 -12Z',grooves:'M-17 -13 Q-9 -20 0 -18 Q10 -20 17 -13 M-19 12 Q-9 20 0 18 Q10 20 18 12 M0 -18 Q4 -7 0 0 Q-4 7 0 18 M-15 0 Q-6 -3 0 0 Q6 4 16 0'},
  molar:{outer:'M-26 -23 Q-15 -32 -4 -28 Q3 -32 15 -28 Q28 -28 31 -14 Q35 -3 29 7 Q34 21 21 28 Q9 33 0 28 Q-13 33 -24 25 Q-34 18 -30 6 Q-35 -6 -29 -17Z',grooves:'M-23 -12 Q-16 -20 -8 -19 M5 -20 Q13 -24 22 -14 M-22 16 Q-15 23 -7 19 M9 20 Q19 22 24 12 M-6 -19 L-4 -8 L0 0 L-8 8 L-8 19 M8 -19 L6 -8 L0 0 L10 8 L11 19 M-23 0 Q-12 -5 0 0 Q12 3 24 -2'}
 };
 const left=[
  [18,55,337,0,'molar',.91],[17,53,271,2,'molar',1],[16,61,207,10,'molar',1],
  [15,79,153,20,'premolar',.89],[14,96,110,29,'premolar',.87],
  [13,128,72,40,'canine',.90],[12,168,45,20,'lateral',.80],[11,215,36,7,'incisor',.80]
 ];
 const teeth=[];
 for(const [n,x,y,rot,type,scale] of left){
   teeth.push({n:String(n),x,y,rot:rot,type,scale});
   teeth.push({n:String(n+10),x:W-x,y,rot:-rot,type,scale});
   teeth.push({n:String(n+30),x,y:H-y,rot:180-rot,type,scale});
   teeth.push({n:String(n+20),x:W-x,y:H-y,rot:180+rot,type,scale});
 }
 // Central incisors need extra space so the numbers remain separately clickable.
 for(const t of teeth)if(t.n.endsWith('1'))t.x=t.x<W/2?207:253;
 function group(t,selected,interactive){
   const on=selected.has(t.n),shape=forms[t.type];
   return '<g transform="translate('+t.x+' '+t.y+')" class="ortho-tooth-target'+(on?' selected':'')+'"'+(interactive?' data-fdi="'+t.n+'" role="button" tabindex="0" aria-label="Tish '+t.n+'" aria-pressed="'+on+'"':'')+'><g transform="rotate('+t.rot+') scale('+t.scale+')"><path class="ortho-tooth-outline" d="'+shape.outer+'" fill="'+(on?'#d62b38':'#dae0e1')+'" stroke="'+(on?'#9b1420':'#7e878b')+'" stroke-width="2.2" stroke-linejoin="round"/><path d="'+shape.grooves+'" fill="none" stroke="'+(on?'#ffadb2':'#8b9294')+'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g><text x="0" y="1" dominant-baseline="middle" text-anchor="middle" font-family="Arial,sans-serif" font-size="19" font-weight="700" fill="'+(on?'#fff':'#25383e')+'" stroke="'+(on?'#a31b27':'#edf1f1')+'" stroke-width="2.2" paint-order="stroke">'+t.n+'</text></g>';
 }
 function svg(selected,interactive=false){
   return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'"'+(interactive?' aria-label="FDI tish formulasi"':'')+'><rect width="'+W+'" height="'+H+'" rx="14" fill="#f9fcfd"/>'+teeth.map(t=>group(t,selected,interactive)).join('')+'</svg>';
 }
 function render(host,selected,onToggle){
   host.innerHTML=svg(selected,true);
   for(const item of host.querySelectorAll('[data-fdi]')){
     const activate=()=>{const n=item.dataset.fdi;onToggle(n);host.querySelector('[data-fdi="'+n+'"]')?.focus({preventScroll:true});};
     item.addEventListener('click',activate);
     item.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();activate();}});
   }
 }
 return {svg,render,width:W,height:H,teeth};
})();
