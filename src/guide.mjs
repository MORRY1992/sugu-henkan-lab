const search=document.querySelector('#tool-search');
if(search){
 const cards=[...document.querySelectorAll('[data-search]')];
 const filters=[...document.querySelectorAll('[data-filter]')];
 let category='all';
 function update(){
  const q=search.value.trim().toLocaleLowerCase('ja');let n=0;
  for(const card of cards){const data=card.dataset.search;const inCategory=category==='all'||card.dataset.category===category;const hit=inCategory&&data.toLocaleLowerCase('ja').includes(q);card.hidden=!hit;if(hit)n++;}
  document.querySelector('#search-result').textContent=q||category!=='all'?`${n}件のツールが見つかりました。`:'';
  document.querySelector('#search-empty').hidden=n!==0;
  for(const button of filters){const active=button.dataset.filter===category;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));}
 }
 search.addEventListener('input',update);
 for(const button of filters)button.addEventListener('click',()=>{category=button.dataset.filter;update();});
 for (const link of document.querySelectorAll('[data-intent]')) {
  link.addEventListener('click', () => {
   category = link.dataset.intent;
   search.value = '';
   update();
   filters.find(button => button.dataset.filter === category)?.focus({preventScroll:true});
  });
 }
 document.querySelector('#clear-search').addEventListener('click',()=>{search.value='';category='all';update();search.focus();});
}

const copyExample = document.querySelector('#quote-copy-tsv');
if (copyExample) {
  const example = document.querySelector('#quote-tsv-example');
  const status = document.querySelector('#quote-copy-status');
  copyExample.hidden = false;
  copyExample.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(example.value);
      status.textContent = '明細見本をコピーしました。見積書の貼り付け欄で貼り付けてください。';
    } catch {
      example.focus();
      example.select();
      status.textContent = '自動コピーを利用できません。明細見本を長押し、または Ctrl/Cmd+C でコピーしてください。';
    }
  });
}
