/* Local PDF generation: no patient data is uploaded by this function. */
async function makeOrthoPdf(r, patientName, patientNumber, dateLabel) {
  const W=1240,H=1754,M=85, pages=[];
  let canvas,ctx,y;
  const ink='#103455',blue='#126db5';
  function font(size,bold=false){ctx.font=(bold?'bold ':'')+size+'px Arial, sans-serif';ctx.fillStyle=ink;}
  function text(s,x,yy,size=30,bold=false){font(size,bold);ctx.fillText(String(s),x,yy);}
  function newPage(){
    canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;ctx=canvas.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,W,H);
    ctx.fillStyle=blue;ctx.fillRect(0,0,W,15);
    text('Sodiq Maxsum',M,82,45,true);
    text('ORTOPEDIYA ISH KARTASI',M,135,30,true);
    ctx.strokeStyle='#c5dce9';ctx.beginPath();ctx.moveTo(M,155);ctx.lineTo(W-M,155);ctx.stroke();
    text('Bemor ID: '+(patientNumber||'—')+'   |   Sana: '+dateLabel,M,196,26);
    text('Sahifa '+(pages.length+1),M,H-45,22);
    pages.push(canvas);y=250;
  }
  function room(h){if(y+h>H-95)newPage();}
  function lines(value,width,size){
    font(size);const result=[];
    for(const paragraph of String(value||'—').split('\n')){
      let line='';
      for(const word of paragraph.split(/\s+/)){
        let part=word;
        if(line&&ctx.measureText(line+' '+part).width>width){result.push(line);line='';}
        while(ctx.measureText(part).width>width){let n=1;while(n<part.length&&ctx.measureText(part.slice(0,n+1)).width<=width)n++;result.push(part.slice(0,n));part=part.slice(n);}
        line+=(line?' ':'')+part;
      }
      result.push(line);
    }
    return result;
  }
  function field(label,value){
    room(90);text(label,M,y,27,true);y+=39;
    for(const line of lines(value,W-2*M,30)){room(40);text(line,M,y,30);y+=39;}
    y+=18;
  }
  const picked=new Set(String(r.tooth||'').split(/\s+/));
  newPage();field('Bemor',patientName);
  room(790);text('Tish formulasi (FDI)',M,y,30,true);y+=20;
  const chartUrl=URL.createObjectURL(new Blob([OrthoChart.svg(picked,false,r.bridges||[])],{type:'image/svg+xml'}));
  try{
    const chartImage=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Tish formulasi PDFga qo‘shilmadi.'));img.src=chartUrl;});
    const chartH=690,chartW=chartH*OrthoChart.width/OrthoChart.height;ctx.drawImage(chartImage,(W-chartW)/2,y,chartW,chartH);y+=chartH+45;
  }finally{URL.revokeObjectURL(chartUrl);}
  field('Tanlangan tishlar',Bridge.label(r));
  field('Konstruksiyalar',Bridge.entries(r).map(([t,v])=>(t.includes('-')?'Most ':'Tish ')+t+': '+uz431(v)).join('\n')||r.work);
  field('Tish rangi',r.shade);
  field('Texnik / laboratoriya',r.lab==='Texnik 1'?'Texnik 1':r.lab);
  field('Qolip olingan sana',dateLabel);
  field('Qo‘shimcha texnik ma’lumot',r.technical);
  if(r.note)field('Davolash izohi',r.note);
  for(const [i,photo] of (r.photos||[]).entries()){
    const img=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('Rasmni PDFga qo‘shib bo‘lmadi'));im.src=photo.data;});
    newPage();field('Rasm '+(i+1)+' / '+r.photos.length,photo.name);
    const factor=Math.min((W-2*M)/img.naturalWidth,(H-y-105)/img.naturalHeight);
    const w=img.naturalWidth*factor,h=img.naturalHeight*factor;
    ctx.drawImage(img,(W-w)/2,y,w,h);
  }
  const enc=new TextEncoder(),chunks=[],offsets=[0];let bytes=0;
  function add(part){const data=typeof part==='string'?enc.encode(part):part;chunks.push(data);bytes+=data.length;}
  function obj(id,body){offsets[id]=bytes;add(id+' 0 obj\n');add(body);add('\nendobj\n');}
  add('%PDF-1.4\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
  for(const [i,c] of pages.entries()){
    const id=3+i*3;
    const jpg=Uint8Array.from(atob(c.toDataURL('image/jpeg',0.92).split(',')[1]),v=>v.charCodeAt(0));
    obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>');
    offsets[id+1]=bytes;add((id+1)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+W+' /Height '+H+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n');add(jpg);add('\nendstream\nendobj\n');
    const stream='q 595.28 0 0 841.89 0 0 cm /Im0 Do Q\n';
    obj(id+2,'<< /Length '+enc.encode(stream).length+' >>\nstream\n'+stream+'endstream');
  }
  const xref=bytes;
  add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
  add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(chunks,{type:'application/pdf'});
}
