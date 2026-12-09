import {Corpus,transformCanvas} from './engine.mjs';
let tile=null;
self.onmessage=async ({data:m})=>{
 try{
  if(m.type==='init'){tile=new Float32Array(m.tile);self.postMessage({type:'ready'});return;}
  if(m.type!=='process'||!tile)throw Error('Worker não inicializado.');
  const canvas=new OffscreenCanvas(m.width,m.height);
  canvas.getContext('2d',{willReadFrequently:true}).drawImage(m.bitmap,0,0);
  m.bitmap.close();
  const corpus=new Corpus(m.corpus);corpus.pos=m.corpusPos||0;
  const stat=transformCanvas(canvas,m.geometry,m.graphics,corpus,tile,m.settings,m.scale);
  const bitmap=canvas.transferToImageBitmap();
  self.postMessage({type:'result',id:m.id,stat,corpusPos:corpus.pos,bitmap},[bitmap]);
 }catch(e){self.postMessage({type:'error',id:m.id,message:e.message||String(e)});}
};