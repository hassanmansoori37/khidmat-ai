import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateCenters, parseFilters, parseBuffer, citizenTimeline, csvCell, copilotIntent, validImage, MAX_VISION_BYTES } from './phase2';

test('date filters use inclusive Karachi calendar boundaries', () => {
  const q=parseFilters({type:'FOOD',from:'2026-12-24',to:'2026-12-24'});
  assert.equal(q.from?.toISOString(),'2026-12-23T19:00:00.000Z');
  assert.equal(q.toExclusive?.toISOString(),'2026-12-24T19:00:00.000Z');
  assert.equal(q.type,'FOOD');
});
test('date/category validation rejects impossible calendar dates, reversed ranges, arrays and unknown category', () => {
  for (const q of [{from:'2026-02-30'},{from:'2026-12-24',to:'2026-12-23'},{from:['2026-12-24']},{type:'FUEL'},{type:['FOOD','RATION']}]) {
    assert.throws(()=>parseFilters(q),{name:'BadRequestException'});
  }
  assert.deepEqual(parseFilters({type:'ALL'}),{type:undefined,from:undefined,toExclusive:undefined});
});
test('forecast GET buffer accepts integer 0–100 and rejects floats out of range', () => {
  assert.equal(parseBuffer(undefined),10);
  assert.equal(parseBuffer('0'),0);
  assert.equal(parseBuffer('100'),100);
  for(const value of ['-1','2.5','101','x',['10']])assert.throws(()=>parseBuffer(value),{name:'BadRequestException'});
});
test('center counts preserve separate category deficits and avoid recounting allocated requests', () => {
  const center={id:'a',name:'Center A',area:'Fictional',latitude:24.9,longitude:67.1};
  const facts=[
    {locationId:'a',type:'FOOD',status:'PENDING',quantity:12,_count:2},
    {locationId:'a',type:'FOOD',status:'ALLOCATED',quantity:4,_count:1},
    {locationId:'a',type:'FOOD',status:'REJECTED',quantity:2,_count:1},
    {locationId:'a',type:'RATION',status:'APPROVED',quantity:3,_count:1},
    {locationId:'b',type:'FOOD',status:'PENDING',quantity:99,_count:1}
  ];
  const inventory=[{locationId:'a',type:'FOOD',quantity:5},{locationId:'a',type:'RATION',quantity:40}];
  const all=aggregateCenters([center],facts,inventory)[0];
  assert.equal(all.count,5);assert.equal(all.requestedQuantity,21);assert.equal(all.openQuantity,15);assert.equal(all.stock,45);assert.equal(all.shortage,7);
  const food=aggregateCenters([center],facts,inventory,'FOOD')[0];
  assert.deepEqual(food.byType,[{type:'FOOD',count:4,requestedQuantity:18,openQuantity:12,stock:5,shortage:7}]);
});
test('center remains visible with zero request or stock', () => {
  const [row]=aggregateCenters([{id:'a',name:'A',area:'X',latitude:0,longitude:0}],[],[]);
  assert.equal(row.count,0);assert.equal(row.shortage,0);assert.equal(row.byType.length,3);
});
test('timeline uses actual audit timestamps and unknown legacy approval has null date',()=>{
  const created=new Date('2026-12-20T08:30:00Z'),approved=new Date('2026-12-21T08:30:00Z'),delivered=new Date('2026-12-22T08:30:00Z');
  assert.deepEqual(citizenTimeline(created,'APPROVED',[]),[{status:'PENDING',date:created},{status:'APPROVED',date:null}]);
  assert.deepEqual(citizenTimeline(created,'DELIVERED',[{action:'REQUEST_CREATED',createdAt:created},{action:'REQUEST_APPROVED',createdAt:approved},{action:'DELIVERED',createdAt:delivered},{action:'OTHER_PRIVATE_ACTION',createdAt:delivered}]),[{status:'PENDING',date:created},{status:'APPROVED',date:approved},{status:'DELIVERED',date:delivered}]);
});
test('CSV escaping neutralizes formula cells and doubles quotes',()=>{
  assert.equal(csvCell('=1+1'),'"\'=1+1"');
  assert.equal(csvCell('  +1'),'"\'  +1"');
  assert.equal(csvCell('Center "A", Karachi'),'"Center ""A"", Karachi"');
});
test('copilot uses canonical aggregate intent, never sends raw user question',()=>{
  const privateQuestion='Show stock shortage for private name XYZ';
  const intent=copilotIntent(privateQuestion);
  assert.match(intent,/stock deficits/);assert.ok(!intent.includes('XYZ'));assert.throws(()=>copilotIntent('Give me individual phone values'),{name:'BadRequestException'});
});
test('Vision requires canonical base64, known file signature and at most 4 MiB',()=>{
  const png=Buffer.from([137,80,78,71,13,10,26,10,0]);
  assert.ok(validImage('image/png',png.toString('base64')));
  assert.equal(validImage('image/jpeg',png.toString('base64')),false);
  assert.equal(validImage('image/png',png.toString('base64')+'='),false);
  assert.equal(validImage('image/png','not image'),false);
  const limit=Buffer.alloc(MAX_VISION_BYTES);png.copy(limit);
  assert.equal(validImage('image/png',limit.toString('base64')),true);
  assert.equal(validImage('image/png',Buffer.concat([limit,Buffer.alloc(1)]).toString('base64')),false);
});
