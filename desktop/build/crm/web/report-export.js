/* Reports are created entirely in the browser. No data leaves the clinic site. */
const ReportExport=(()=>{
 const encoder=new TextEncoder(), xml=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
 const declaration='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
 function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
 function zip(files,type){
   const chunks=[],central=[];let offset=0,size=0;
   for(const [name,content] of Object.entries(files)){
     const n=encoder.encode(name),data=encoder.encode(content),crc=crc32(data),local=new Uint8Array(30+n.length),l=new DataView(local.buffer);
     l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x0800,true);l.setUint32(14,crc,true);l.setUint32(18,data.length,true);l.setUint32(22,data.length,true);l.setUint16(26,n.length,true);local.set(n,30);
     const entry=new Uint8Array(46+n.length),v=new DataView(entry.buffer);v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(8,0x0800,true);v.setUint32(16,crc,true);v.setUint32(20,data.length,true);v.setUint32(24,data.length,true);v.setUint16(28,n.length,true);v.setUint32(42,offset,true);entry.set(n,46);
     chunks.push(local,data);central.push(entry);offset+=local.length+data.length;size+=entry.length;
   }
   const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,central.length,true);e.setUint16(10,central.length,true);e.setUint32(12,size,true);e.setUint32(16,offset,true);
   return new Blob([...chunks,...central,end],{type});
 }
 const types='http://schemas.openxmlformats.org/package/2006/content-types',rels='http://schemas.openxmlformats.org/package/2006/relationships',office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const relationship=(target,type)=>declaration+'<Relationships xmlns="'+rels+'"><Relationship Id="rId1" Type="'+office+'/'+type+'" Target="'+target+'"/></Relationships>';
 const contents=(overrides)=>declaration+'<Types xmlns="'+types+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+overrides.map(([name,type])=>'<Override PartName="/'+name+'" ContentType="'+type+'"/>').join('')+'</Types>';
 function docx(report){
   const p=(text,bold=false,size=22)=>'<w:p><w:r><w:rPr>'+(bold?'<w:b/>':'')+'<w:sz w:val="'+size+'"/></w:rPr><w:t xml:space="preserve">'+xml(text)+'</w:t></w:r></w:p>';
   const table=rows=>'<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(x=>'<w:'+x+' w:val="single" w:sz="4" w:color="B7CCD8"/>').join('')+'</w:tblBorders></w:tblPr><w:tblGrid>'+rows[0].map(()=>'<w:gridCol w:w="'+Math.floor(10100/rows[0].length)+'"/>').join('')+'</w:tblGrid>'+rows.map((row,i)=>'<w:tr>'+(i===0?'<w:trPr><w:tblHeader/></w:trPr>':'')+row.map(x=>'<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/>'+(i===0?'<w:shd w:fill="D9EAF7"/>':'')+'</w:tcPr>'+p(typeof x==='number'?x.toLocaleString('uz-UZ'):x,i===0)+'</w:tc>').join('')+'</w:tr>').join('')+'</w:tbl>';
   let body=p('Sodiq Maxsum · Hisobot',true,36)+p(report.period,true,26);
   for(const section of report.sections)body+=p(section.title,true,28)+table(section.rows)+p('');
   body+='<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="950" w:right="850" w:bottom="950" w:left="850"/></w:sectPr>';
   return zip({'[Content_Types].xml':contents([['word/document.xml','application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml']]),'_rels/.rels':relationship('word/document.xml','officeDocument'),'word/document.xml':declaration+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'</w:body></w:document>'},'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
 }
 function xlsx(report){
   const rows=[['Sodiq Maxsum · Hisobot'],[report.period],[]];for(const section of report.sections)rows.push([section.title],...section.rows,[]);
   const sheetData=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{const cell=String.fromCharCode(65+j)+(i+1);return typeof v==='number'&&Number.isFinite(v)?'<c r="'+cell+'"><v>'+v+'</v></c>':'<c r="'+cell+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>';}).join('')+'</row>').join('');
   const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
   return zip({'[Content_Types].xml':contents([['xl/workbook.xml','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml'],['xl/worksheets/sheet1.xml','application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml']]),'_rels/.rels':relationship('xl/workbook.xml','officeDocument'),'xl/workbook.xml':declaration+'<workbook xmlns="'+ns+'" xmlns:r="'+office+'"><sheets><sheet name="Hisobot" sheetId="1" r:id="rId1"/></sheets></workbook>','xl/_rels/workbook.xml.rels':relationship('worksheets/sheet1.xml','worksheet'),'xl/worksheets/sheet1.xml':declaration+'<worksheet xmlns="'+ns+'"><cols><col min="1" max="1" width="34" customWidth="1"/><col min="2" max="4" width="28" customWidth="1"/></cols><sheetData>'+sheetData+'</sheetData></worksheet>'},'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
 }
 function pdf(report){
   const W=1240,H=1754,M=70,pages=[];let c,ctx,y;
   function flush(){if(c){pages.push(Uint8Array.from(atob(c.toDataURL('image/jpeg',0.9).split(',')[1]),x=>x.charCodeAt(0)));c.width=c.height=1;}}
   function page(){flush();c=document.createElement('canvas');c.width=W;c.height=H;ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.fillStyle='#126db5';ctx.fillRect(0,0,W,12);text('Sodiq Maxsum · Hisobot',M,75,42,true);text(report.period,M,125,27);text('Sahifa '+(pages.length+1),M,H-42,22);y=170;}
   function text(v,x,yy,size=26,bold=false){ctx.fillStyle='#103455';ctx.font=(bold?'bold ':'')+size+'px Arial,sans-serif';ctx.fillText(String(v),x,yy);}
   function wrap(v,width,bold){ctx.font=(bold?'bold ':'')+'26px Arial,sans-serif';let lines=[],line='';for(const word of String(v).split(/\s+/)){let part=word;if(line&&ctx.measureText(line+' '+part).width>width){lines.push(line);line='';}while(ctx.measureText(part).width>width){let n=1;while(n<part.length&&ctx.measureText(part.slice(0,n+1)).width<=width)n++;lines.push(part.slice(0,n));part=part.slice(n);}line+=(line?' ':'')+part;}lines.push(line);return lines;}
   function drawRow(row,widths,head=false){
     const lines=row.map((v,i)=>wrap(typeof v==='number'?v.toLocaleString('uz-UZ'):v,widths[i]-24,head));
     // Split unusually long notes over pages, never clip them.
     let used=0,max=Math.max(...lines.map(a=>a.length));
     while(used<max){
       if(y+58>H-85)page();
       const count=Math.min(max-used,Math.max(1,Math.floor((H-95-y-18)/34))),h=count*34+18;
       ctx.fillStyle=head?'#d9eaf7':'#f8fbfd';ctx.fillRect(M,y,W-2*M,h);
       let x=M;for(let i=0;i<widths.length;i++){for(const [j,line] of lines[i].slice(used,used+count).entries())text(line,x+12,y+33+j*34,26,head);ctx.strokeStyle='#bdd0df';ctx.strokeRect(x,y,widths[i],h);x+=widths[i];}
       y+=h;used+=count;
     }
   }
   page();
   for(const section of report.sections){
     if(y+150>H-95)page();text(section.title,M,y+36,32,true);y+=55;
     const widths=section.widths.map(x=>x*(W-2*M));
     for(const [i,row] of section.rows.entries())drawRow(row,widths,i===0);
     y+=28;
   }
   flush();const chunks=[],offsets=[0];let bytes=0;
   function add(value){const b=typeof value==='string'?encoder.encode(value):value;chunks.push(b);bytes+=b.length;}
   function obj(id,body){offsets[id]=bytes;add(id+' 0 obj\n'+body+'\nendobj\n');}
   add('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
   pages.forEach((jpg,i)=>{const id=3+i*3;
     obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>');
     offsets[id+1]=bytes;add((id+1)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+W+' /Height '+H+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n');add(jpg);add('\nendstream\nendobj\n');const stream='q 595.28 0 0 841.89 0 0 cm /Im0 Do Q\n';obj(id+2,'<< /Length '+encoder.encode(stream).length+' >>\nstream\n'+stream+'endstream');});
   const xref=bytes;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
   return new Blob(chunks,{type:'application/pdf'});
 }
 return {docx,xlsx,pdf};
})();
