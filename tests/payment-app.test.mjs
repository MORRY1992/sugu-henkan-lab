import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {reconcilePayments} from '../src/payment-check.mjs';

// Exercise actual event handlers. This is a DOM simulation, not a browser network capture.
function paymentApp(){
 const elements=new Map(),documentEvents={},windowEvents={},attempts=[];
 const blocked=kind=>(...args)=>{attempts.push(kind);throw new Error('Forbidden side effect: '+kind);};
 function element(){
  const classes=new Set();
  return {value:'',textContent:'',hidden:false,children:[],listeners:{},
   classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)},
   addEventListener(name,fn){this.listeners[name]=fn;},
   replaceChildren(...nodes){this.children=nodes;},append(...nodes){this.children.push(...nodes);},
   focus(){},click(){this.listeners.click?.({target:this});},
   set innerHTML(_){throw new Error('Input must be rendered as text');}};
 }
 for(const id of ['balance','pay-find','pay-filter','bill-range','bill-prev','bill-next','review-range','review-prev','review-next','invoices','payments','invoice-separator','payment-separator','tool-switch','payment-status','payment-results','invoice-results','payment-review','payment-summary','payment-review-count','payment-run','payment-sample','payment-reset'])elements.set('#'+id,element());
 elements.get('#invoice-separator').value=',';elements.get('#payment-separator').value=',';
 const document={querySelector:s=>elements.get(s),querySelectorAll:s=>s==='select'?['invoice-separator','payment-separator','tool-switch','pay-filter'].map(id=>elements.get('#'+id)):[],createElement:element,addEventListener:(name,fn)=>{documentEvents[name]=fn;}};
 Object.defineProperty(document,'cookie',{get:blocked('cookie read'),set:blocked('cookie write')});
 const storage=new Proxy({},{get:(_,key)=>blocked('storage '+String(key))});
 const location={};Object.defineProperty(location,'href',{set:blocked('navigation')});
 const context={document,location,reconcilePayments,
  window:{addEventListener:(name,fn)=>{windowEvents[name]=fn;},open:blocked('window.open')},
  fetch:blocked('fetch'),XMLHttpRequest:blocked('XMLHttpRequest'),WebSocket:blocked('WebSocket'),EventSource:blocked('EventSource'),
  navigator:{sendBeacon:blocked('sendBeacon')},localStorage:storage,sessionStorage:storage,indexedDB:storage,
  console:{log:blocked('console.log'),warn:blocked('console.warn'),error:blocked('console.error')},
  setTimeout:blocked('timer'),setInterval:blocked('interval')};
 const source=fs.readFileSync(new URL('../src/payment-app.mjs',import.meta.url),'utf8').replace(/^import .*;\n/gm,'');
 vm.runInNewContext(source,context);
 return {get:id=>elements.get('#'+id),attempts,documentEvents,windowEvents,
  event(id,name='click'){const target=elements.get('#'+id);target.listeners[name]?.({target});}};
}

test('請求入金の実ハンドラは照合・訂正・エラー復帰・破棄で送信や保存を呼ばない',()=>{
 const a=paymentApp();a.event('payment-sample');a.event('payment-run');
 assert.equal(a.get('payment-results').hidden,false);
 assert.equal(a.get('invoice-results').children.length,4);
 assert.equal(a.get('payment-review').children.length,1);
 // Editing invalidates the visible result before a new reconciliation.
 a.get('invoices').value='請求番号,請求額\n架空A,100';a.event('invoices','input');
 assert.equal(a.get('payment-results').hidden,true);assert.equal(a.get('invoice-results').children.length,0);
 a.get('payments').value='入金ID,請求番号,入金額\n架空P,架空A,0';a.event('payments','input');a.event('payment-run');
 assert.equal(a.get('payment-status').classList.contains('error'),true);assert.equal(a.get('payment-results').hidden,true);
 assert.match(a.get('payments').value,/架空P/);
 a.get('payments').value='入金ID,請求番号,入金額\n架空P,架空A,100';a.event('payments','input');
 let prevented=false;a.documentEvents.keydown({ctrlKey:true,key:'Enter',preventDefault(){prevented=true;}});
 assert.equal(prevented,true);assert.equal(a.get('payment-results').hidden,false);
 assert.equal(a.get('payment-status').classList.contains('error'),false);
 a.event('payment-reset');assert.equal(a.get('invoices').value,'');assert.equal(a.get('payments').value,'');
 a.event('payment-sample');a.event('payment-run');a.windowEvents.pagehide();
 assert.equal(a.get('invoices').value,'');assert.equal(a.get('payments').value,'');
 assert.equal(a.get('payment-results').hidden,true);assert.equal(a.get('invoice-results').children.length,0);
 assert.equal(a.get('payment-review').children.length,0);assert.deepEqual(a.attempts,[]);
});

test('請求番号と入金IDに含むHTML風の架空文字列を実行せず文字として表示する',()=>{
 const a=paymentApp(),id='<img src=x onerror=alert(1)>';
 a.get('invoices').value='請求番号,請求額\n'+id+',100';
 a.get('payments').value='入金ID,請求番号,入金額\n<script>fiction</script>,UNKNOWN,10';
 a.event('payment-run');assert.equal(a.get('payment-results').hidden,false);
 assert.equal(a.get('invoice-results').children[0].children[0].textContent,id);
 assert.equal(a.get('payment-review').children[0].children[0].textContent,'<script>fiction</script>');
 assert.deepEqual(a.attempts,[]);
});

test('残額と未振分を混ぜず、絞り込みや入力変更でも古い明細を残さない',()=>{
 const a=paymentApp();
 a.event('payment-sample');a.event('payment-run');
 assert.equal(a.get('balance').textContent,'2,500円');
 a.get('pay-filter').value='open';a.event('pay-filter','change');
 assert.equal(a.get('invoice-results').children.length,2);
 a.get('pay-find').value='0002';a.event('pay-find','input');
 assert.equal(a.get('invoice-results').children.length,1);
 assert.equal(a.get('invoice-results').children[0].children[0].textContent,'0002');
 assert.equal(a.get('payment-review').children.length,1);
 assert.equal(a.get('balance').textContent,'2,500円');
 a.windowEvents.pagehide();
 assert.equal(a.get('pay-find').value,'');
 assert.equal(a.get('balance').textContent,'');
 a.event('pay-find','input');
 assert.equal(a.get('invoice-results').children.length,0);
 assert.deepEqual(a.attempts,[]);
});

test('請求一覧と未振分のページは独立し、合計は全行から算出する',()=>{
 const a=paymentApp();
 a.get('invoices').value=['請求番号,請求額',...Array.from({length:26},(_,i)=>i+',999999999999999')].join('\n');
 a.get('payments').value=['入金ID,請求番号,入金額',...Array.from({length:27},(_,i)=>i+',X,1')].join('\n');
 a.event('payment-run');
 assert.equal(a.get('balance').textContent,'25,999,999,999,999,974円');
 assert.equal(a.get('invoice-results').children.length,25);
 a.event('bill-next');assert.equal(a.get('invoice-results').children.length,1);
 assert.equal(a.get('payment-review').children.length,25);
 a.event('review-next');assert.equal(a.get('payment-review').children.length,2);
 a.event('bill-prev');assert.equal(a.get('invoice-results').children.length,25);
});

test('片方の表だけでも入力済みなら架空例で置き換えない。消去後は再び利用可能',()=>{
 for(const id of ['invoices','payments']){
  const a=paymentApp(),button=a.get('payment-sample');
  assert.equal(button.disabled,false);
  a.get(id).value='0009,123';a.event(id,'input');assert.equal(button.disabled,true);
  a.event('payment-sample');assert.equal(a.get(id).value,'0009,123');
  assert.equal(a.get(id==='payments'?'invoices':'payments').value,'');
  a.event('payment-reset');assert.equal(button.disabled,false);
  a.event('payment-sample');assert.equal(button.disabled,true);
  a.event('payment-run');assert.equal(a.get('balance').textContent,'2,500円');
  assert.deepEqual(a.attempts,[]);
 }
});
