/* Shared, client-side tools. No user information is sent to a server. */
const fr = document.documentElement.lang === 'fr';
const tr = (en, french) => fr ? french : en;
const groups = [
  {id:'paper',en:'Documents & paper',fr:'Documents et papier',goals:[['document-printing','Print or scan documents','Imprimer ou numériser des documents'],['lamination','Protect documents with lamination','Protéger des documents par plastification']]},
  {id:'apparel',en:'Clothing & textiles',fr:'Vêtements et textiles',goals:[['textile-printing','Printed logo or design (DTF)','Logo ou motif imprimé (DTF)'],['embroidery','Stitched logo or lettering','Logo ou texte brodé'],['sublimation','Sublimation on compatible polyester','Sublimation sur polyester compatible']]},
  {id:'advertising',en:'Advertising & graphics',fr:'Publicité et visuels',goals:[['banners-signage','Banners, signs or display graphics','Bâches, enseignes ou visuels'],['stickers-labels','Custom adhesive stickers or labels','Autocollants ou étiquettes'],['lamination','Protect large printed graphics','Protéger des impressions grand format']]},
  {id:'gifts',en:'Gifts & promotional objects',fr:'Cadeaux et objets promotionnels',goals:[['uv-dtf','Decals for smooth, hard surfaces','Décalcomanies pour surfaces dures et lisses'],['sublimation','Designs for compatible coated gifts','Motifs pour cadeaux avec revêtement compatible'],['badges-cards','Personalised badges','Badges personnalisés']]},
  {id:'identification',en:'Identification & office branding',fr:'Identification et marquage de bureau',goals:[['badges-cards','Badges or shaped PVC cards','Badges ou cartes PVC découpées'],['rubber-stamps','Custom company or office stamps','Tampons personnalisés d’entreprise ou de bureau'],['stickers-labels','Branding labels','Étiquettes de marque']]}
];
function fillSelect(sel, entries, blank) {
  sel.replaceChildren();
  if(blank != null){const o=document.createElement('option');o.value='';o.textContent=blank;sel.append(o);}
  entries.forEach(([value,label])=>{const o=document.createElement('option');o.value=String(value);o.textContent=label;sel.append(o);});
}
fillSelect($('finderProduct'),groups.map(g=>[g.id,fr?g.fr:g.en]),tr('Select a product type','Sélectionnez un type de produit'));
function updateGoals(){
  const group=groups.find(g=>g.id===$('finderProduct').value);
  fillSelect($('finderGoal'),group?group.goals.map(g=>[g[0],fr?g[2]:g[1]]):[],tr('Choose a requirement','Choisissez un besoin'));
  $('finderGoal').disabled=!group;
}
const finderInitial=$('finderResult').innerHTML;
function clearRecommendation(){$('finderResult').innerHTML=finderInitial;}
$('finderProduct').addEventListener('change',()=>{updateGoals();clearRecommendation();});
$('finderGoal').addEventListener('change',clearRecommendation);
$('finderQty').addEventListener('input',clearRecommendation);
$('finderNote').addEventListener('input',clearRecommendation);
updateGoals();
$('finderForm').addEventListener('submit',e=>{
  e.preventDefault();
  const group=groups.find(g=>g.id===$('finderProduct').value);
  if(!group?.goals.some(g=>g[0]===$('finderGoal').value))return;
  const service=findService($('finderGoal').value);
  const m=findMachine(service.imageMachine);
  const qty=$('finderQty').value, note=$('finderNote').value.trim();
  $('finderResult').innerHTML=`<div class="recommendation"><div class="recommendation-image machine-img">${photo(m)}</div><div><span class="match-label">${tr('Recommended service','Service recommandé')}</span><h3>${esc(service.name)}</h3><p>${esc(service.description)}</p><p class="small"><strong>${tr('Equipment:','Équipement :')}</strong> ${service.machines.map(id=>esc(findMachine(id).name)).join(' · ')}</p>${qty?`<p class="small"><strong>${tr('Requested quantity:','Quantité demandée :')}</strong> ${esc(qty)}</p>`:''}<p class="small">${esc(service.notes)}</p><div class="finder-actions"><a class="view" href="#service-${esc(service.id)}">${tr('Service details →','Détails du service →')}</a><button type="button" id="finderQuote" class="btn primary">${tr('Add to quote','Ajouter au devis')}</button></div></div></div>`;
  $('finderQuote').onclick=()=>window.addServiceToQuote(service.id,{product:note||$('finderGoal').selectedOptions[0].textContent,quantity:qty});
});

/* Equipment comparison */
const compareIds=['compare1','compare2','compare3'];
compareIds.forEach((id,i)=>fillSelect($(id),machines.map(m=>[m.id,m.name]),tr(i===2?'None':'Select equipment',i===2?'Aucun':'Sélectionnez un équipement')));
function renderCompare(){
  const chosen=compareIds.map(id=>$(id).value).filter(Boolean);
  compareIds.forEach(id=>{
    const others=compareIds.filter(x=>x!==id).map(x=>$(x).value).filter(Boolean);
    [...$(id).options].forEach(o=>{o.disabled=Boolean(o.value)&&others.includes(o.value)&&o.value!==$(id).value;});
  });
  const selected=[...new Set(chosen)].map(x=>findMachine(Number(x))).filter(Boolean);
  if(selected.length<2){$('compareResult').innerHTML=`<div class="compare-empty">${tr('Select at least two different machines to compare their capabilities.','Sélectionnez au moins deux équipements différents pour comparer leurs capacités.')}</div>`;return;}
  const rows=[
    [tr('Category','Catégorie'),m=>m.category],
    [tr('Main capability','Fonction principale'),m=>m.capability],
    [tr('Inventory quantity','Quantité inventoriée'),m=>String(m.quantity)],
    [tr('Common applications','Applications courantes'),m=>m.uses],
    [tr('Specifications to confirm','Spécifications à confirmer'),m=>m.notes],
    [tr('Related services','Services associés'),m=>services.filter(s=>s.machines.includes(m.id)).map(s=>s.name).join(' · ')]
  ];
  $('compareResult').innerHTML=`<div class="compare-scroll" tabindex="0" role="region" aria-label="${tr('Equipment comparison table','Tableau comparatif des équipements')}"><table class="compare-table"><caption class="sr-only">${tr('Comparison of selected equipment','Comparaison des équipements sélectionnés')}</caption><thead><tr><th scope="col">${tr('Equipment','Équipement')}</th>${selected.map(m=>`<th scope="col"><div class="machine-img compare-image">${photo(m)}</div><a href="#machine-${m.id}">${esc(m.name)} →</a></th>`).join('')}</tr></thead><tbody>${rows.map(([label,fn])=>`<tr><th scope="row">${esc(label)}</th>${selected.map(m=>`<td>${esc(fn(m))}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="service-note">${tr('Comparison uses the documented inventory and general capabilities. Exact technical specifications remain subject to confirmation.','La comparaison repose sur l’inventaire et les fonctions documentées. Les spécifications techniques exactes restent à confirmer.')}</p>`;
}
compareIds.forEach(id=>$(id).addEventListener('change',renderCompare));
$('resetCompare').onclick=()=>{compareIds.forEach(id=>$(id).value='');renderCompare();};
$('compare1').value='10';$('compare2').value='14';renderCompare();

/* Multi-service quote builder */
let lineCounter=0;
function quoteRows(){return [...$('quoteItems').querySelectorAll('.quote-line')];}
function invalidateDraft(){
  $('quoteOutput').hidden=true;
  $('copyQuote').textContent=tr('Copy request','Copier la demande');
  $('quoteNote').textContent=tr('No online submission is configured. Copy or download the prepared request to share it.','Aucun envoi en ligne n’est configuré. Copiez ou téléchargez la demande pour la transmettre.');
}
function updateQuoteCount(){
  const rows=quoteRows();
  $('quoteCount').textContent=fr?`${rows.length} service(s)`:`${rows.length} service item${rows.length===1?'':'s'}`;
  rows.forEach((r,i)=>{
    r.querySelector('.line-title').textContent=tr('Service','Service')+' '+(i+1);
    r.querySelector('.remove-line').disabled=rows.length===1;
  });
}
function addLine(id='',preset={}){
  const key=++lineCounter;
  const row=document.createElement('div');row.className='quote-line';row.dataset.line=String(key);
  row.innerHTML=`<div class="line-header"><strong class="line-title"></strong><button class="remove-line" type="button" aria-label="${tr('Remove this service','Supprimer ce service')}">${tr('Remove','Supprimer')}</button></div><label>${tr('Service','Service')}<select data-field="service" required></select></label><label>${tr('Product or job required','Produit ou prestation souhaitée')}<input data-field="product" required placeholder="${tr('e.g. branded polo shirts','Ex. polos personnalisés')}"></label><div class="formrow"><label>${tr('Quantity','Quantité')}<input data-field="quantity" type="number" min="1" step="1" required placeholder="${tr('e.g. 100','Ex. 100')}"></label><label>${tr('Dimensions / format','Dimensions / format')}<input data-field="dimensions" placeholder="A4, 30 × 40 cm"></label></div><label>${tr('Material (optional)','Matière (facultatif)')}<input data-field="material" placeholder="${tr('e.g. cotton, vinyl','Ex. coton, vinyle')}"></label>`;
  const select=row.querySelector('[data-field=service]');
  fillSelect(select,services.map(s=>[s.id,s.name]),tr('Select a service','Sélectionnez un service'));
  select.value=id;
  Object.entries(preset).forEach(([k,v])=>{const field=row.querySelector('[data-field='+k+']');if(field)field.value=v;});
  row.querySelector('.remove-line').onclick=()=>{if(quoteRows().length>1){row.remove();updateQuoteCount();invalidateDraft();}};
  $('quoteItems').append(row);
  updateQuoteCount();invalidateDraft();
  return row;
}
window.addServiceToQuote=function(id='',preset={}){
  const rows=quoteRows();
  const blank=rows.find(r=>[...r.querySelectorAll('[data-field]')].every(f=>!f.value));
  let row;
  if(blank){
    row=blank;row.querySelector('[data-field=service]').value=id;
    Object.entries(preset).forEach(([k,v])=>{const field=row.querySelector('[data-field='+k+']');if(field)field.value=v;});
  }else if(!id){row=rows.at(-1);}
  else{row=addLine(id,preset);}
  invalidateDraft();
  location.hash='quote';
  $('quote').scrollIntoView({behavior:'smooth'});
  row?.querySelector('[data-field=service]')?.focus({preventScroll:true});
};
$('addQuoteItem').onclick=()=>addLine().querySelector('[data-field=service]').focus();
$('quoteForm').addEventListener('input',invalidateDraft);
$('quoteForm').addEventListener('change',invalidateDraft);
$('quoteForm').addEventListener('submit',e=>{
  e.preventDefault();
  const form=new FormData(e.target);
  const label=(key,en,french)=>tr(en,french)+': '+(form.get(key)||tr('Not specified','Non précisé'));
  const lineLabel=(row,key,en,french)=>tr(en,french)+': '+(row.querySelector('[data-field='+key+']').value||tr('Not specified','Non précisé'));
  const blocks=quoteRows().map((row,i)=>{
    const s=findService(row.querySelector('[data-field=service]').value);
    return [tr('Service','Service')+' '+(i+1)+': '+s.name,lineLabel(row,'product','Product / job','Produit / prestation'),lineLabel(row,'quantity','Quantity','Quantité'),lineLabel(row,'dimensions','Dimensions / format','Dimensions / format'),lineLabel(row,'material','Material','Matière')].join('\n');
  });
  $('quoteText').value=[tr('MachinePilot — Quote Request','MachinePilot — Demande de devis'),[label('name','Name','Nom'),label('phone','Phone / WhatsApp','Téléphone / WhatsApp'),label('email','Email','E-mail')].join('\n'),...blocks,[label('deadline','Required date','Date souhaitée'),label('artwork','Artwork status','État du fichier graphique'),label('delivery','Collection / delivery','Retrait / livraison'),label('details','Additional instructions','Instructions complémentaires')].join('\n')].join('\n\n');
  $('quoteOutput').hidden=false;
  $('quoteNote').textContent=tr('Draft prepared. Copy or download it, then contact the company using confirmed contact details.','Brouillon préparé. Copiez-le ou téléchargez-le, puis contactez l’entreprise via ses coordonnées confirmées.');
});
$('copyQuote').onclick=async()=>{
  try{await navigator.clipboard.writeText($('quoteText').value);$('copyQuote').textContent=tr('Copied ✓','Copié ✓');}
  catch{$('quoteText').select();$('copyQuote').textContent=document.execCommand('copy')?tr('Copied ✓','Copié ✓'):tr('Select and copy the text','Sélectionnez et copiez le texte');}
};
$('downloadQuote').onclick=()=>{
  const url=URL.createObjectURL(new Blob([$('quoteText').value],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=fr?'MachinePilot-Demande-de-devis.txt':'MachinePilot-Quote-Request.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
addLine();
$('languageSwitch').addEventListener('click',e=>{
  e.preventDefault();
  const filled = [...$('quoteForm').querySelectorAll('input,select,textarea:not([readonly])')].some(f=>f.value.trim());
  if(filled && !window.confirm(tr('Switching language clears this unsaved quotation. Continue?','Le changement de langue efface cette demande de devis non enregistrée. Continuer ?')))return;
  location.href=(fr?'index.html':'index-fr.html')+location.hash;
});
