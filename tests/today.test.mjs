import {test} from 'node:test';
import assert from 'node:assert/strict';
import {keyAt,taipeiMidnight} from '../src/today.js';
test('midnight follows Taipei time',()=>{
 assert.equal(taipeiMidnight(Date.parse('2026-12-24T01:20:00+08:00')),Date.parse('2026-12-24T00:00:00+08:00'));
 assert.equal(taipeiMidnight(Date.parse('2026-12-23T23:59:59+08:00')),Date.parse('2026-12-23T00:00:00+08:00'));
 assert.equal(taipeiMidnight(Date.parse('2026-12-24T00:00:00+08:00')),Date.parse('2026-12-24T00:00:00+08:00'))});
test('keys sort by time and match the ones the Firebase SDK creates',async()=>{
 const {initializeApp,deleteApp}=await import('firebase/app'),{getDatabase,goOffline,push,ref}=await import('firebase/database');
 const app=initializeApp({databaseURL:'https://demo-garden-default-rtdb.firebaseio.com',projectId:'demo-garden'},'keys'),db=getDatabase(app);goOffline(db);
 const before=keyAt(Date.now()-5),key=push(ref(db,'publicWishes')).key,after=keyAt(Date.now()+5);await deleteApp(app);
 assert(before<key&&key<after,`${before} ${key} ${after}`);
 const midnight=taipeiMidnight();assert(keyAt(midnight-1000)<keyAt(midnight)&&keyAt(midnight)<keyAt(midnight+86400000))});
