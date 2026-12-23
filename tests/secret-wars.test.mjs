import assert from "node:assert/strict";
import test from "node:test";
import { catalog } from "../lib/catalog.ts";
import { isTier, tierNames } from "../lib/tiers.ts";
import { readFileSync } from "node:fs";
test("Road to Secret Wars references unique catalog IDs",()=>{
  const route = readFileSync(new URL("../lib/secret-wars.ts",import.meta.url),"utf8");
  const ids=[...route.matchAll(/^\s*\["([^"]+)",/gm)].map(m=>m[1]);
  assert.ok(ids.length>15);
  assert.equal(new Set(ids).size,ids.length);
  assert.ok(ids.every(id=>catalog.some(item=>item.id===id)));
  assert.deepEqual(ids.slice(-2),["avengers-doomsday","avengers-secret-wars"]);
  assert.equal(catalog.find(i=>i.id==="avengers-doomsday").availableUnits,1);
  assert.equal(catalog.find(i=>i.id==="avengers-secret-wars").availableUnits,0);
});
test("Only allowed tier labels accepted",()=>{
  assert.ok(tierNames.every(isTier));
  for(const bad of ["F","",null,undefined,1,{}, "s"])assert.equal(isTier(bad),false);
});

test("additive migration preserves legacy records and supports independent tier rows", async()=>{
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=ON");
  for(const name of ["0000_superb_maestro.sql","0001_polite_shockwave.sql"]) db.exec(readFileSync(new URL("../drizzle/"+name,import.meta.url),"utf8"));
  db.exec(`INSERT INTO accounts(id,email,password_hash,password_salt) VALUES ('a','a@example.invalid','hash','salt'),('b','b@example.invalid','hash2','salt2');
  INSERT INTO profiles(user_id,email,username,display_name) VALUES ('a','a@example.invalid','a_user','A'),('b','b@example.invalid','b_user','B');
  INSERT INTO sessions(token_hash,user_id,expires_at) VALUES ('tok','a','2099-01-01');
  INSERT INTO watch_groups(id,owner_id,name,invite_code) VALUES ('g','a','Existing','CODE');
  INSERT INTO group_members(group_id,user_id) VALUES ('g','a');
  INSERT INTO follows(follower_id,following_id) VALUES ('a','b');
  INSERT INTO watch_progress(user_id,content_id,completed_units,total_units) VALUES ('a','iron-man',1,1),('a','loki-s1',3,6);`);
  const originalTables=["accounts","sessions","profiles","watch_groups","group_members","follows","watch_progress"];
  const snapshots = originalTables.map(name=>db.prepare("SELECT * FROM "+name).all());
  const migration = readFileSync(new URL("../drizzle/0002_tier_rankings.sql",import.meta.url),"utf8");
  db.exec(migration);db.exec(migration);
  db.exec("INSERT INTO tier_rankings(user_id,content_id,tier) VALUES('a','iron-man','S'),('b','iron-man','C')");
  assert.throws(()=>db.exec("INSERT INTO tier_rankings(user_id,content_id,tier) VALUES('a','loki-s1','X')"));
  db.exec("UPDATE tier_rankings SET tier='A' WHERE user_id='a' AND content_id='iron-man'");
  assert.equal(db.prepare("SELECT tier FROM tier_rankings WHERE user_id='b'").get().tier,"C");
  originalTables.forEach((name,index)=>assert.deepEqual(db.prepare("SELECT * FROM "+name).all(),snapshots[index]));
  db.close();
});
