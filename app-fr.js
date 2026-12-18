const $ = id => document.getElementById(id);
const machines = window.MACHINES;
const services = window.SERVICES;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const findMachine = id => machines.find(m => m.id === id);
const findService = id => services.find(s => s.id === id);
function options(element, values) {
  values.forEach(value => { const o = document.createElement('option'); o.value = value; o.textContent = value; element.append(o); });
}
options($('category'), [...new Set(machines.map(m => m.category))].sort());
options($('serviceCategory'), [...new Set(services.map(s => s.category))]);

function photo(m) {
  return m.image ? `<img loading="lazy" src="${esc(m.image)}" alt="${esc(m.name)}">${m.imageNote ? `<span class="image-disclaimer">${esc(m.imageNote)}</span>` : ''}` : '<div class="placeholder">Photo non fournie</div>';
}
function renderMachines() {
  const q = $('search').value.trim().toLowerCase(), c = $('category').value;
  const list = machines.filter(m => (!c || m.category === c) && [m.name,m.category,m.capability,m.description].join(' ').toLowerCase().includes(q));
  $('count').textContent = `${list.length} sur ${machines.length} équipements`;
  $('empty').hidden = list.length > 0;
  $('cards').innerHTML = list.map(m => `<article class="machine-card"><div class="machine-img">${photo(m)}</div><div class="machine-body"><span class="tag">${esc(m.category)}</span><h3>${esc(m.name)}</h3><p>${esc(m.description)}</p><div class="machine-foot"><small>Qté : ${m.quantity}</small><a class="view" href="#machine-${m.id}">Voir les détails →</a></div></div></article>`).join('');
}
function renderServices() {
  const q = $('serviceSearch').value.trim().toLowerCase(), c = $('serviceCategory').value;
  const list = services.filter(s => (!c || s.category === c) && [s.name, s.category, s.description, ...s.examples].join(' ').toLowerCase().includes(q));
  $('serviceCount').textContent = `${list.length} sur ${services.length} services`;
  $('serviceEmpty').hidden = list.length > 0;
  $('serviceGrid').innerHTML = list.map(s => `<article class="service"><div class="service-image machine-img">${photo(findMachine(s.imageMachine))}</div><div class="service-body"><span class="tag">${esc(s.category)}</span><h3>${esc(s.name)}</h3><p>${esc(s.description)}</p><ul class="service-examples">${s.examples.map(item=>`<li>${esc(item)}</li>`).join('')}</ul><div class="service-actions"><a class="view service-link" href="#service-${esc(s.id)}">Détails du service →</a><button type="button" class="btn primary service-quote" data-quote="${esc(s.id)}">Demander un devis</button></div></div></article>`).join('');
}
$('search').addEventListener('input', renderMachines);
$('category').addEventListener('change', renderMachines);
$('serviceSearch').addEventListener('input', renderServices);
$('serviceCategory').addEventListener('change', renderServices);
let previousFocus = null;
let modalOrigin = '#services';
function showDetail(markup, origin) {
  if ($('modal').hidden) { previousFocus = document.activeElement; modalOrigin = origin; }
  $('detail').innerHTML = markup;
  $('modal').hidden = false;
  document.body.style.overflow = 'hidden';
  $('close').focus({preventScroll:true});
  document.querySelector('.dialog').scrollTop = 0;
}
function hideDetail(restoreFocus=true) {
  if ($('modal').hidden) return;
  $('modal').hidden = true;
  document.body.style.overflow = '';
  if (restoreFocus && previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
}
function closeDetail() {
  hideDetail();
  history.replaceState(null,'',modalOrigin);
}
function serviceLinks(m) {
  return services.filter(s=>s.machines.includes(m.id)).map(s=>`<a class="related-link" href="#service-${esc(s.id)}">${esc(s.name)} <span>→</span></a>`).join('');
}
function openMachine(id) {
  const m = findMachine(id); if(!m) return;
  const matching = services.filter(s=>s.machines.includes(m.id));
  showDetail(`<div class="detail detail-grid"><div><div class="machine-img detail-image" id="detailPhoto">${photo(m)}</div>${m.images.length>1?`<div class="thumbs">${m.images.map((src,i)=>`<button data-img="${esc(src)}" aria-label="Voir la photo ${i+1}"><img src="${esc(src)}" alt="${esc(m.name)} autre vue"></button>`).join('')}</div>`:''}</div><div><span class="tag">${esc(m.category)}</span><h2 id="detailTitle">${esc(m.name)}</h2><p>${esc(m.description)}</p><div class="explain"><h3>À quoi sert cette machine ?</h3><p>${esc(m.what)}</p><h3>Comment fonctionne-t-elle ?</h3><p>${esc(m.how)}</p><h3>Usages courants</h3><p>${esc(m.uses)}</p><h3>Points importants</h3><p>${esc(m.notes)}</p></div><div class="facts"><div class="fact"><span>Fonction principale</span><strong>${esc(m.capability)}</strong></div><div class="fact"><span>Quantité inventoriée</span><strong>${m.quantity}</strong></div><div class="fact"><span>Emplacement</span><strong>Non précisé</strong></div><div class="fact"><span>Spécifications techniques</span><strong>Dans l’attente de données vérifiées</strong></div></div><h3 class="related-title">Services utilisant ces équipements</h3><div class="related-list">${serviceLinks(m)}</div><p class="detail-note">Les principes de fonctionnement sont des explications générales. Les spécifications exactes restent à confirmer.</p><button class="btn primary" data-quote="${matching.length === 1 ? esc(matching[0].id) : ''}">Demander un devis ↗</button></div></div>`, '#machines');
  $('detail').querySelectorAll('[data-img]').forEach(b=>b.onclick=()=>{$('detailPhoto').innerHTML=`<img src="${esc(b.dataset.img)}" alt="${esc(m.name)}">`});
}
function openService(id) {
  const s = findService(id); if(!s) return;
  const main = findMachine(s.imageMachine);
  showDetail(`<div class="detail detail-grid"><div><div class="machine-img detail-image">${photo(main)}</div><p class="detail-note">Équipement utilisé pour ce service : ${esc(main.name)}</p><h3 class="related-title">Équipements associés</h3><div class="related-list">${s.machines.map(id=>{const m=findMachine(id);return `<a class="related-link" href="#machine-${m.id}">${esc(m.name)} <span>→</span></a>`}).join('')}</div></div><div><span class="tag">${esc(s.category)}</span><h2 id="detailTitle">${esc(s.name)}</h2><p>${esc(s.description)}</p><div class="explain"><h3>Que pouvez-vous demander ?</h3><ul class="detail-examples">${s.examples.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><h3>Informations à préparer pour un devis</h3><p>${esc(s.requirements)}</p><h3>Disponibilité et spécifications</h3><p>${esc(s.notes)}</p></div><button class="btn primary" data-quote="${esc(s.id)}">Demander un devis ↗</button></div></div>`, '#services');
}
function route() {
  const hash = location.hash;
  if(hash.startsWith('#machine-')) { const id=Number(hash.slice(9)); if(findMachine(id)) {openMachine(id);return;} }
  if(hash.startsWith('#service-')) {const id=hash.slice(9);if(findService(id)){openService(id);return;}}
  hideDetail(false);
}
function quoteFor(id) {
  hideDetail(false);
  window.addServiceToQuote(id);
}
document.addEventListener('click', e=>{const b=e.target.closest('[data-quote]');if(b){quoteFor(b.dataset.quote);}});
$('close').onclick=closeDetail;
$('shade').onclick=closeDetail;
document.addEventListener('keydown',e=>{
  if($('modal').hidden)return;
  if(e.key==='Escape')closeDetail();
  if(e.key==='Tab'){
    const items=[...$('modal').querySelectorAll('button:not([disabled]),a[href],input,select,textarea')];
    if(e.shiftKey && document.activeElement===items[0]){e.preventDefault();items.at(-1)?.focus();}
    else if(!e.shiftKey && document.activeElement===items.at(-1)){e.preventDefault();items[0]?.focus();}
  }
});
window.addEventListener('hashchange', route);
$('year').textContent = new Date().getFullYear();
$('menu').onclick=()=>{const n=$('nav');n.classList.toggle('open');$('menu').setAttribute('aria-expanded',n.classList.contains('open'))};
$('nav').addEventListener('click',()=>{$('nav').classList.remove('open');$('menu').setAttribute('aria-expanded','false')});
renderMachines();renderServices();route();
