import {countText,convertWidth,cleanText,dedupeLines,parseDelimited,serializeDelimited,formatJSON,transformURL,pipeline,formulaRisk,guardInput} from './core.mjs';
import qrcode from './qrcode.mjs';
const $=s=>document.querySelector(s);const input=$('#input'),output=$('#output'),status=$('#status'),canvas=$('#qr-canvas');const tool=document.body.dataset.tool;let result='',rows=null,valid=false;
const setStatus=(s,error=false)=>{status.textContent=s;status.classList.toggle('error',error);};
function present(state){document.body.dataset.state=state;$('#result-empty').hidden=state==='success';$('#result-tag').textContent=state==='success'?'完了':state==='error'?'要確認':'待機中';$('#empty-title').textContent=state==='error'?'入力と条件をご確認ください':tool==='qr-generator'?'QRコードをここに表示します':'整った結果を、ここに。';$('#empty-copy').textContent=state==='error'?'入力はそのまま残っています。下のメッセージを確認し、修正して再実行できます。':'入力と条件を確認して、実行してください。';}
function inputSize(){const n=new TextEncoder().encode(input.value).length;$('#input-size').textContent=n>=1024?`${(n/1024).toFixed(1)} KiB`:`${n} B`;}
function invalidate(){present('empty');inputSize();valid=false;result='';rows=null;output.value='';$('#stats').replaceChildren();$('#table').replaceChildren();if(canvas){canvas.hidden=true;canvas.width=0;canvas.height=0;}for(const b of document.querySelectorAll('[data-result]'))b.disabled=true;setStatus('入力と条件を確認して、実行してください。');}
function values(){const obj={};for(const el of document.querySelectorAll('#options [name]'))obj[el.name]=el.type==='checkbox'?el.checked:el.value;return obj;}
function paintStats(data){const names={characters:'文字数（見た目の1文字）',withoutSpaces:'空白なし文字数',lines:'行数',words:'英数字単語数',codePoints:'Unicodeコードポイント',utf16:'UTF-16単位',bytes:'UTF-8バイト数',fullwidth:'全角ASCII・空白の数',halfwidth:'半角ASCII・カナの数',remaining:'上限までの残り'};const frag=document.createDocumentFragment();for(const [key,value] of Object.entries(data)){if(value===null)continue;const div=document.createElement('div');div.className='stat';const num=document.createElement('strong'),label=document.createElement('span');num.textContent=value.toLocaleString('ja-JP');label.textContent=names[key];div.append(num,label);frag.append(div);}$('#stats').replaceChildren(frag);}
function tablePreview(data){const root=$('#table');root.replaceChildren();const table=document.createElement('table');table.setAttribute('aria-label','変換結果の先頭20行・12列');for(const row of data.slice(0,20)){const tr=document.createElement('tr');for(const v of row.slice(0,12)){const td=document.createElement('td');td.textContent=v.slice(0,500)+(v.length>500?'…':'');tr.append(td);}table.append(tr);}root.append(table);}
function renderQR(text,size){const bytes=new TextEncoder().encode(text).length;if(bytes===0)throw new Error('QRコードにするURLまたは短い文章を入力してください。');if(bytes>1000)throw new Error('QRコードは1000 UTF-8バイトまでです。文章を短くしてください。');qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];const qr=qrcode(0,'M');qr.addData(text,'Byte');qr.make();const n=qr.getModuleCount();const scale=Math.floor(Number(size)/(n+8));if(scale<1)throw new Error('データ量に対して画像サイズが小さすぎます。');canvas.width=Number(size);canvas.height=Number(size);const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000';const margin=Math.floor((Number(size)-n*scale)/2);for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))ctx.fillRect(margin+x*scale,margin+y*scale,scale,scale);canvas.hidden=false;return `${bytes} UTF-8バイト・誤り訂正M・余白4セル以上。使用前に読み取りを確認してください。`;}
function execute(){invalidate();try{const text=guardInput(input.value);const o=values();let msg='変換しました。元の入力はそのまま残っています。';switch(tool){case 'text-counter':{const counts=countText(text,o.limit);paintStats(counts);result=Object.entries(counts).filter(([,v])=>v!==null).map(([k,v])=>`${k}: ${v}`).join('\n');msg='集計しました。文字数の定義は下の説明をご確認ください。';break;}case 'width-converter':result=convertWidth(text,o);break;case 'whitespace-cleaner':result=cleanText(text,o);break;case 'duplicate-remover':{const d=dedupeLines(text,o);result=d.text;msg=`重複 ${d.removed.toLocaleString()} 行を削除しました。最初の行を保持しています。`;break;}case 'csv-tsv':{const from=o.from==='tsv'?'\t':',';const to=from===','?'\t':',';const data=parseDelimited(text,from);const risks=data.reduce((n,r)=>n+r.filter(formulaRisk).length,0);result=serializeDelimited(data,to,{safe:o.safe});rows=parseDelimited(result,to);tablePreview(rows);const uneven=new Set(data.map(r=>r.length)).size>1;msg=`${data.length.toLocaleString()}行を${to==='\t'?'TSV（タブ）':'CSV（カンマ）'}へ変換。${risks}セル${o.safe?'を式対策の対象にしました。':'に式の可能性があります。保護OFF。'}${uneven?' 行によって列数が異なります。':''}`;break;}case 'json-formatter':result=formatJSON(text,Number(o.indent));msg='JSONの構文は有効です。数値表記と重複キーを保持しました。';break;case 'url-codec':result=transformURL(text,o.mode,o.plus);break;case 'qr-generator':msg=renderQR(text,o.size);result=text;break;case 'pipeline':{const d=pipeline(text,o);result=d.text;msg=`選んだ手順で変換しました。重複 ${d.removed} 行を削除。`;break;}}
output.value=tool==='qr-generator'?'':result;valid=true;present('success');for(const b of document.querySelectorAll('[data-result]'))b.disabled=false;setStatus(msg);}catch(e){invalidate();present('error');setStatus(e.message,true);}}
$('#run').addEventListener('click',execute);input.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing){e.preventDefault();execute();}});input.addEventListener('input',invalidate);$('#options').addEventListener('change',invalidate);$('#options').addEventListener('input',e=>{if(e.target?.matches?.('input[type="number"][name]'))invalidate();});
$('#sample').addEventListener('click',()=>{input.value=JSON.parse(document.querySelector('#sample-data').textContent);invalidate();input.focus();});
$('#reset').addEventListener('click',()=>{input.value='';invalidate();setStatus('入力と結果を消去しました。保存済みの設定と端末へ保存したファイルは残ります。');input.focus();});
$('#copy').addEventListener('click', async () => {
  if (!valid) return;
  try {
    await navigator.clipboard.writeText(result);
    setStatus('結果をコピーしました。');
  } catch {
    if (!valid) return;
    const isQR = tool === 'qr-generator';
    const field = isQR ? input : output;
    field.focus();
    field.select();
    const label = isQR ? '入力したURLや文章' : '結果';
    setStatus(`自動コピーを利用できません。${label}を長押し、または Ctrl/Cmd+C でコピーしてください。`, true);
  }
});
function saveBlob(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.rel='noopener';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
$('#save')?.addEventListener('click',()=>{if(!valid)return;const o=values();let ext=tool==='json-formatter'?'json':tool==='csv-tsv'?(o.from==='csv'?'tsv':'csv'):'txt';const data=(o.bom?'\uFEFF':'')+result;saveBlob(new Blob([data],{type:'text/plain;charset=utf-8'}),`sugu-henkan.${ext}`);setStatus('保存を開始しました。ブラウザのダウンロード一覧をご確認ください。');});
$('#save-png')?.addEventListener('click',()=>{if(!valid)return;canvas.toBlob(blob=>{if(blob){saveBlob(blob,'sugu-henkan-qr.png');setStatus('PNG画像の保存を開始しました。');}else setStatus('画像を保存できませんでした。',true);},'image/png');});
$('#copy-image')?.addEventListener('click',async()=>{if(!valid)return;try{if(!globalThis.ClipboardItem)throw new Error();const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);setStatus('QRコード画像をコピーしました。');}catch{setStatus('このブラウザでは画像コピーを利用できません。「PNG保存」をお使いください。',true);}});
$('#tool-switch').addEventListener('change', event => {
  const select = event.target;
  const slug = select.value;
  if (slug && slug !== tool) {
    select.value = tool;
    location.href = '/' + slug + '/';
  }
});
$('#save-settings')?.addEventListener('click',()=>{try{localStorage.setItem('sugu-pipeline-v1',JSON.stringify(values()));setStatus('変換方法だけをこのブラウザへ保存しました。本文は保存していません。');}catch{setStatus('設定を保存できません。このブラウザの保存制限をご確認ください。',true);}});
$('#delete-settings')?.addEventListener('click',()=>{try{localStorage.removeItem('sugu-pipeline-v1');setStatus('保存した変換設定を削除しました。現在の画面設定はそのままです。');}catch{setStatus('設定を削除できませんでした。',true);}});
if(tool==='pipeline'){try{const saved=JSON.parse(localStorage.getItem('sugu-pipeline-v1'));if(saved)for(const el of document.querySelectorAll('#options input[type=checkbox]'))if(typeof saved[el.name]==='boolean')el.checked=saved[el.name];}catch{setStatus('保存した設定を読み込めませんでした。標準設定で利用できます。');}}
// bfcache restores must not unexpectedly resurrect the previous document's input.
window.addEventListener('pagehide',()=>{input.value='';invalidate();});
