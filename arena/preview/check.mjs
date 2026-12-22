// Node 22+ only. In-memory SQLite exercises the actual migration and SQL, including retries.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import worker from './index.js';
const sqlite=new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('./drizzle/0000_station_requests.sql',import.meta.url),'utf8'));
const env={DB:{prepare(sql){
  const statement=sqlite.prepare(sql);
  return {bind(...args){return {
    run:()=>({success:true,meta:statement.run(...args)}),first:()=>statement.get(...args)
  }}};
}}};
const value={station:5,handle:'Test Duo',email:'test@example.invalid',duo:'paired',receipt:crypto.randomUUID()};
const send=(changes={},origin='https://example.invalid',bindings=env)=>worker.fetch(new Request('https://example.invalid/api/invites',{
  method:'POST',headers:{'content-type':'application/json',origin},body:JSON.stringify({...value,...changes})
}),bindings);
assert.equal((await send()).status,201);
assert.deepEqual(await (await send()).json(),{received:true,receipt:value.receipt});
assert.equal(sqlite.prepare('SELECT count(*) n FROM station_requests').get().n,1);
assert.equal((await send({handle:'Changed'})).status,409);
assert.equal((await send({email:'bad'})).status,422);
assert.equal((await send({station:2})).status,422);
assert.equal((await send({handle:'   '})).status,422);
assert.equal((await send({duo:'wrong'})).status,422);
assert.equal((await send({},'https://other.invalid')).status,403);
assert.equal((await send({},undefined,{})).status,503);
assert.equal((await worker.fetch(new Request('https://example.invalid/api/invites'),env)).status,405);
console.log('Invite checks passed. No live data written.');
