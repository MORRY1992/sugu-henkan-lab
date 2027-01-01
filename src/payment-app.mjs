import {reconcilePayments} from './payment-check.mjs';
const $=s=>document.querySelector(s);
const inputs=[$('#invoices'),$('#payments')];
const status=$('#payment-status');
const sample=$('#payment-sample');
function syncSample(){
 sample.disabled=inputs.some(input=>input.value.length>0);
}
syncSample();
function clearResult(message='入力が変わりました。「照合する」で再確認してください。'){
 syncSample();
 bills=[]; reviews=[]; matches=[];
 $('#pay-filter').value=''; $('#pay-find').value='';
 for(const id of ['balance','bill-range','review-range']) $('#'+id).textContent='';
 $('#payment-results').hidden=true;
 $('#invoice-results').replaceChildren();$('#payment-review').replaceChildren();
 $('#payment-summary').textContent='';$('#payment-review-count').textContent='';
 status.textContent=message;status.classList.remove('error');
}
function reset(){for(const input of inputs)input.value='';clearResult('入力と結果を消去しました。');}
function row(values){const tr=document.createElement('tr');for(const value of values){const td=document.createElement('td');td.textContent=value;tr.append(td);}return tr;}
const yen=n=>n.toLocaleString('ja-JP');
const pageSize=25;
let bills=[], reviews=[], matches=[];
const offsets={bill:0,review:0};
function render(key,start){
 const bill=key==='bill';
 const list=bill?matches:reviews;
 const body=bill?$('#invoice-results'):$('#payment-review');
 const end=Math.min(start+pageSize,list.length);
 offsets[key]=start;
 body.replaceChildren();
 for(const r of list.slice(start,end)){
  const values=bill
   ? [r.invoiceId,yen(r.billed),yen(r.confirmed),r.difference===null?'未確定':yen(r.difference),r.status,r.reasons.join('／')||'—']
   : [r.paymentId,r.invoiceId||'（空欄）',yen(r.amount),r.reasons.join('／')];
  body.append(row(values));
 }
 $('#'+key+'-range').textContent=list.length?(start+1)+'–'+end+' / '+list.length+'件':'該当なし';
 $('#'+key+'-prev').disabled=start===0;
 $('#'+key+'-next').disabled=end===list.length;
 if(body.closest) body.closest('.table-wrap').scrollTop=0;
}
for(const key of ['bill','review']){
 $('#'+key+'-prev').addEventListener('click',()=>render(key,Math.max(0,offsets[key]-pageSize)));
 $('#'+key+'-next').addEventListener('click',()=>render(key,offsets[key]+pageSize));
}
function filter(){
 const kind=$('#pay-filter').value, query=$('#pay-find').value.trim();
 matches=bills.filter(r=>r.invoiceId.includes(query) &&
  (!kind || (kind==='open' ? r.difference!==null && r.difference>0n : r.status===kind)));
 render('bill',0);
}
$('#pay-find').addEventListener('input',filter);
$('#pay-filter').addEventListener('change',filter);
$('#payment-run').addEventListener('click',()=>{
 clearResult();
 try{
  const separator=id=>$(id).value==='tab'?'\t':',';
  const result=reconcilePayments(inputs[0].value,inputs[1].value,{invoiceSeparator:separator('#invoice-separator'),paymentSeparator:separator('#payment-separator')});
  const counts=new Map();
  bills=result.invoices;
  reviews=result.reviewPayments;
  let balance=0n;
  for(const r of bills){
   counts.set(r.status,(counts.get(r.status)||0)+1);
   if(r.difference!==null) balance+=r.difference;
  }
  $('#balance').textContent=yen(balance)+'円';
  filter();
  render('review',0);
  $('#payment-summary').textContent=['未入金','一部入金','入金済み','要確認'].map(s=>`${s} ${counts.get(s)||0}件`).join(' ／ ');
  $('#payment-review-count').textContent=`${result.reviewPayments.length}件。${result.reviewPayments.length?'下の理由を原本と確認してください。':'該当する入金はありません。'}`;
  const results=$('#payment-results');
  results.hidden=false;
  results.focus({preventScroll:true});
  results.scrollIntoView?.({block:'start'});
  status.textContent='照合しました。要確認の行は原本で確かめてください。';
 }catch(e){clearResult();status.textContent=e.message;status.classList.add('error');}
});
for(const input of inputs)input.addEventListener('input',()=>clearResult());
for(const select of document.querySelectorAll('select'))if(select!==$('#pay-filter'))select.addEventListener('change',()=>clearResult());
sample.addEventListener('click',()=>{
 syncSample();
 if(sample.disabled)return;
 $('#invoice-separator').value=',';$('#payment-separator').value=',';
 inputs[0].value='請求番号,請求額\n0001,1000\n0002,2000\n0003,3000\n0004,4000';
 inputs[1].value='入金ID,請求番号,入金額\nP01,0002,500\nP02,0003,1000\nP03,0003,2000\nP04,0004,5000\nP05,9999,100';
 clearResult('架空例を入力しました。「照合する」で4種類の判定と未振分入金を確認できます。');
 $('#payment-run').focus();
});
$('#payment-reset').addEventListener('click',reset);
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing){e.preventDefault();$('#payment-run').click();}});
$('#tool-switch').addEventListener('change',e=>{if(e.target.value&&e.target.value!=='payment-check')location.href='/'+e.target.value+'/';});
window.addEventListener('pagehide',reset);
