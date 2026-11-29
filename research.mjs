import {researchEditions} from './research-data.mjs?v=1';

const search = document.querySelector('#readingSearch');
const date = document.querySelector('#readingDate');
const list = document.querySelector('#readingList');
const status = document.querySelector('#readingStatus');
const node = (tag, text='', className='') => {
  const e=document.createElement(tag);
  if (text) e.textContent=text;
  if (className) e.className=className;
  return e;
};
let days=[];

function renderArticle(record) {
  const article=node('article','','reading-item');
  article.append(node('h4',record.title));
  const description=record.description.trim(); // normalize only surrounding spacing
  const cleaned=description.startsWith(record.title) ? description.slice(record.title.length).replace(/^[｜：:，。\s]+/u,'') : description;
  const chunks=Array.from(cleaned);
  const limit=190;
  if (cleaned) article.append(node('p',chunks.length>limit?chunks.slice(0,limit).join('')+'…':cleaned));
  if (chunks.length>limit) {
    const more=node('details');more.append(node('summary','展开阅读笔记'),node('p',cleaned));article.append(more);
  }
  const links=node('div','','reading-links');
  record.links.forEach(({url,label},i)=>{
    const a=node('a',i===0?'读原文 ↗':(label||'相关来源 '+(i+1))+' ↗',i===0?'primary':'');
    a.href=url;a.target='_blank';a.rel='noopener noreferrer';
    if (!i) a.setAttribute('aria-label','阅读原文：'+record.title+'（新窗口）');
    links.append(a);
  });
  article.append(links);
  return article;
}

function paint(){
  const keys=search.value.trim().toLocaleLowerCase().split(/\s+/u).filter(Boolean);
  const found=days.filter(d=>!date.value||d.date===date.value).map(d=>({...d,articles:d.articles.filter(a=>{
    const hay=(a.title+' '+a.description+' '+a.links.map(l=>l.label+' '+l.url).join(' ')).toLocaleLowerCase();
    return keys.every(k=>hay.includes(k));
  })})).filter(d=>d.articles.length);
  const count=found.reduce((n,d)=>n+d.articles.length,0);
  status.textContent=count ? '显示 '+count+' 条 · '+found.length+' 个收录日期' : keys.length ? '没有找到匹配的文章。可以换个关键词或日期。' : date.value ? '这天没有单独归档的延伸阅读。' : '暂时没有已归档的延伸阅读。';
  const fragment=document.createDocumentFragment();
  for (const d of found) {
    const group=node('section','','reading-day');
    const h=node('h3');const time=node('time',d.date);time.dateTime=d.date;
    h.append(time,node('span',d.articles.length+' 条阅读'));group.append(h);
    const stack=node('div','','reading-stack');stack.append(...d.articles.map(renderArticle));
    group.append(stack);fragment.append(group);
  }
  list.replaceChildren(fragment);
}

try{
  const response=await fetch('./data.json',{cache:'no-cache',signal:AbortSignal.timeout(15000)});
  if(!response.ok) throw Error(String(response.status));
  days=researchEditions(await response.json());
  const active=days.filter(d=>d.articles.length);
  document.querySelector('#readingCount').textContent=String(active.reduce((n,d)=>n+d.articles.length,0));
  document.querySelector('#readingDays').textContent=String(active.length);
  for(const d of days){
    const option=node('option',d.date+(d.articles.length?' · '+d.articles.length+' 条':' · 无单独阅读'));option.value=d.date;date.append(option);
  }
  const url=new URL(location.href);
  const initial=url.searchParams.get('date');
  if(days.some(d=>d.date===initial)) date.value=initial;
  search.addEventListener('input',paint);
  date.addEventListener('change',()=>{
    const u=new URL(location.href);
    if(date.value)u.searchParams.set('date',date.value);else u.searchParams.delete('date');
    history.replaceState(null,'',u);
    paint();
  });
  paint();
}catch{
  status.textContent='暂时没能加载文章。请稍后刷新页面再试。';
}
