const groupHeading = /^(?:(?:UI\s*动效\s*[·｜：:]\s*|动效\s*)?延伸阅读|动效研究|研究与文章|研究文章|相关阅读|参考阅读)(?=$|[\s（(｜·：:])/u;
const oldTitle = /^延伸阅读\s+\d+\s*[.、]\s*/u;
const numberedTitle = /^\d+\s*[.、]\s*/u;
const heading = /^(#{1,6})\s+(.+?)\s*#*$/u;
const mdLink = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|https?:\/\/[^\s<>"“”。，；、）]+/gu;

function linksOf(raw) {
  const urls = new Map();
  for (const m of raw.matchAll(mdLink)) {
    try {
      const url = new URL((m[2] || m[0]).replace(/[.)\]，。；]+$/u, ''));
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) continue;
      if (!urls.has(url.href)) urls.set(url.href, {url: url.href, label: m[1] || ''});
    } catch {}
  }
  return [...urls.values()];
}
const plain = s => s.replace(mdLink, (_all, label) => label || '').replace(/[*`]+/gu, '').trim();
const inlineTitle = /^(?:[-*]\s+|\d+\.\s+)?(?:\*\*|\[(?!\[))/u;

function inlineEntry(raw, alternate = '') {
  const first = raw.split('\n')[0].replace(/^(?:[-*]\s+|\d+\.\s+)/u,'').trim();
  const title = alternate || (first.match(/^\*\*\[([^\]]+)\]/u) || first.match(/^\*\*(.+?)\*\*/u) || first.match(/^\[([^\]]+)\]/u))?.[1] || '';
  return makeEntry(title, raw);
}

function makeEntry(title, raw) {
  const links = linksOf(raw);
  if (!title.trim() || !links.length) return null;
  const cleanTitle = plain(title).replace(numberedTitle, '');
  const description = raw.split('\n').map(l => plain(l.replace(/^\s*[-*]\s+/u,''))).filter(l => l && !/^(?:(?:论文)?原文(?:与[^：:]+)?|全文|来源|作者日期索引|阅读原文)\s*[：:]?$/u.test(l)).join('\n').replace(/^\n+/u,'');
  return {title: cleanTitle, description, links};
}

function extractDay(day) {
  const entries = [];
  let active;
  const flush = () => {
    if (!active) return;
    if (active.title) {
      const e = makeEntry(active.title, active.lines.join('\n').trim());
      if (e) entries.push(e);
    } else {
      const lines = active.lines.join('\n').trim();
      const starts = lines.split('\n').reduce((a,l,i)=>{if (inlineTitle.test(l)) a.push(i);return a;},[]);
      if (active.topic && !/^(不计|动效研究|\d+\s*篇)/u.test(active.topic) && !active.hasChildren && starts.length <= 1) {
        const e = inlineEntry(lines, active.topic);
        if (e) entries.push(e);
      } else {
        const list=lines.split('\n');
        starts.forEach((index,i)=>{
          const e=inlineEntry(list.slice(index,starts[i+1] ?? list.length).join('\n').trim());
          if (e) entries.push(e);
        });
      }
    }
    active=null;
  };
  for (const line of (day.fullText||'').split(/\r?\n/u)) {
    const h = line.match(heading);
    if (!h) {if(active)active.lines.push(line);continue;}
    const level=h[1].length, title=h[2].trim();
    if (active && (oldTitle.test(title) || !groupHeading.test(title) && (level > active.level || level === active.level && numberedTitle.test(title)))) {
      const state={...active,hasChildren:true};
      state.level=active.level;
      active.hasChildren=true;
      flush();
      active={level:state.level,topic:state.topic,hasChildren:true,title:title.replace(oldTitle,'').replace(numberedTitle,''),lines:[]};
    } else {
      flush();
      if (groupHeading.test(title) && !oldTitle.test(title)) {
        const topic=title.match(/^[^｜：:]+[｜：:]\s*(.+)$/u)?.[1]||'';
        const focused=/^动效研究(?:\s*[｜：:]\s*\S)/u.test(title);
        active={level,topic,title:focused?topic:'',lines:[],hasChildren:false};
      }
    }
  }
  flush();
  const seen=new Set();
  return entries.filter(e=>{const key=e.links[0].url.replace(/\/$/u,'');if(seen.has(key))return false;seen.add(key);return true;});
}

export function researchEditions(data) {
  if (!Array.isArray(data?.days)) throw new TypeError('Archive days missing');
  return data.days.filter(d=>/^\d{4}-\d{2}-\d{2}$/u.test(d.date)).map(d=>({date:d.date,articles:extractDay(d)})).sort((a,b)=>b.date.localeCompare(a.date));
}
