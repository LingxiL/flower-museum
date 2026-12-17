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
  const credit = inShow && flower ? link(flower) + '<br>' : '';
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

function start(entrance, catalog, exhibitions, about) {
  const flowers = catalog.flowers || [];
  const shows = exhibitions.shows || [];
  const works = new Map();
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
    for (const work of flower.works) works.set(work.photo, {work, flower});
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
    if (flower) {
      const details = Object.entries(labels).map(([key, label]) => flower[key] ?
        '<h2>' + label + '</h2>' + paragraph(flower[key]) : '').join('');
      const related = shows.filter(exhibit => flower.works.some(work => exhibit.photos.includes(work.photo)));
      const english = flower.englishName?.trim();
      const date = String(flower.writtenAt ?? '').trim();
      const pictures = flower.works.length
        ? flower.works.map(work => figure(work, flower)).join('')
        : image(flower.cover, flower.name);
      main.innerHTML = '<section class="archive">' + back +
        '<article class="spread' + (pictures && flower.story?.trim() ? ' with-story' : '') + '">' +
        (pictures ? '<div class="plates">' + pictures + '</div>' : '') +
        '<div class="reading"><div class="flower-title"><h1>' + escapeText(flower.name) + '</h1>' +
        (english ? '<div lang="en" class="english">' + escapeText(english) + '</div>' : '') +
        '</div><div class="story-body">' + paragraph(flower.story) +
        (date ? '<div class="colophon" aria-label="写作时间">' + escapeText(date) + '</div>' : '') +
        details + related.map(item => link(item, ' · 特展')).join('') +
        '</div></div></article></section>';
    } else if (show) {
      const pictures = show.photos.map(path => {
        const entry = works.get(path);
        return figure(entry?.work || {photo:path}, entry?.flower, true);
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
