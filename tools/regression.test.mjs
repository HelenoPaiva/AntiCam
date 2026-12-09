import test from 'node:test';
import assert from 'node:assert/strict';
import {graphicGeometry} from '../engine.mjs';
const OPS=Object.fromEntries(['save','restore','transform','constructPath','endPath','clip','eoClip','fill','stroke','fillStroke','eoFill','closeStroke','closeFillStroke','eoFillStroke','closeEOFillStroke','setFillRGBColor','setStrokeRGBColor','setFillGray','paintImageXObject','paintFormXObjectBegin','paintFormXObjectEnd','setFillTransparent'].map((x,i)=>[x,i+1]));
const vp={transform:[1,0,0,-1,0,842]};
const get=(ops)=>graphicGeometry({fnArray:ops.map(([n])=>OPS[n]),argsArray:ops.map(([,a])=>a)},OPS,vp);
const page=[0,0,595,842],small=[12,24,100,120],path=(op,bbox)=>['constructPath',[OPS[op],[],new Float32Array(bbox)]];
test('page-sized clip and white fill are not graphics',()=>{
 const g=get([path('endPath',page),['setFillRGBColor',['#ffffff']],path('fill',page)]);
 assert.deepEqual(g,{rects:[],unsupported:false});
});
test('visible vector content and images are still protected',()=>{
 const g=get([path('endPath',page),['setFillRGBColor',['#000000']],path('fill',small),['save',[]],['transform',[80,0,0,60,300,500]],['paintImageXObject',['img',80,60]],['restore',[]]]);
 assert.deepEqual(g,{rects:[[12,722,100,818],[300,282,380,342]],unsupported:false});
});
test('graphics color follows save/restore and painted strokes remain protected',()=>{
 const g=get([['setFillRGBColor',['#000000']],['save',[]],['setFillRGBColor',['#fff']],path('fill',page),['restore',[]],path('fill',small),['setFillRGBColor',['#ffffff']],['setStrokeRGBColor',['#000000']],path('fillStroke',small)]);
 assert.deepEqual(g,{rects:[[12,722,100,818],[12,722,100,818]],unsupported:false});
});
test('empty paths are ignored safely',()=>{assert.deepEqual(get([['constructPath',[OPS.endPath,[null],null]]]),{rects:[],unsupported:false});});
