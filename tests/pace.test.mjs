import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Pace} from '../src/pace.js';
// cost(ratio, lite)：這台裝置在某個解析度下畫一幀要幾毫秒
const run=(pace,cost,frames=2400)=>{let changes=0;for(let i=0;i<frames;i++)if(pace.frame(cost(pace.ratio,pace.lite)))changes++;return changes};
test('a fast device keeps full resolution',()=>{const p=new Pace(2);assert.equal(run(p,()=>16.7),0);assert.equal(p.ratio,2)});
test('a phone limited by pixels settles where it is smooth',()=>{const cost=r=>Math.max(16.7,6+11*r*r),p=new Pace(2);const changes=run(p,cost);assert(cost(p.ratio)<=26&&p.ratio>1,String(p.ratio));assert(changes<10,'quality should not keep changing: '+changes);assert.equal(p.lite,false)});
test('a display locked to 30 frames keeps its resolution',()=>{const p=new Pace(2);run(p,()=>33.4);assert.equal(p.ratio,2);assert.equal(p.lite,false)});
test('a computer without a graphics card drops to the lowest resolution and the light mode',()=>{const p=new Pace(1);run(p,(r,lite)=>60+300*r*r*(lite?.6:1),120);assert(Math.abs(p.ratio-.7)<.01);assert.equal(p.lite,true)});
test('one slow frame or a hidden tab changes nothing',()=>{const p=new Pace(2);for(let i=0;i<600;i++)p.frame(i%50===0?120:i%200===199?60000:16.7);assert.equal(p.ratio,2)});
