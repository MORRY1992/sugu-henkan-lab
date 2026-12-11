import {reconcilePayments} from './payment-check.mjs';
const $=s=>document.querySelector(s);
const inputs=[$('#invoices'),$('#payments')];
const status=$('#payment-status');
function clearResult(message='入力が変わりました。「照合する」で再確認してください。'){
 $('#payment-results').hidden=true;
 $('#invoice-results').replaceChildren();$('#payment-review').replaceChildren();
 $('#payment-summary').textContent='';$('#payment-review-count').textContent='';
 status.textContent=message;status.classList.remove('error');
}
function reset(){for(const input of inputs)input.value='';clearResult('入力と結果を消去しました。');}
function row(values){const tr=document.createElement('tr');for(const value of values){const td=document.createElement('td');td.textContent=value;tr.append(td);}return tr;}
const yen=n=>n.toLocaleString('ja-JP');
$('#payment-run').addEventListener('click',()=>{
 clearResult();
 try{
  const separator=id=>$(id).value==='tab'?'\t':',';
  const result=reconcilePayments(inputs[0].value,inputs[1].value,{invoiceSeparator:separator('#invoice-separator'),paymentSeparator:separator('#payment-separator')});
  const counts=new Map();
  for(const r of result.invoices){counts.set(r.status,(counts.get(r.status)||0)+1);$('#invoice-results').append(row([r.invoiceId,yen(r.billed),yen(r.confirmed),r.difference===null?'未確定':yen(r.difference),r.status,r.reasons.join('／')||'—']));}
  for(const r of result.reviewPayments)$('#payment-review').append(row([r.paymentId,r.invoiceId||'（空欄）',yen(r.amount),r.reasons.join('／')]));
  $('#payment-summary').textContent=['未入金','一部入金','入金済み','要確認'].map(s=>`${s} ${counts.get(s)||0}件`).join(' ／ ');
  $('#payment-review-count').textContent=`${result.reviewPayments.length}件。${result.reviewPayments.length?'下の理由を原本と確認してください。':'該当する入金はありません。'}`;
  $('#payment-results').hidden=false;status.textContent='照合しました。要確認の行は原本で確かめてください。';
 }catch(e){clearResult();status.textContent=e.message;status.classList.add('error');}
});
for(const input of inputs)input.addEventListener('input',()=>clearResult());
for(const select of document.querySelectorAll('select'))select.addEventListener('change',()=>clearResult());
$('#payment-sample').addEventListener('click',()=>{
 $('#invoice-separator').value=',';$('#payment-separator').value=',';
 inputs[0].value='請求番号,請求額\n0001,1000\n0002,2000\n0003,3000\n0004,4000';
 inputs[1].value='入金ID,請求番号,入金額\nP01,0002,500\nP02,0003,1000\nP03,0003,2000\nP04,0004,5000\nP05,9999,100';
 clearResult('架空例を入力しました。「照合する」で4種類の判定と未振分入金を確認できます。');inputs[0].focus();
});
$('#payment-reset').addEventListener('click',reset);
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing){e.preventDefault();$('#payment-run').click();}});
$('#tool-switch').addEventListener('change',e=>{if(e.target.value&&e.target.value!=='payment-check')location.href='/'+e.target.value+'/';});
window.addEventListener('pagehide',reset);
