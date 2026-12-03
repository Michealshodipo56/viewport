import test from 'node:test';
import assert from 'node:assert/strict';
import {createLimiter} from '../lib/limiter.mjs';
test('concurrency rejects extra clients and release is idempotent',()=>{const limiter=createLimiter();const release=limiter.acquire('a');assert.ok(release);assert.equal(limiter.acquire('b'),null);release();release();assert.ok(limiter.acquire('b'));assert.equal(limiter.acquire('c'),null);});
test('rate limit expires',()=>{let now=0;const limiter=createLimiter({max:2,windowMs:10,now:()=>now});limiter.acquire('a')();limiter.acquire('a')();assert.equal(limiter.acquire('a'),null);now=11;assert.ok(limiter.acquire('a'));});

test('rate quota is per client',()=>{const limiter=createLimiter({max:1});limiter.acquire('a')();assert.equal(limiter.acquire('a'),null);assert.ok(limiter.acquire('b'));});

test('parallel budget releases one slot at a time',()=>{const limiter=createLimiter({parallel:2});const a=limiter.acquire('a'),b=limiter.acquire('b');assert.ok(a&&b);assert.equal(limiter.acquire('c'),null);a();assert.ok(limiter.acquire('c'));b();});

test('busy attempts do not consume client quota',()=>{const limiter=createLimiter({max:1});const a=limiter.acquire('a');assert.equal(limiter.acquire('b'),null);a();assert.ok(limiter.acquire('b'));});
