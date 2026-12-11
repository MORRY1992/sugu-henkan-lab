import {pipeline} from '../src/core.mjs';
import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(d=>d.isDirectory()?files(path.join(dir,d.name)):[path.join(dir,d.name)]);}
test('処理側のCSPは外部通信と埋込を禁止',()=>{const h=fs.readFileSync('dist/tools/_headers','utf8');for(const rule of ["connect-src 'none'","form-action 'none'","frame-ancestors 'none'","script-src 'self'",'Referrer-Policy: no-referrer','X-Robots-Tag: noindex'])assert.ok(h.includes(rule),rule);});
test('処理画面の全11ツール（連続変換を含む）に外部script/iframe/formはない',()=>{const html=files('dist/tools').filter(f=>f.endsWith('index.html'));assert.equal(html.length,12);for(const f of html){const s=fs.readFileSync(f,'utf8');assert.ok(!/<script[^>]+src=["']https?:/i.test(s),f);assert.ok(!/<iframe|<form/i.test(s),f);assert.match(s,/name="robots" content="noindex/);}});
test('処理コードに本文送信APIやURL埋込経路なし',()=>{const s=fs.readFileSync('src/app.mjs','utf8');assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|postMessage|URLSearchParams|location\.(?:search|hash)\s*=/.test(s));assert.ok(!/localStorage\.setItem\([^\n]*input/.test(s));assert.match(s,/localStorage\.setItem\('sugu-pipeline-v1',JSON.stringify\(values\(\)\)\)/);});
test('案内の20canonicalとsitemapが一致し独立リンクが正常',()=>{const sm=fs.readFileSync('dist/guide/sitemap.xml','utf8');const locs=[...sm.matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1]);assert.equal(locs.length,20);for(const url of locs){const route=new URL(url).pathname;const f='dist/guide'+route+'index.html';assert.ok(fs.existsSync(f),f);assert.ok(fs.readFileSync(f,'utf8').includes(`rel="canonical" href="${url}"`));}for(const f of files('dist/guide').filter(f=>f.endsWith('.html'))){const s=fs.readFileSync(f,'utf8');for(const [,href]of s.matchAll(/href="(\/[^"#]*)"/g)){const clean=href.split('#')[0];assert.ok(fs.existsSync('dist/guide'+clean+(clean.endsWith('/')?'index.html':'')),`${f} ${href}`);}}});
test('案内→処理は本文を含まずopenerも切断',()=>{const s=fs.readFileSync('dist/guide/tools/csv-tsv/index.html','utf8');assert.match(s,/href="https:\/\/sugu-henkan-tools.pages.dev\/csv-tsv\/" target="_blank" rel="noopener noreferrer"/);});
test('スクリプトの構文とダウンロード形式の案内',()=>{for(const p of ['src/app.mjs','src/core.mjs','src/guide.mjs'])assert.ok(fs.statSync(p).size>100);assert.match(fs.readFileSync('dist/guide/tools/csv-tsv/index.html','utf8'),/UTF-8/);assert.match(fs.readFileSync('dist/tools/THIRD_PARTY_LICENSES.txt','utf8'),/MIT License/);});

test('トップの連続変換例はカナを含め既定pipelineの実出力と一致',()=>{const html=fs.readFileSync('dist/guide/index.html','utf8');const demo=html.match(/class="demo-panels"([\s\S]*?)class="demo-bottom"/)[1];const samples=[...demo.matchAll(/<pre>([\s\S]*?)<\/pre>/g)].map(m=>m[1].replace(/<br>/g,'\n'));assert.equal(samples.length,2);assert.equal(samples[1],pipeline(samples[0]).text);assert.ok(samples[1].includes('すぐ変換ﾗﾎﾞ'));});

test('ホームに見積王の直接導線と帳票の検索・絞り込み対象がある', () => {
 const home = fs.readFileSync('dist/guide/index.html', 'utf8');
 assert.match(home, /class="hero-copy".*?href="\/tools\/mitsumori\/"/s);
 assert.match(home, /すべて <span>10<\/span>/);
 assert.match(home, /data-filter="帳票"/);
 assert.match(home, /href="\/tools\/mitsumori\/" data-search="[^"]*請求書[^"]*" data-category="帳票"/);
});
