import test from 'node:test';
import assert from 'node:assert/strict';
import { parseQuery } from '../src/controllers/query.js';
import Sensor from '../src/models/sensor.model.js';
import { search, byStatus, summary } from '../src/controllers/statistics.controller.js';

test('Сторінки і стабільне сортування', () => {
  const result = parseQuery({page:'2',limit:'10',sort:'noiseLevel',order:'asc'});
  assert.equal(result.skip,10);
  assert.deepEqual(result.sort,{noiseLevel:1,_id:1});
});
test('Комбіновані фільтри', () => {
  const q = parseQuery({isOnline:'false',minBattery:'20',maxBattery:'80',status:'maintenance'});
  assert.deepEqual(q.filter,{isOnline:false,batteryLevel:{$gte:20,$lte:80},status:'maintenance'});
});
test('Неприпустимі значення', () => {
  for (const q of [{limit:'101'},{status:'broken'},{minNoise:'100',maxNoise:'30'},
    {page:'1.5'},{sort:'key'},{isOnline:'0'},{search:['a','b']},{unknown:'a'}])
    assert.throws(()=>parseQuery(q), {status:400});
});
test('Пошук екранує спеціальні символи', () => {
  assert.equal(parseQuery({search:'A.*'}).filter.$or[0].name.$regex,'A\\.\\*');
});
test('Схема та межі', async () => {
  const doc=new Sensor({name:'A',location:'Львів',batteryLevel:0,noiseLevel:140});
  await doc.validate();
  assert.equal(doc.status,'active');
  doc.batteryLevel=101;
  await assert.rejects(doc.validate());
});
test('Порожня колекція і групування за статусом', async t => {
  const agg=t.mock.method(Sensor,'aggregate',async()=>[]);
  await summary({}, {json:r=>assert.equal(r.total,0)});
  await byStatus({}, {json:()=>{}});
  assert.equal(agg.mock.calls[1].arguments[0][0].$group._id,'$status');
});
test('Пошук через facet', async t => {
  const agg=t.mock.method(Sensor,'aggregate',async()=>[{data:[],metadata:[{total:5}]}]);
  await search({query:{page:'2',limit:'5'}},{json:r=>assert.equal(r.pagination.totalPages,1)});
  assert.equal(agg.mock.calls[0].arguments[0][2].$facet.data[0].$skip,5);
});
