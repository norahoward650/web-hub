const $ = selector => document.querySelector(selector);
const menu = $('#menu'), drawer = $('#drawer');
function toggleMenu(open) {
  drawer.hidden = !open;
  menu.setAttribute('aria-expanded', open);
}
menu.onclick = () => toggleMenu(drawer.hidden);
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !drawer.hidden) {
    toggleMenu(false);
    menu.focus();
  }
});
function pair(selector, action) {
  document.querySelectorAll(selector+' button').forEach((button,i) => {
    button.onclick = () => action(i ? 1 : -1);
  });
}
pair('.ticker', step => {
  const list = $('.topics');
  if (step > 0) list.append(list.firstElementChild);
  else list.prepend(list.lastElementChild);
});
const groups = {
  Legumes: [['Navy beans',9.6],['Lentils',7.8],['Black beans',7.5],['Chickpeas',6.3]],
  Fruit: [['Raspberries',4],['Blackberries',3.8],['Kiwi',2.7],['Blueberries',1.8]],
  Grains: [['Bulgur',4.1],['Spelt',3.8],['Teff',3.6],['Barley',3]]
};
const foods = Object.entries(groups).flatMap(([group,items]) => items.map(([name,value]) => ({group,name,value})));
if ($('.slider')) {
  const lead = $('.slider .story');
  const slides = [lead,...document.querySelectorAll('.latest .story')].map(a=>a.cloneNode(true));
  let index = 0;
  lead.setAttribute('aria-live','polite');
  pair('.controls', step => {
    index = (index + step + slides.length) % slides.length;
    lead.href = slides[index].href;
    lead.innerHTML = slides[index].innerHTML.replaceAll('h3>', 'h1>');
  });
  const tabs = document.querySelectorAll('.tabs button');
  tabs.forEach(tab => tab.onclick = () => {
    tabs.forEach(t => t.setAttribute('aria-pressed', t === tab));
    const items = groups[tab.textContent];
    $('.charttitle').firstChild.textContent = tab.textContent === 'Fruit' ? 'Fiber per ½ cup · fresh' : 'Fiber per ½ cup · cooked';
    const label = items.map(([n,v])=>n+' '+v+' grams').join(', ');
    $('#plot').innerHTML = `<svg viewBox="0 0 400 166" role="img" aria-label="${label}">
      <path d="M0 33H400M0 68H400M0 103H400M0 138H400" stroke="#bfd7e5" stroke-dasharray="3 3"/>
      ${items.map(([name,value],i) => {
        const height = value * 11.6;
        return `<g transform="translate(${50+100*i} 138)" text-anchor="middle" fill="#073858">
          <rect x="-28" y="-${height}" width="56" height="${height}" rx="3" fill="${['#003d70','#007bbd','#28a9d0','#80ccdf'][i]}"/>
          <text y="-${height+7}" font-size="15" font-weight="bold">${value.toFixed(1)}g</text><text y="20" font-size="14">${name}</text></g>`;
      }).join('')}</svg>`;
  });
  tabs[0].click();
}
if ($('#query')) {
  const filter = () => {
    const term = $('#query').value.toLowerCase().trim();
    const matches = foods.filter(f => (f.name+' '+f.group).toLowerCase().includes(term));
    $('#count').textContent = matches.length ? matches.length+' of 12 foods · Fiber per ½ cup' : 'No matches. Try fruit, grains or legumes.';
    $('#results').innerHTML = matches.map(f=>`<div>${f.name}<b>${f.value.toFixed(1)} g</b></div>`).join('');
  };
  $('#query').oninput = filter;
  filter();
}
if ($('#rows')) {
  const rows = $('#rows');
  function update() {
    let total = 0;
    for (const row of rows.children) {
      total += foods[row.querySelector('select').selectedIndex].value * Number(row.querySelector('input').value);
      row.querySelector('button').disabled = rows.children.length === 1;
    }
    $('output').value = $('form').matches(':invalid') ? 'Check portions' : total.toFixed(1)+' g';
  }
  function add(i) {
    const row = document.createElement('div');
    row.innerHTML = `<select aria-label="Food">${foods.map(f=>'<option>'+f.name+'</option>').join('')}</select>
      <input type="number" aria-label="Number of half cups" value="1" min="0" max="100" step="any" required> × ½ cup
      <button type="button" aria-label="Remove food">×</button>`;
    row.querySelector('select').selectedIndex = i;
    row.querySelector('button').onclick = () => { row.remove(); update(); };
    rows.append(row);
    update();
  }
  function reset() { rows.replaceChildren(); add(1); add(11); }
  $('form').oninput = update;
  $('form').onsubmit = e => e.preventDefault();
  $('form').onreset = e => { e.preventDefault(); reset(); };
  $('.add').onclick = () => add(0);
  reset();
}
document.querySelectorAll('details').forEach(item => item.ontoggle = () => {
  if (item.open) document.querySelectorAll('details[open]').forEach(other => {
    if (item !== other) other.open = false;
  });
});
function activeLink() {
  const page = location.pathname.split('/').pop() || 'index.html';
  const fragment = page === 'explore.html' && ['#gut','#nutrition','#microbiome','#recipes'].includes(location.hash) ? location.hash : '';
  document.querySelectorAll('nav a').forEach(a => {
    const current = a.getAttribute('href') === './'+page+fragment;
    a.classList.toggle('active', current);
    if (current) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
}
activeLink();
window.addEventListener('hashchange', activeLink);
