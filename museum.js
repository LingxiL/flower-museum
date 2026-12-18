const main = document.querySelector('main');
const menu = document.querySelector('.menu');
const back = '<nav><a href="#wall">← 回到馆藏</a></nav>';
const labels = {
  botany: '别名、学名与科属', care: '花期与养护', meaning: '花语',
  beijing: '北京寻花', sources: '参考资料与出处'
};

function escapeText(value) {
  const chars = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'};
  return String(value ?? '').replace(/[&<>"']/g, char => chars[char]);
}

function image(path, alt) {
  if (!path) return '';
  const url = path.startsWith('/images/') ? path.slice(1) : path;
  return '<img src="' + escapeText(url) + '" alt="' + escapeText(alt) + '">';
}

function link(item, suffix = '') {
  return '<a href="#' + encodeURIComponent(item.key) + '">' + escapeText(item.title || item.name) + suffix + '</a>';
}

function paragraph(value) {
  return String(value ?? '').split(/\r?\n/)
    .filter(line => line.trim())
    .map(line => '<p>' + escapeText(line) + '</p>')
    .join('');
}

function figure(work, flower, inShow = false) {
  const caption = [work.title, work.date, work.place].filter(Boolean).join('　');
  const credit = inShow && flower ? '<a href="#' + encodeURIComponent(work.key) + '">' + escapeText(flower.name) + '</a><br>' : '';
  return '<figure>' + image(work.photo, work.title || flower?.name || '展览作品') +
    '<figcaption>' + credit + '<small>' + escapeText(caption) + '</small>' +
    paragraph(work.note) + '</figcaption></figure>';
}

function tile(flower) {
  const photo = flower.cover || flower.works[0]?.photo;
  const crop = !flower.cover && photo === '/images/flower-4.jpg';
  const content = photo ? image(photo, flower.name) : escapeText(flower.name);
  return '<a href="#' + encodeURIComponent(flower.key) + '"><span class="mat"><span class="' +
    (crop ? 'cut' : 'natural') + '">' + content + '</span></span><label>' +
    escapeText(flower.name) + '</label></a>';
}


function workName(f,w){return w.title || w.place || f.name}
function thumb(f,w){
  const n=String(f.works.indexOf(w)+1).padStart(2,'0');
  return `<a class="piece" href="#${encodeURIComponent(w.key)}">${image(w.photo,workName(f,w))}<span><i>${n}</i>${escapeText(workName(f,w))}</span></a>`;
}
function heading(f){
  return `<div class="flower-title"><h1>${escapeText(f.name)}</h1>${f.englishName?`<div class="english" lang="en">${escapeText(f.englishName)}</div>`:''}</div>`;
}
function archiveLinks(f,shows){
  const notes=Object.entries(labels).map(([k,label])=>f[k]?`<h2>${label}</h2>${paragraph(f[k])}`:'').join('')+
    (f.observations||[]).filter(o=>o.text).map(o=>`<h2>${escapeText(o.place||'地方观察')}</h2>${paragraph(o.text)}`).join('');
  const related=shows.filter(s=>f.works.some(w=>[w.photo,...(w.photos||[])].some(p=>s.photos.includes(p))));
  return `    ${notes?`<details class="botany"><summary>植物档案</summary>${notes}</details>`:''}
    ${related.map(s=>link(s,' · 特展')).join('')}`;
}
function room(f,shows){
  const tiles=f.works.map(w=>thumb(f,w)).join('');
  return `<section class="room">${back}<div class="hang ${f.works.length===1?'solo':f.layout==='offset'?'offset':''}">${heading(f)}${tiles||image(f.cover,f.name)}</div>
    ${archiveLinks(f,shows)}</section>`;
}
function artwork(f,w,shows){
  const single=f.works.length===1;
  const backLink=single ? '<a href="#wall">← 回到馆藏</a>' :
    `<a href="#${encodeURIComponent(f.key)}">← ${escapeText(f.name)}展厅</a>`;
  const i=f.works.indexOf(w), next=f.works[i+1],prev=f.works[i-1];
  const caption=[w.date,w.place].filter(Boolean).map(escapeText).join('　');
  const pics=[w.photo,...(w.photos||[])].map((src,n)=>`<figure>${image(src,workName(f,w))}${!n&&caption?`<figcaption><small>${caption}</small></figcaption>`:''}</figure>`).join('');
  const index=f.works.length>1?`<details class="work-index"><summary><span class="current">${escapeText(workName(f,w))}</span>${i+1} / ${f.works.length}　全部作品</summary><div>${f.works.map(item=>thumb(f,item)).join('')}</div></details>`:'';
  const pager=(item,s)=>item?`<a href="#${encodeURIComponent(item.key)}">${s}　${escapeText(workName(f,item))}</a>`:'<span></span>';

  const featured=w.layout==='feature' && w.photos?.length;
  const title=(featured && (!single || w.title)) || w.subtitle
    ? `<div class="flower-title"><h1>${escapeText(workName(f,w))}</h1>${w.subtitle?`<div class="english" lang="${escapeText(w.language||'und')}">${escapeText(w.subtitle)}</div>`:''}</div>`
    : heading(f);
  const text=paragraph(w.note)+(w.writtenAt?`<div class="colophon" aria-label="写作时间">${escapeText(w.writtenAt)}</div>`:'');
  const series=featured && w.photos.length>=2;
  const short=series && w.note?.trim() && w.note.length<=160 && w.note.split('\n').filter(Boolean).length<=4;
  const story=text ? `<div class="story-body">${text}</div>` : '';
  const content=series
    ? `<article class="duo series"><div class="opening">${title}${short?story:''}</div>${pics}${short?'':story}</article>`
    : featured
    ? `<article class="duo">${title}${pics}${text?`<div class="story-body">${text}</div>`:''}</article>`
    : `<article class="spread${w.note?.trim()?' with-story':''}"><div class="plates">${pics}</div><div class="reading">${title}<div class="story-body">${text}</div></div></article>`;
  return `<section class="archive"><nav class="workbar">${backLink}${index}</nav>
  ${content}${single?archiveLinks(f,shows):''}${index?`<div class="pager">${pager(prev,'上一篇')}${pager(next,'下一篇')}</div>`:''}</section>`;
}

function start(entrance, catalog, exhibitions, about) {
  const flowers = catalog.flowers || [];
  const shows = exhibitions.shows || [];
  const works = new Map(), pages = new Map();
  const keys = new Set();
  function assignKey(item, base) {
    let key = base;
    let number = 1;
    while (keys.has(key)) key = base + '-' + (++number);
    item.key = key;
    keys.add(key);
  }
  for (const flower of flowers) {
    assignKey(flower, flower.id || 'flower-' + flower.name);
    flower.works ||= [];
    if (!flower.works.length && flower.cover) flower.works.push({photo:flower.cover,note:flower.story,writtenAt:flower.writtenAt});
    for (const work of flower.works) {
      assignKey(work, flower.key + '/' + (work.id || work.photo.split('/').pop()));
      pages.set(work.key,{work,flower});
      for (const photo of [work.photo,...(work.photos||[])]) works.set(photo,{work,flower});
    }
  }
  for (const show of shows) {
    assignKey(show, show.id || 'show-' + show.title);
    show.photos ||= [];
  }
  menu.querySelector('nav').innerHTML = '<a href="#home">序厅</a><a href="#wall">馆藏</a>' +
    shows.map(show => link(show, ' · 特展')).join('') + '<a href="#about">关于我们</a>';
  menu.onclick = event => { if (event.target.closest('a')) menu.open = false; };
  function render() {
    let route = location.hash.slice(1);
    try { route = decodeURIComponent(route); } catch { route = 'home'; }
    const flower = flowers.find(item => item.key === route);
    const show = shows.find(item => item.key === route);
    document.title = entrance.title;
    const entry = pages.get(route);
    if (entry) {
      document.title = workName(entry.flower,entry.work) + ' · ' + entrance.title;
      main.innerHTML = artwork(entry.flower,entry.work,shows);
    } else if (flower) {
      document.title = flower.name + ' · ' + entrance.title;
      main.innerHTML = flower.works.length===1 ? artwork(flower,flower.works[0],shows) : room(flower,shows);
    } else if (show) {
      const pictures = show.photos.map(path => {
        const entry = works.get(path);
        return figure({...entry?.work,photo:path,note:''}, entry?.flower, true);
      });
      main.innerHTML = '<section>' + back + '<h1>' + escapeText(show.title) + '</h1><small>' +
        escapeText(show.period) + '</small>' + paragraph(show.intro) + pictures.join('') + back + '</section>';
    } else if (route === 'about') {
      main.innerHTML = '<section>' + back + '<h1>' + escapeText(about.title) + '</h1>' + paragraph(about.text) + '</section>';
    } else {
      main.innerHTML = '<header><div class="folio">' + image(entrance.cover, entrance.alt) +
        '<div class="titlepanel"><h1>' + escapeText(entrance.title) + '</h1></div></div></header>' +
        '<section id="gallery">' + shows.map(item => '<div class="trip">' + link(item, '　↗') + '</div>').join('') +
        '<h2>花的馆藏</h2><div class="wall">' + flowers.map(tile).join('') + '</div></section>';
      installSweep();
    }
    if (route === 'wall') document.querySelector('#gallery').scrollIntoView();
    else window.scrollTo(0, 0);
  }
  addEventListener('hashchange', render);
  render();
}

async function readData(path) {
  const response = await fetch(path + '.json', {cache:'no-cache'});
  if (!response.ok) throw new Error(path);
  return response.json();
}
Promise.all(['entrance','flowers/catalog','exhibitions/catalog','about'].map(readData))
  .then(data => start(...data))
  .catch(error => {
    console.error(error);
    main.innerHTML = '<section>馆藏暂时无法加载。<button onclick="location.reload()">重新打开</button></section>';
  });

main.addEventListener('click',event=>{
  const img=event.target.closest('.duo figure img');
  if(!img)return;
  const box=document.createElement('dialog');
  box.className='zoom';
  box.append(img.cloneNode());
  box.title='点击关闭';
  box.onclick=()=>box.close();
  box.onclose=()=>box.remove();
  document.body.append(box);
  box.showModal();
});
