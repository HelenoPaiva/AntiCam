// AntiCam Paper — port of the v0.27 selective masks. No network calls.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
const point=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
function transformedRect(m,r){const p=[point(m,r[0],r[1]),point(m,r[0],r[3]),point(m,r[2],r[1]),point(m,r[2],r[3])];return [Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1])),Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))]}
function mark(mask,w,h,r,pad=0){let [x0,y0,x1,y1]=r; x0=clamp(Math.floor(x0-pad),0,w);x1=clamp(Math.ceil(x1+pad),0,w);y0=clamp(Math.floor(y0-pad),0,h);y1=clamp(Math.ceil(y1+pad),0,h);if(x1<=x0||y1<=y0)return;for(let y=y0;y<y1;y++)mask.fill(1,y*w+x0,y*w+x1)}
export class Corpus{
 constructor(text){this.words=text.trim().split(/\s+/u).filter(Boolean).flatMap(w=>Array.from(w).length>100?(w.match(/.{1,60}/gu)||[w]):[w]);this.pos=0;if(!this.words.length)throw Error('Informe um texto distrator.');}
 peek(){return this.words[this.pos%this.words.length]}
 next(){const w=this.peek();this.pos++;return w}
}
// PDF.js text runs: approximate per-word geometry, using measured widths and
// the reported run advance. Original nonwhite pixels are independently masked.
export function textGeometry(content,vp,ctx){const rects=[],baselines=[];let unsupported=0;for(const item of content.items){if(!item.str||!item.str.trim()||!item.transform)continue;const t=mul(vp.transform,item.transform),x=t[4],y=t[5];const height=Math.hypot(t[2],t[3]);const width=Math.abs(item.width)*Math.hypot(vp.transform[0],vp.transform[1]);if(!Number.isFinite(width)||width<=0||height<=0)continue;if(Math.abs(t[1])>height*.15||t[0]<0||content.styles[item.fontName]?.vertical||item.dir==='rtl'){unsupported++;continue;}const style=content.styles[item.fontName]||{};const ascent=Number.isFinite(style.ascent)?clamp(style.ascent,.5,1.5):.85;const descent=Number.isFinite(style.descent)?clamp(-style.descent,.05,.6):.23;ctx.font=`${height}px ${/serif/i.test(style.fontFamily||'')&&!/sans/i.test(style.fontFamily||'')?'serif':'Arial, sans-serif'}`;const measured=ctx.measureText(item.str).width||1;const ratio=width/measured;for(const m of item.str.matchAll(/\S+/gu)){const a=ctx.measureText(item.str.slice(0,m.index)).width*ratio,b=ctx.measureText(item.str.slice(0,m.index+m[0].length)).width*ratio;rects.push([x+a,y-height*ascent,x+b,y+height*descent]);}baselines.push(y)}return {rects,baselines,unsupported}}
// Protect painted graphics, not clip paths or invisible white backgrounds.
export function graphicGeometry(list,OPS,vp){
 const names=new Map(Object.entries(OPS).map(([k,v])=>[v,k]));
 const rects=[],stack=[];let c=[1,0,0,1,0,0],fillWhite=false,strokeWhite=false,unsupported=false;
 const save=()=>stack.push({c:c.slice(),fillWhite,strokeWhite});
 const restore=()=>{const v=stack.pop();if(v){c=v.c;fillWhite=v.fillWhite;strokeWhite=v.strokeWhite;}};
 const invisible=a=>{let v=a[0];if(typeof v==='string')return /^(?:#fff(?:fff)?|white|transparent|rgb\(\s*255\s*,\s*255\s*,\s*255\s*\))$/i.test(v.trim());const rgb=ArrayBuffer.isView(v)||Array.isArray(v)?Array.from(v):Array.from(a);return rgb.length===3&&rgb.every(x=>x===255)||rgb.length===1&&(rgb[0]===1||rgb[0]===255);};
 const add=r=>{if(r?.length===4&&Array.from(r).every(Number.isFinite))rects.push(transformedRect(mul(vp.transform,c),Array.from(r)));else unsupported=true;};
 const fills=new Set(['fill','eoFill','fillStroke','eoFillStroke','closeFillStroke','closeEOFillStroke']);
 const strokes=new Set(['stroke','closeStroke','fillStroke','eoFillStroke','closeFillStroke','closeEOFillStroke']);
 for(let i=0;i<list.fnArray.length;i++){
  const n=names.get(list.fnArray[i]),a=list.argsArray[i]||[];
  switch(n){
   case 'save':save();break;
   case 'restore':restore();break;
   case 'transform':if(a.length===6)c=mul(c,a);else unsupported=true;break;
   case 'paintFormXObjectBegin':save();if(a[0]?.length===6)c=mul(c,a[0]);break;
   case 'paintFormXObjectEnd':restore();break;
   case 'setFillRGBColor':case 'setFillGray':fillWhite=invisible(a);break;
   case 'setStrokeRGBColor':case 'setStrokeGray':strokeWhite=invisible(a);break;
   case 'setFillTransparent':fillWhite=true;break;
   case 'setStrokeTransparent':strokeWhite=true;break;
   case 'setFillColor':case 'setFillColorN':case 'setFillCMYKColor':fillWhite=false;break;
   case 'setStrokeColor':case 'setStrokeColorN':case 'setStrokeCMYKColor':strokeWhite=false;break;
   case 'constructPath':{
    // PDF.js 6.x: [painting operator, path data, bounds]. endPath is
    // frequently a page-sized clipping path and paints no pixels.
    const op=names.get(a[0]);
    if(op==='endPath'||op==='clip'||op==='eoClip'||a[2]==null)break;
    if(!fills.has(op)&&!strokes.has(op)){unsupported=true;break;}
    if((fills.has(op)&&!fillWhite)||(strokes.has(op)&&!strokeWhite))add(a[2]);
    break;
   }
   case 'paintImageXObject':case 'paintInlineImageXObject':case 'paintImageMaskXObject':add([0,0,1,1]);break;
   case 'paintSolidColorImageMask':if(!fillWhite)add([0,0,1,1]);break;
   case 'paintImageXObjectRepeat':case 'paintImageMaskXObjectRepeat':case 'paintInlineImageXObjectGroup':case 'paintImageMaskXObjectGroup':case 'shadingFill':case 'beginGroup':case 'beginAnnotation':case 'paintJpegXObject':unsupported=true;break;
  }
 }
 return {rects,unsupported};
}
function dilateInk(data,w,h,r){
 // Two byte-per-pixel buffers instead of three. Sample source pixels
 // directly at the sliding-window boundaries.
 const n=w*h,horizontal=new Uint8Array(n),out=new Uint8Array(n);
 const isInk=(p)=>{const j=p*4,a=data[j],b=data[j+1],c=data[j+2];return (Math.min(a,b,c)<249||Math.max(a,b,c)-Math.min(a,b,c)>5)?1:0;};
 for(let y=0;y<h;y++){
  const base=y*w;let sum=0;
  for(let x=0;x<=Math.min(w-1,r);x++)sum+=isInk(base+x);
  for(let x=0;x<w;x++){
   horizontal[base+x]=sum>0?1:0;
   if(x-r>=0)sum-=isInk(base+x-r);
   if(x+r+1<w)sum+=isInk(base+x+r+1);
  }
 }
 for(let x=0;x<w;x++){
  let sum=0;
  for(let y=0;y<=Math.min(h-1,r);y++)sum+=horizontal[y*w+x];
  for(let y=0;y<h;y++){
   out[y*w+x]=sum>0?1:0;
   if(y-r>=0)sum-=horizontal[(y-r)*w+x];
   if(y+r+1<h)sum+=horizontal[(y+r+1)*w+x];
  }
 }
 return out;
}
function rowsFor(baselines,h,margin,asc,desc,fill){const min=Math.max(2,Math.round((asc+desc)*.82)),step=Math.max(min+1,Math.round((asc+desc)*1.2));const rows=[];for(const y of baselines.map(Math.round).sort((a,b)=>a-b))if(y>=margin+asc&&y<h-margin-desc&&(!rows.length||y-rows.at(-1)>=min))rows.push(y);if(fill){for(let y=margin+asc;y<h-margin-desc;y+=step)if(!rows.some(r=>Math.abs(r-y)<min))rows.push(y)}return rows.sort((a,b)=>a-b)}
function distractor(allowed,w,h,rows,corpus,s,scale,margin,asc,desc){const layer=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');layer.width=w;layer.height=h;const c=layer.getContext('2d',{willReadFrequently:true});c.font=`${s.fontSize*scale}px Arial, sans-serif`;c.fillStyle='black';c.textBaseline='alphabetic';const widths=new Map(),measure=t=>{let v=widths.get(t);if(v===undefined){v=c.measureText(t).width;if(widths.size<20000)widths.set(t,v)}return v};let count=0;for(const y of rows){const a=Math.max(0,y-asc),b=Math.min(h,y+desc+1);let start=-1;for(let x=margin;x<=w-margin;x++){let ok=x<w-margin;for(let yy=a;ok&&yy<b;yy++)if(!allowed[yy*w+x])ok=false;if(ok){if(start<0)start=x;continue;}if(start<0)continue;const avail=x-start-2;let text='';while(true){const next=corpus.peek(),candidate=text?text+' '+next:next;if(measure(candidate)>avail)break;text=candidate;corpus.next();count++;}if(text)c.fillText(text,start+1,y);start=-1;}}const image=c.getImageData(0,0,w,h);layer.width=layer.height=1;return {data:image.data,count}}
function sampleAxis(n,period){const k0=new Uint16Array(n),k1=new Uint16Array(n),f=new Float32Array(n);for(let i=0;i<n;i++){const v=(i%period)*300/period,j=Math.floor(v);k0[i]=j;k1[i]=(j+1)%300;f[i]=v-j}return {k0,k1,f}}
export function transformCanvas(canvas,geometry,graphics,corpus,tile,s,scale){const w=canvas.width,h=canvas.height,n=w*h;if(!geometry.rects.length||geometry.unsupported||graphics.unsupported)return {skipped:true,reason:!geometry.rects.length?'sem texto selecionável':geometry.unsupported?'texto vertical/RTL ou rotacionado':'elementos gráficos complexos',words:0};const ctx=canvas.getContext('2d',{willReadFrequently:true}),img=ctx.getImageData(0,0,w,h),data=img.data;const halo=Math.max(1,Math.round(s.gap*scale)),text=new Uint8Array(n),graph=new Uint8Array(n),ink=dilateInk(data,w,h,halo);for(const rect of geometry.rects)mark(text,w,h,rect,halo);for(const rect of graphics.rects)mark(graph,w,h,rect,halo);const allowed=ink;let masked=0,protectedPixels=0;for(let p=0;p<n;p++){if(graph[p]){text[p]=0;protectedPixels++;}allowed[p]=!ink[p]&&!text[p]&&!graph[p]?1:0;if(text[p])masked++}const margin=Math.round(6*s.dpi/25.4);const font=s.fontSize*scale;ctx.font=`${font}px Arial, sans-serif`;const fm=ctx.measureText('Ágj');const asc=Math.ceil(Math.max(font*.8,fm.actualBoundingBoxAscent||0)),desc=Math.ceil(Math.max(font*.24,fm.actualBoundingBoxDescent||0));const rows=rowsFor(geometry.baselines,h,margin,asc,desc,s.fill);const layer=distractor(allowed,w,h,rows,corpus,s,scale,margin,asc,desc);const period=Math.max(1,Math.round(s.tile*s.dpi/25.4));const xx=sampleAxis(w,period),yy=sampleAxis(h,period);const gray=Math.round(255*(1-s.contrast/100));let cmatPixels=0,distractorPixels=0;for(let y=0;y<h;y++){const row0=yy.k0[y]*900,row1=yy.k1[y]*900,fy=yy.f[y];for(let x=0;x<w;x++){const p=y*w+x,j=p*4;if(text[p]&&s.strength>0){const col0=xx.k0[x]*3,col1=xx.k1[x]*3,fx=xx.f[x];let changed=false;for(let k=0;k<3;k++){const t0=tile[row0+col0+k]*(1-fx)+tile[row0+col1+k]*fx,t1=tile[row1+col0+k]*(1-fx)+tile[row1+col1+k]*fx;const v=clamp(Math.round(data[j+k]+255*s.strength*(t0*(1-fy)+t1*fy)),0,255);if(v!==data[j+k])changed=true;data[j+k]=v}if(changed)cmatPixels++;}else if(allowed[p]&&layer.data[j+3]){const a=layer.data[j+3]/255;let changed=false;for(let k=0;k<3;k++){const v=Math.round(data[j+k]*(1-a)+gray*a);if(v!==data[j+k])changed=true;data[j+k]=v;}if(changed)distractorPixels++;}}}const graphicsPercent=100*protectedPixels/n;const changed=cmatPixels+distractorPixels;ctx.putImageData(img,0,0);return {skipped:!changed,reason:!changed?(graphicsPercent>95?'máscara de gráficos cobre quase toda a página; revise a proteção de figuras':'nenhum pixel alterado; revise a intensidade, o contraste e os espaços livres'):undefined,words:geometry.rects.length,distractorWords:distractorPixels?layer.count:0,rows:rows.length,masked,graphicsPercent,cmatPixels,distractorPixels}}
// Minimal lossless PDF writer: raster RGB + FlateDecode. No original text,
// attachments, forms, metadata or active content is copied into the output.
const ascii=s=>new TextEncoder().encode(s);
export class RasterPDF{constructor(){this.parts=[ascii('%PDF-1.4\n% AntiCam Paper\n')];this.length=this.parts[0].length;this.offsets=[0];this.pageIds=[];this.next=3;}append(b){if(typeof b==='string')b=ascii(b);this.parts.push(b);this.length+=b.length;}obj(id,body,stream=null){this.offsets[id]=this.length;this.append(`${id} 0 obj\n${body}`);if(stream){this.append('\nstream\n');this.append(stream);this.append('\nendstream');}this.append('\nendobj\n')}
 async add(canvas,pw,ph,rotate=0){const w=canvas.width,h=canvas.height,data=canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,rgb=new Uint8Array(w*h*3);for(let i=0,j=0;i<data.length;i+=4,j+=3){rgb[j]=data[i];rgb[j+1]=data[i+1];rgb[j+2]=data[i+2]}const compressed=new Uint8Array(await new Response(new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());const image=this.next++,contents=this.next++,page=this.next++;this.obj(image,`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ${compressed.length} >>`,compressed);const stream=ascii(`q\n${pw.toFixed(4)} 0 0 ${ph.toFixed(4)} 0 0 cm\n/Im0 Do\nQ\n`);this.obj(contents,`<< /Length ${stream.length} >>`,stream);this.obj(page,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw.toFixed(4)} ${ph.toFixed(4)}] /Rotate ${((rotate%360)+360)%360} /Resources << /XObject << /Im0 ${image} 0 R >> >> /Contents ${contents} 0 R >>`);this.pageIds.push(page);}
 finish(){if(!this.pageIds.length)throw Error('Nenhuma página para exportar.');this.obj(1,'<< /Type /Catalog /Pages 2 0 R >>');this.obj(2,`<< /Type /Pages /Count ${this.pageIds.length} /Kids [${this.pageIds.map(n=>n+' 0 R').join(' ')}] >>`);const xref=this.length;this.append(`xref\n0 ${this.next}\n0000000000 65535 f \n`);for(let i=1;i<this.next;i++)this.append(`${String(this.offsets[i]).padStart(10,'0')} 00000 n \n`);this.append(`trailer\n<< /Size ${this.next} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);return new Blob(this.parts,{type:'application/pdf'});}}
