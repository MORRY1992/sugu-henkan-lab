const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
 const evidence=[];fs.mkdirSync('docs/qa/payment-check-20261211',{recursive:true});
 for(const width of [320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:900}});
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());const side=u.hostname==='sugu-henkan-lab.pages.dev'?'guide':u.hostname==='sugu-henkan-tools.pages.dev'?'tools':null;
   if(!side)return route.abort();
   const p=path.join(process.cwd(),'dist',side,u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname);
   if(!fs.existsSync(p))return route.fulfill({status:404,body:'Not found'});
   const ext=path.extname(p),mime={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'}[ext]||'text/plain';
   const headers={'content-type':mime};
   if(side==='tools')Object.assign(headers,{'content-security-policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; frame-ancestors 'none'",'referrer-policy':'no-referrer','x-robots-tag':'noindex, follow'});
   await route.fulfill({status:200,body:fs.readFileSync(p),headers});
  });
  const guide=await context.newPage();await guide.goto('https://sugu-henkan-lab.pages.dev/');
  await guide.locator('a[href="/tools/payment-check/"]').first().click();
  const start=guide.getByRole('link',{name:'請求・入金チェックを始める'});
  const bounds=await start.boundingBox();
  assert(bounds && bounds.y>=0 && bounds.y+bounds.height<=844, 'start link outside initial 844px viewport');
  assert(await guide.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.match(await guide.locator('.article-heading .lead').innerText(),/2,000円.*500円.*一部入金.*1,500円/);
  const [page]=await Promise.all([context.waitForEvent('page'),start.click()]);await page.waitForLoadState();
  assert.equal(new URL(page.url()).pathname,'/payment-check/');
  const requests=[];page.on('request',r=>requests.push(r.url()));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.getByRole('button',{name:'架空例で試す'}).click();await page.getByRole('button',{name:'照合する',exact:true}).click();
  await page.locator('#payment-results').waitFor({state:'visible'});
  const states=await page.locator('#invoice-results tr').allTextContents();
  assert.equal(states.length,4);assert.match(states[0],/0001.*1,000.*0.*1,000.*未入金/);assert.match(states[1],/0002.*2,000.*500.*1,500.*一部入金/);assert.match(states[2],/0003.*3,000.*3,000.*0.*入金済み/);assert.match(states[3],/0004.*未確定.*要確認/);
  assert.match(await page.locator('#payment-review').innerText(),/P05.*9999.*一致する請求番号なし/s);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:`docs/qa/payment-check-20261211/result-${width}.png`,fullPage:true});
  await page.locator('#payments').fill('入金ID,請求番号,入金額\nD,0001,500\nD,0001,500');
  assert(await page.locator('#payment-results').isHidden());await page.getByRole('button',{name:'照合する',exact:true}).click();
  assert.match(await page.locator('#invoice-results').innerText(),/0001.*1,000.*0.*未確定.*要確認/s);assert.equal(await page.locator('#payment-review tr').count(),2);
  await page.locator('#payments').fill('入金ID,請求番号,入金額\nX,0001,0');await page.getByRole('button',{name:'照合する',exact:true}).click();assert(await page.locator('#payment-results').isHidden());assert.match(await page.locator('#payment-status').innerText(),/1円以上/);
  await page.locator('#payments').fill('入金ID,請求番号,入金額');await page.getByRole('button',{name:'照合する',exact:true}).click();assert.match(await page.locator('#payment-summary').innerText(),/未入金 4件/);
  await page.getByRole('button',{name:'入力と結果を消去'}).click();assert.equal(await page.locator('#invoices').inputValue(),'');assert.equal(await page.locator('#payments').inputValue(),'');assert(await page.locator('#payment-results').isHidden());
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length,document.cookie]),[0,0,'']);
  evidence.push({width,startBottom:bounds.y+bounds.height,states,inputRequests:requests,errors,duplicateExcluded:true,invalidZeroRecovery:true,emptyPayments:true,clear:true,overflow:false,storageEntries:0});
  await context.close();
 }
 await browser.close();fs.writeFileSync('docs/qa/payment-check-20261211/browser.json',JSON.stringify({mode:'isolated local build; HTTPS routes fulfilled from dist, no live network',evidence},null,2));console.log(JSON.stringify(evidence));
})().catch(e=>{console.error(e);process.exit(1)});
