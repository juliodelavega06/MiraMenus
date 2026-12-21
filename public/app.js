// Mes menus : l'application utilise Netlify Blobs en ligne et localStorage hors Netlify.
const $ = s => document.querySelector(s);
const dayNames=['Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche','Lundi'];
const escapeHtml = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id = () => globalThis.crypto?.randomUUID?.() ?? String(Date.now()+Math.random());
const toISO = d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fromISO = s => new Date(s+'T12:00:00');
const tuesday = d=>{const n=new Date(d);n.setHours(12,0,0,0);n.setDate(n.getDate()-(n.getDay()+5)%7);return n};
const addDays=(d,n)=>{let t=new Date(d);t.setDate(t.getDate()+n);return t};
const fmt=d=>d.toLocaleDateString('fr-FR',{day:'numeric',month:'long'});
const seasonOf = date => {const m=date.getMonth()+1;return [12,1,2].includes(m)?'hiver':[3,4,5].includes(m)?'printemps':[6,7,8].includes(m)?'été':'automne'};
const initialWeek=()=>toISO(tuesday(new Date()));
const defaults={people:4,maxPrep:35,maxCook:90,limitMeat:5,limitFish:3,noDoubleMeat:true,preferSeason:true,avoidRepeatWeeks:3,active:Array.from({length:7},(_,i)=>[i>=4&&i<=5,true]),leftovers:false,pinnedMeals:{},simpleFoods:{proteins:[],sides:[]}};
function seed(){const raw=[
['Poulet rôti et pommes de terre','🍗','viande','automne,hiver,printemps',15,55,'poulet:1.2:kg|pommes de terre:1.2:kg|oignon:2:pièce|huile d’olive:3:c. à soupe'],
['Saumon, riz et brocolis','🐟','poisson','toute',15,20,'saumon:600:g|riz:280:g|brocoli:600:g|citron:1:pièce'],
['Quiche aux poireaux','🥧','végétarien','automne,hiver,printemps',25,35,'poireau:3:pièce|pâte brisée:1:pièce|œuf:3:pièce|crème fraîche:20:cl|emmental:100:g'],
['Spaghettis bolognaise','🍝','viande','toute',20,35,'spaghettis:400:g|bœuf haché:500:g|tomates concassées:400:g|oignon:1:pièce'],
['Curry de pois chiches et légumes','🍛','végétarien','automne,hiver,printemps',20,25,'pois chiches:500:g|carotte:400:g|lait de coco:40:cl|riz:300:g'],
['Cabillaud et purée maison','🐟','poisson','automne,hiver,printemps',20,25,'cabillaud:600:g|pommes de terre:1:kg|lait:20:cl|beurre:30:g'],
['Gratin de courgettes','🥒','végétarien','été,printemps',20,40,'courgette:800:g|œuf:3:pièce|crème fraîche:20:cl|emmental:120:g'],
['Pizza maison aux légumes','🍕','végétarien','toute',20,20,'pâte à pizza:2:pièce|mozzarella:250:g|coulis de tomate:200:g|champignon:250:g'],
['Salade de lentilles et feta','🥗','végétarien','toute',15,20,'lentilles:300:g|feta:160:g|tomate:300:g|oignon rouge:1:pièce'],
['Omelette aux champignons','🍳','végétarien','automne,hiver,printemps',15,12,'œuf:8:pièce|champignon:350:g|salade verte:1:pièce'],
['Poulet basquaise','🍲','viande','été,automne',25,40,'poulet:800:g|poivron:3:pièce|tomate:600:g|riz:300:g'],
['Soupe de potimarron et tartines','🥣','végétarien','automne,hiver',20,30,'potimarron:1:kg|pomme de terre:300:g|pain:1:pièce|fromage de chèvre:150:g'],
['Chili sin carne','🫘','végétarien','toute',20,30,'haricots rouges:500:g|maïs:200:g|tomates concassées:400:g|riz:280:g'],
['Poisson en papillote','🐠','poisson','printemps,été',15,25,'filet de poisson blanc:650:g|courgette:400:g|citron:1:pièce|semoule:280:g'],
['Ratatouille et semoule','🍆','végétarien','été',30,40,'aubergine:2:pièce|courgette:3:pièce|poivron:2:pièce|tomate:500:g|semoule:300:g'],
['Salade grecque et pain grillé','🥬','végétarien','été',15,0,'tomate:500:g|concombre:1:pièce|feta:200:g|olive noire:100:g|pain:1:pièce'],
['Risotto aux champignons','🍄','végétarien','automne,hiver',20,30,'riz arborio:320:g|champignon:400:g|parmesan:90:g|oignon:1:pièce'],
['Hachis parmentier','🥔','viande','automne,hiver',25,40,'bœuf haché:550:g|pomme de terre:1:kg|lait:20:cl|oignon:1:pièce'],
['Tarte tomate et mozzarella','🍅','végétarien','été',15,30,'tomate:600:g|mozzarella:250:g|pâte feuilletée:1:pièce'],
['Dahl de lentilles corail','🧡','végétarien','toute',15,25,'lentilles corail:360:g|lait de coco:40:cl|tomates concassées:300:g|riz:240:g']
];return raw.map(([name,emoji,category,seasons,prep,cook,items])=>({id:id(),name,emoji,category,seasons:seasons.split(','),prep,cook,people:4,ingredients:items.split('|').map(it=>{const [name,q,unit]=it.split(':');return {name,qty:Number(q),unit}}),instructions:'',source:'exemple'}))}
const state={tab:'planning',week:initialWeek(),recipes:[],weeks:{},settings:structuredClone(defaults),demo:false,filter:'',category:'',seasonFilter:'',cookingFilter:'',shoppingChecked:{},loaded:false};
const api=async (method,kind,data) => {const res=await fetch('/api/state?kind='+encodeURIComponent(kind),{method,headers:{'Content-Type':'application/json',},...(method==='PUT'?{body:JSON.stringify(data)}:{})});if(!res.ok){const j=await res.json().catch(()=>({}));throw Error(j.error||'Erreur réseau')}return res.json()};
const localGet=kind=>{try{return JSON.parse(localStorage.getItem('menus_'+kind))}catch{return null}};
const localSet=(kind,data)=>localStorage.setItem('menus_'+kind,JSON.stringify(data));
const savedShopping=localGet('shoppingChecked');
if(savedShopping && typeof savedShopping==='object' && !Array.isArray(savedShopping))state.shoppingChecked=savedShopping;
function saveShoppingChecks(){try{localSet('shoppingChecked',state.shoppingChecked)}catch(e){toast('Impossible de sauvegarder les courses sur cet appareil.')}}
function resetShoppingChecks(){if(!confirm('Réinitialiser les produits cochés de cette semaine ?'))return;for(const key of Object.keys(state.shoppingChecked)){if(key.startsWith(state.week+'|'))delete state.shoppingChecked[key]}saveShoppingChecks();render()}
window.addEventListener('storage',e=>{if(e.key==='menus_shoppingChecked'){state.shoppingChecked=localGet('shoppingChecked')||{};if(state.loaded)render()}});
function toast(message){$('#notice').textContent=message;setTimeout(()=>{if($('#notice').textContent===message)$('#notice').textContent=''},6000)}
let pendingWrites=0;
const queues={recipes:Promise.resolve(),weeks:Promise.resolve(),settings:Promise.resolve()};
// Migration une seule fois de l'ancien calendrier lundi-dimanche vers mardi-lundi.
// Le marqueur est stocké avec les semaines pour rendre l'opération idempotente.
const CALENDAR_MIGRATION='__calendarTuesdayV1';
function migrateTuesdayWeeks(weeks){
  if(weeks[CALENDAR_MIGRATION])return weeks;
  const result={};
  for(const [oldStart,entries] of Object.entries(weeks)){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(oldStart)||!entries||typeof entries!=='object')continue;
    for(const [oldKey,item] of Object.entries(entries)){
      const match=/^([0-6])-(midi|soir)$/.exec(oldKey);
      if(!match)continue;
      const date=addDays(fromISO(oldStart),Number(match[1]));
      const newStart=toISO(tuesday(date));
      const newIndex=(date.getDay()+5)%7;
      (result[newStart]??={})[`${newIndex}-${match[2]}`]=item;
    }
  }
  result[CALENDAR_MIGRATION]={done:true};
  return result;
}
function migrateTuesdaySettings(settings){
  if(settings.calendarTuesdayV1)return settings;
  const result={...settings,calendarTuesdayV1:true};
  if(Array.isArray(settings.active)&&settings.active.length===7){
    result.active=[...settings.active.slice(1),settings.active[0]];
  }
  const pinned={};
  for(const [oldKey,rule] of Object.entries(settings.pinnedMeals||{})){
    const match=/^([0-6])-(midi|soir)$/.exec(oldKey);
    if(!match||!rule)continue;
    const oldDay=Number(match[1]);
    const newIndex=(oldDay+6)%7;
    // Le lundi appartient désormais à la semaine qui commence le mardi précédent.
    const startWeek=rule.startWeek?toISO(addDays(fromISO(rule.startWeek),oldDay===0?-6:1)):initialWeek();
    pinned[`${newIndex}-${match[2]}`]={...rule,startWeek};
  }
  result.pinnedMeals=pinned;
  return result;
}
async function ensureTuesdayCalendar(){
  if(!state.weeks[CALENDAR_MIGRATION]){
    const migrated=migrateTuesdayWeeks(state.weeks);
    if(!state.demo)await api('PUT','weeks',migrated);
    else localSet('weeks',migrated);
    state.weeks=migrated;
  }
  if(!state.settings.calendarTuesdayV1){
    const migrated=migrateTuesdaySettings(state.settings);
    if(!state.demo)await api('PUT','settings',migrated);
    else localSet('settings',migrated);
    state.settings=migrated;
  }
}
async function init(){
  if(location.protocol==='file:'){
    state.demo=true;state.settings={...defaults,...(localGet('settings')||{})};state.recipes=localGet('recipes')||seed();state.weeks=localGet('weeks')||{};
    $('#sync').textContent='◌ Démo locale (non synchronisée)';
    toast('Test local : pour partager les modifications entre appareils, ouvre le site publié avec les fonctions Netlify.');
  }else{
    try{
      const [settings,recipes,weeks]=await Promise.all(['settings','recipes','weeks'].map(k=>api('GET',k)));
      state.settings={...defaults,...(settings.data||{})};
      state.recipes=recipes.data||seed();state.weeks=weeks.data||{};
      state.demo=false;
      if(recipes.data===null){await api('PUT','recipes',state.recipes)}
      $('#sync').textContent='☁ Synchronisé';
    }catch(e){
      state.demo=true;state.error=true;
      state.settings={...defaults,...(localGet('settings')||{})};state.recipes=localGet('recipes')||seed();state.weeks=localGet('weeks')||{};
      $('#sync').textContent='⚠ Synchronisation indisponible';
      toast('Attention : Netlify n’a pas chargé la base partagée ('+e.message+'). Vérifie le déploiement complet, pas seulement public.');
    }
  }
  try{await ensureTuesdayCalendar()}catch(e){state.error=true;$('#sync').textContent='⚠ Migration calendrier incomplète';toast('Impossible de terminer le passage au mardi : '+e.message);return}
  state.loaded=true;bindNav();render();focusToday();
  window.addEventListener('focus',refreshShared);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshShared()});
}
async function refreshShared(){
  if(state.demo||pendingWrites||!document.querySelector('#modal')?.hidden)return;
  try{
    const [settings,recipes,weeks]=await Promise.all(['settings','recipes','weeks'].map(k=>api('GET',k)));
    state.settings={...defaults,...(settings.data||{})};state.recipes=recipes.data||state.recipes;state.weeks=weeks.data||{};
    await ensureTuesdayCalendar();$('#sync').textContent='☁ Synchronisé';render();
  }catch(e){$('#sync').textContent='⚠ Hors connexion';}
}
function save(kind){
  const payload=structuredClone(state[kind]);
  if(state.demo){localSet(kind,payload);return Promise.resolve()}
  pendingWrites++;
  $('#sync').textContent='↻ Enregistrement…';
  const task=queues[kind].catch(()=>{}).then(()=>api('PUT',kind,payload));
  queues[kind]=task;
  return task.finally(()=>{pendingWrites--;if(!pendingWrites)$('#sync').textContent='☁ Synchronisé'});
}
function canEdit(){
  if(state.error){toast('Les modifications ne seront pas partagées : fonctions Netlify non disponibles.');return false}
  return true;
}
function maybeEdit(fn){if(canEdit())fn()}
let undoRecord=null, undoTimer=null;
let undoVisible=false;
function syncUndo(){const banner=document.getElementById('undo-action');if(banner)banner.hidden=!undoVisible;document.querySelectorAll('[data-action="undo-last"]').forEach(b=>b.disabled=!undoRecord)}
function undoLast(){const record=undoRecord;if(!record)return;undoRecord=null;undoVisible=false;clearTimeout(undoTimer);for(const [k,v] of Object.entries(record.before)){state[k]=v;save(k).catch(e=>toast('Annulation non synchronisée : '+e.message))}render();syncUndo();toast('Action annulée')}
function offerUndo(kind,previous){if(!undoRecord||!undoRecord.grouping){undoRecord={before:{},grouping:true};queueMicrotask(()=>{if(undoRecord)undoRecord.grouping=false})}if(!(kind in undoRecord.before))undoRecord.before[kind]=previous;undoVisible=true;clearTimeout(undoTimer);syncUndo();undoTimer=setTimeout(()=>{undoVisible=false;syncUndo()},6000)}
function setupUndo(){const header=$('#view .page-header');if(!header)return;const banner=document.createElement('div');banner.id='undo-action';banner.innerHTML='<span>Dernière modification</span><button type="button" class="btn btn-soft">↶ Annuler</button><button type="button" class="undo-close" aria-label="Fermer">×</button>';header.after(banner);banner.children[1].onclick=undoLast;banner.children[2].onclick=()=>{undoVisible=false;syncUndo()};syncUndo()}
function update(kind,fn){
  if(!canEdit())return;
  const previous=structuredClone(state[kind]);
  fn();render();if(kind==='weeks'||kind==='settings')offerUndo(kind,previous);
  save(kind).catch(e=>{state[kind]=previous;undoRecord=null;undoVisible=false;render();$('#sync').textContent='⚠ Échec enregistrement';toast('Enregistrement impossible : '+e.message)});
}
function bindNav(){
  document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{state.tab=b.dataset.tab;render();if(state.tab==='planning')focusToday();else window.scrollTo(0,0)}));
  $('#refresh').addEventListener('click',refreshShared);
  $('#close-modal').onclick=()=>closeDialog();
  // La fenêtre reste ouverte lors des clics et sélections à la souris.
  // Seuls les boutons dédiés la ferment.
}
function openDialog(){const d=$('#modal');d.hidden=false;document.body.classList.add('modal-open')}
function closeDialog(){const d=$('#modal');d.hidden=true;document.body.classList.remove('modal-open')}
function modal(title,body){$('#modal-title').textContent=title;$('#modal-body').innerHTML=body;openDialog()}
function render(){document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===(state.tab==='viewer'?'planning':state.tab)));const views={planning:renderPlanning,viewer:renderWeekViewer,recipes:renderRecipes,shopping:renderShopping,history:renderHistory,settings:renderSettings};document.body.classList.toggle('planning-screen',state.tab==='planning');$('#view').innerHTML=views[state.tab]();bindView();setupMobilePlanning();setupUndo();syncShoppingBadge();syncTodayButton()}
// Un créneau récurrent est stocké une fois dans les paramètres : il fonctionne
// même si la semaine n'a jamais été générée, sans remplir les semaines futures.
function pinnedFor(key,weekISO=state.week){
  const pinned=state.settings.pinnedMeals?.[key];
  return pinned && weekISO>=pinned.startWeek && (pinned.comment || pinned.composed || state.recipes.some(r=>r.id===pinned.recipeId)) ? pinned : null;
}
function effectiveWeek(weekISO){
  const result={...(state.weeks[weekISO]||{})};
  for(const [key,rule] of Object.entries(state.settings.pinnedMeals||{})){
    if(rule && weekISO>=rule.startWeek && (rule.comment || rule.composed || state.recipes.some(r=>r.id===rule.recipeId))){
      result[key]={...(rule.composed?{composed:rule.composed}:rule.comment?{comment:rule.comment}:{recipeId:rule.recipeId}),locked:true,recurring:true};
    }
  }
  for(const [key,note] of Object.entries(state.settings.weeklyNotes?.[weekISO]||{})){if(note&&!result[key])result[key]={comment:note,locked:true};}
  return result;
}
const actualWeek=()=>effectiveWeek(state.week);
function goToWeek(targetISO){state.week=targetISO;render()}
function meal(day,slot){return actualWeek()[day+'-'+slot]||null}
function weekTitle(s){const d=fromISO(s);return `${fmt(d)} – ${fmt(addDays(d,6))} ${d.getFullYear()}`}
function countMeals(w){return Object.values(w).filter(v=>v?.recipeId||v?.composed||v?.comment).length}

const mobilePlanning=()=>matchMedia('(max-width: 950px) and (orientation: portrait)').matches;
function dayCards(){return [...document.querySelectorAll('.week-grid>.day')]}
let activeMobileDate=null;
let mobileDayMode="one", mobileGridScroll=0;
function visibleDay(){if(mobilePlanning()&&state.tab==='planning')return dayCards().find(el=>el.dataset.date===activeMobileDate)||dayCards()[0];return dayCards()[0]}
function centerDay(el,behavior='auto'){if(!el)return;if(mobilePlanning()&&state.tab==='planning'){activeMobileDate=el.dataset.date;dayCards().forEach(card=>card.classList.toggle('mobile-current',card===el));const grid=document.querySelector('.week-grid');if(grid){if(mobileDayMode==='one')grid.scrollTop=0;else {grid.scrollTop=el.offsetTop-grid.offsetTop;mobileGridScroll=grid.scrollTop;}}syncTodayButton();}else window.scrollTo(0,0)}
function setupMobilePlanning(){if(state.tab!=='planning')return;const view=$('#view');const header=view.querySelector('.page-header');const actions=header?.querySelector('.row');if(actions){const details=document.createElement('details');details.className='mobile-week-menu';details.innerHTML='<summary>▦ Ma semaine</summary>';const menu=actions.cloneNode(true);details.append(menu);header.append(details);menu.querySelectorAll('[data-action]').forEach(btn=>btn.addEventListener('click',()=>{details.open=false;actions.querySelector('[data-action="'+btn.dataset.action+'"]').click()}));}const grid=view.querySelector('.week-grid');if(!grid)return;
const toggle=document.createElement('div');toggle.className='mobile-mode-switch';toggle.setAttribute('role','group');toggle.setAttribute('aria-label','Affichage du planning');
toggle.innerHTML='<button type="button" data-mode="one"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="3" width="14" height="18" rx="2"/></svg> 1 jour</button><button type="button" data-mode="two"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="18" rx="2"/><path d="M12 3v18"/></svg> 2 jours</button>';header.after(toggle);
function applyMode(){document.body.classList.toggle('planning-two',mobileDayMode==='two');toggle.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mobileDayMode)));}
applyMode();toggle.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(mobileDayMode===b.dataset.mode)return;mobileDayMode=b.dataset.mode;applyMode();if(mobileDayMode==='two'){grid.scrollTop=0;mobileGridScroll=0;}else centerDay(visibleDay());syncTodayButton();});
grid.addEventListener('scroll',()=>{if(mobileDayMode==='two')mobileGridScroll=grid.scrollTop;},{passive:true});const chosen=dayCards().find(el=>el.dataset.date===activeMobileDate)||grid.querySelector('.is-today')||dayCards()[0];if(chosen&&mobilePlanning()){if(mobileDayMode==='one')centerDay(chosen);else {activeMobileDate=chosen.dataset.date;grid.scrollTop=mobileGridScroll;}}let start=null;grid.addEventListener('touchstart',e=>{if(!mobilePlanning()||mobileDayMode!=='one'||e.touches.length!==1||e.target.closest('button,input,textarea,select,.meal-action-list')||document.body.classList.contains('modal-open')){start=null;return}const t=e.touches[0];start={x:t.clientX,y:t.clientY}}, {passive:true});grid.addEventListener('touchend',e=>{if(!start)return;const t=e.changedTouches[0];const dy=t.clientY-start.y,dx=t.clientX-start.x;start=null;if(Math.abs(dy)>45&&Math.abs(dy)>Math.abs(dx)*1.3){const card=visibleDay();if(card)navigateDay(card.dataset.date,dy<0?1:-1)}},{passive:true});grid.addEventListener('touchcancel',()=>{start=null},{passive:true});}
function focusToday(){requestAnimationFrame(()=>{if(state.tab==='planning'&&mobilePlanning())centerDay(document.querySelector('.day.is-today')||dayCards()[0]);else window.scrollTo(0,0);requestAnimationFrame(syncTodayButton)})}
function navigateDay(date,delta){const target=addDays(fromISO(date),delta);const week=toISO(tuesday(target));if(week!==state.week){state.week=week;render()}requestAnimationFrame(()=>centerDay(dayCards().find(el=>el.dataset.date===toISO(target)),'smooth'))}
function changePlanningWeek(delta){const current=visibleDay();const index=current?dayCards().indexOf(current):0;state.week=toISO(addDays(fromISO(state.week),delta*7));mobileGridScroll=0;render();if(state.tab==='planning'&&mobilePlanning()&&mobileDayMode==='one')requestAnimationFrame(()=>centerDay(dayCards()[Math.max(0,index)]));}
function todayButton(){return `<button class="btn btn-primary btn-sm today-return" data-action="today" ${state.week===initialWeek()?'hidden':''}>Aujourd’hui</button>`}
function syncTodayButton(){const button=document.querySelector('.today-return');if(!button)return;const day=document.querySelector('.day.is-today');button.hidden=state.week===initialWeek()&&!(state.tab==='planning'&&mobilePlanning()&&day&&mobileDayMode==='one'&&visibleDay()!==day);}
window.addEventListener('scroll',syncTodayButton,{passive:true});window.addEventListener('resize',()=>{if(state.tab==='planning'&&mobilePlanning()&&mobileDayMode==='one')centerDay(visibleDay());syncTodayButton()});
function mobileDayLink(date,delta){const label=addDays(date,delta).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'short'});return `<button class="mobile-day-step ${delta<0?'day-back':'day-forward'}" data-action="day-step" data-date="${toISO(date)}" data-delta="${delta}" aria-label="${delta<0?'Jour précédent':'Jour suivant'} : ${label}">${delta<0?'⌃':'⌄'} ${label}</button>`}

function weeklyNote(key){return state.settings.weeklyNotes?.[state.week]?.[key]||''}
function noteMarkup(key){const note=weeklyNote(key);return note?`<button type="button" class="note-preview" data-action="show-note" data-key="${escapeHtml(key)}" aria-label="Voir le commentaire" title="Voir le commentaire">📝 ${escapeHtml(note)}</button>`:''}
function editWeeklyNote(key){if(!canEdit())return;const week=state.week;modal('Commentaire du repas',`<p class="hint">Note ponctuelle, sans effet sur les courses ou les semaines suivantes.</p><textarea id="weekly-note" maxlength="300" rows="4" style="width:100%">${escapeHtml(weeklyNote(key))}</textarea><div class="row"><button class="btn btn-primary" id="save-note">Enregistrer</button><button class="btn btn-soft" id="delete-note">Supprimer la note</button></div>`);const commit=value=>{update('settings',()=>{const all=state.settings.weeklyNotes??={};const notes=all[week]??={};if(value)notes[key]=value;else delete notes[key];if(!Object.keys(notes).length)delete all[week]});closeDialog()};$('#save-note').onclick=()=>commit($('#weekly-note').value.trim());$('#delete-note').onclick=()=>commit('');}
function viewerMeal(item){if(item?.comment)return item.comment;if(item?.composed)return composedLabel(item.composed);const r=state.recipes.find(r=>r.id===item?.recipeId);return r?(r.emoji||'')+' '+r.name:'—'}
function renderWeekViewer(){const w=actualWeek();return `<div class="page-header viewer-header"><div><h1>Ma semaine</h1><p>${escapeHtml(weekTitle(state.week))}</p></div><button class="btn btn-soft" data-action="planning">← Retour au planning</button></div><div class="controls viewer-controls"><button class="btn btn-white" data-action="prev">‹</button>${todayButton()}<button class="btn btn-white" data-action="next">›</button></div><div class="week-viewer">${dayNames.map((day,i)=>{const d=addDays(fromISO(state.week),i);return `<article class="viewer-day ${toISO(d)===toISO(new Date())?'is-today':''}"><header>${day}<small>${fmt(d)}</small></header>${['midi','soir'].map(slot=>`<div class="viewer-meal"><small>${slot==='midi'?'Midi':'Soir'}</small><div>${escapeHtml(viewerMeal(w[i+'-'+slot]))}</div></div>`).join('')}</article>`}).join('')}</div>`}

function renderPlanning(){const week=actualWeek();const season=seasonOf(fromISO(state.week));return `<div class="page-header"><div><div class="eyebrow">On mange quoi ? C’est réglé !</div><h1>Menus de la semaine 🌿</h1><p>Ton planning personnalisé, pour toute la famille.</p></div><div class="row"><button class="btn btn-soft" data-action="viewer">▦ Visualiser ma semaine</button><button class="btn btn-white" data-action="print-menus">🖨 Imprimer</button><button class="btn btn-soft" data-action="criteria">⚙ Critères</button><button class="btn btn-soft" data-action="undo-last" ${undoRecord?"":"disabled"}>↶ Annuler la dernière action</button><button class="btn btn-primary" data-action="generate">✦ Générer les menus</button></div></div><div class="controls"><button class="btn btn-white" data-action="prev" aria-label="Semaine précédente">‹</button><span class="week-label">${escapeHtml(weekTitle(state.week))}</span><button class="btn btn-white" data-action="next" aria-label="Semaine suivante">›</button>${todayButton()}<span class="pill">🍁 Saison : ${season}</span><span class="pill yellow">👪 ${state.settings.people} personnes</span></div><div class="layout-grid"><section><div class="week-grid">${dayNames.map((day,i)=>{const dayDate=addDays(fromISO(state.week),i);return `<article class="day ${toISO(dayDate)===toISO(new Date())?'is-today':''}" data-date="${toISO(dayDate)}">${mobileDayLink(dayDate,-1)}<div class="day-head">${toISO(dayDate)===toISO(new Date())?'<span class="today-label">AUJOURD’HUI</span>':''}<strong>${day}</strong><small>${dayDate.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})}</small></div>${['midi','soir'].map(slot=>{const item=week[i+'-'+slot];const rec=state.recipes.find(r=>r.id===item?.recipeId);return item?.composed?`<div class="meal meal-comment meal-${slot}"><span class="meal-label"><span class="meal-time-icon" aria-hidden="true">${slot==='midi'?'☀️':'🌙'}</span>${slot}</span><span class="recipe-name">🍽️ ${escapeHtml(composedLabel(item.composed))}</span>${item.recurring?'<span class="badge-inline" title="Chaque semaine" aria-label="Chaque semaine">🔁</span>':'<span class="badge-inline" title="Choisi" aria-label="Choisi">🔒</span>'}${noteMarkup(i+'-'+slot)}<div class="meal-tools"><button type="button" class="meal-more" data-action="meal-menu" aria-label="Actions sur ce repas" aria-haspopup="true" aria-expanded="false" title="Actions sur ce repas">⋯</button><div class="meal-action-list" hidden><button class="mini-btn" data-action="note" data-key="${i}-${slot}">📝 Ajouter / Modifier un commentaire</button>${mealFavoriteButton(item,i+"-"+slot)}<button class="mini-btn" data-action="pick" data-key="${i}-${slot}" title="Modifier"><span aria-hidden="true">↻</span> Choisir / Remplacer</button><button class="mini-btn" data-action="move" data-key="${i}-${slot}" title="Déplacer ce repas dans la semaine"><span aria-hidden="true">⇄</span> Déplacer / Échanger</button><button class="mini-btn" data-action="lock" data-key="${i}-${slot}" title="Garder chaque semaine"><span aria-hidden="true">🔁</span> Garder chaque semaine</button><button class="mini-btn" data-action="remove" data-key="${i}-${slot}" title="Supprimer"><span aria-hidden="true">✕</span> Supprimer</button></div></div></div>`:item?.comment?`<div class="meal meal-comment meal-${slot}"><span class="meal-label"><span class="meal-time-icon" aria-hidden="true">${slot==='midi'?'☀️':'🌙'}</span>${slot}</span><span class="recipe-name">📝 ${escapeHtml(item.comment)}</span>${item.recurring?'<span class="badge-inline" title="Chaque semaine" aria-label="Chaque semaine">🔁</span>':'<span class="badge-inline" title="Note" aria-label="Note">📝</span>'}${noteMarkup(i+'-'+slot)}<div class="meal-tools"><button type="button" class="meal-more" data-action="meal-menu" aria-label="Actions sur ce repas" aria-haspopup="true" aria-expanded="false" title="Actions sur ce repas">⋯</button><div class="meal-action-list" hidden><button class="mini-btn" data-action="note" data-key="${i}-${slot}">📝 Ajouter / Modifier un commentaire</button>${mealFavoriteButton(item,i+"-"+slot)}<button class="mini-btn" data-action="pick" data-key="${i}-${slot}" title="Modifier ce créneau"><span aria-hidden="true">↻</span> Choisir / Remplacer</button><button class="mini-btn" data-action="move" data-key="${i}-${slot}" title="Déplacer ce repas dans la semaine"><span aria-hidden="true">⇄</span> Déplacer / Échanger</button><button class="mini-btn" data-action="lock" data-key="${i}-${slot}" title="Garder ce commentaire chaque semaine"><span aria-hidden="true">🔁</span> Garder chaque semaine</button><button class="mini-btn" data-action="remove" data-key="${i}-${slot}" title="Supprimer le commentaire"><span aria-hidden="true">✕</span> Supprimer</button></div></div></div>`:rec?`<div class="meal meal-${slot}"><span class="meal-label"><span class="meal-time-icon" aria-hidden="true">${slot==='midi'?'☀️':'🌙'}</span>${slot}</span><button type="button" class="recipe-name meal-recipe-link" data-action="view-recipe" data-id="${escapeHtml(String(rec.id))}" title="Ouvrir la fiche recette">${escapeHtml(rec.emoji||'🍽')} ${escapeHtml(rec.name)}</button><span class="meal-sub">${rec.prep} min prépa · ${rec.cook} min cuisson</span>${item.recurring?'<span class="badge-inline" title="Chaque semaine" aria-label="Chaque semaine">🔁</span>':item.locked?'<span class="badge-inline" title="Choisi" aria-label="Choisi">🔒</span>':''}${noteMarkup(i+'-'+slot)}<div class="meal-tools"><button type="button" class="meal-more" data-action="meal-menu" aria-label="Actions sur ce repas" aria-haspopup="true" aria-expanded="false" title="Actions sur ce repas">⋯</button><div class="meal-action-list" hidden><button class="mini-btn" data-action="note" data-key="${i}-${slot}">📝 Ajouter / Modifier un commentaire</button>${mealFavoriteButton(item,i+"-"+slot)}<button class="mini-btn" data-action="pick" data-key="${i}-${slot}" title="Choisir ou remplacer"><span aria-hidden="true">↻</span> Choisir / Remplacer</button><button class="mini-btn" data-action="move" data-key="${i}-${slot}" title="Déplacer ce repas dans la semaine"><span aria-hidden="true">⇄</span> Déplacer / Échanger</button><button class="mini-btn" data-action="lock" data-key="${i}-${slot}" title="Garder ce plat chaque semaine sur ce créneau"><span aria-hidden="true">🔁</span> Garder chaque semaine</button><button class="mini-btn" data-action="remove" data-key="${i}-${slot}" title="Supprimer le repas"><span aria-hidden="true">✕</span> Supprimer</button></div></div></div>`:`<div class="meal meal-empty meal-${slot}"><span class="meal-label"><span class="meal-time-icon" aria-hidden="true">${slot==='midi'?'☀️':'🌙'}</span>${slot}</span><button class="mini-btn meal-off" data-action="pick" data-key="${i}-${slot}" title="Ajouter un repas">＋ Ajouter</button>${noteMarkup(i+'-'+slot)}${weeklyNote(i+'-'+slot)?`<button class="mini-btn" data-action="note" data-key="${i}-${slot}">Modifier le commentaire</button>`:''}</div>`}).join('')}${mobileDayLink(dayDate,1)}</article>`}).join('')}</div><p class="hint">Les cases peuvent rester vides. Clique sur ⋯ pour remplacer, déplacer, garder chaque semaine ou supprimer un repas.</p></section><aside><div class="panel tint-panel"><div class="eyebrow">Votre semaine en un clin d'œil</div><div class="stat"><strong>${countMeals(week)} repas prévus</strong><span>sur 14 créneaux possibles</span></div><div class="stat"><strong>${season[0].toUpperCase()+season.slice(1)}</strong><span>recettes de saison privilégiées</span></div><button class="btn btn-primary" style="width:100%" data-action="shopping">🛒 Ma liste de courses</button></div><div class="panel" style="margin-top:14px"><h3>💡 À savoir</h3><p class="hint">Les plats fixés avec 🔁 reviennent automatiquement chaque semaine, même sans génération préalable. Tes autres plats choisis manuellement restent conservés si tu régénères. L'application évite autant que possible les répétitions des semaines précédentes.</p></div></aside></div>`}
const cookingModes=[['','Tous les modes de cuisson'],['cookeo','🍲 Cookeo'],['four','♨️ Four'],['poêle','🍳 Poêle'],['sans cuisson','🥗 Sans cuisson'],['autre','Autre'],['non précisé','Non précisé']];
function recipeCookingMode(r){if(r.cookingMode)return r.cookingMode;const t=(r.name+' '+(r.instructions||'')).toLowerCase();if(/cookeo|sous pression|cuisson pression/.test(t))return 'cookeo';if(/au four|enfourner|préchauffez le four|préchauffer le four/.test(t))return 'four';if(/à la poêle|dans une poêle|dans la poêle|poêler/.test(t))return 'poêle';return 'non précisé'}
let favOnly=false, driveMode=true;
const favIds=()=>state.settings.favoriteRecipes||[];
const favMeals=()=>{const all=[...(state.settings.favoriteMeals||[]),...favIds().map(recipeId=>({recipeId}))];return all.filter((m,i)=>all.findIndex(x=>favoriteKey(x)===favoriteKey(m))===i)};
function favoriteKey(m){return m?.composed?'c:'+JSON.stringify([m.composed.kind,m.composed.protein,m.composed.side]):'r:'+m?.recipeId}
function toggleFavorite(m){const key=favoriteKey(m),active=favMeals().some(x=>favoriteKey(x)===key);update('settings',()=>{state.settings.favoriteMeals=(state.settings.favoriteMeals||[]).filter(x=>favoriteKey(x)!==key);if(m.recipeId)state.settings.favoriteRecipes=favIds().filter(id=>id!==m.recipeId);if(!active){if(m.recipeId)state.settings.favoriteRecipes=[...favIds(),m.recipeId];state.settings.favoriteMeals.push(m.recipeId?{recipeId:m.recipeId}:{composed:structuredClone(m.composed)})}})}
function heartSvg(active){return `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><path d="M16 26 C13 24 3 17 3 10.5 C3 3 12 1.5 16 8 C20 1.5 29 3 29 10.5 C29 17 19 24 16 26Z" fill="${active?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`}
function mealFavoriteButton(item,key){if(!item?.recipeId&&!item?.composed)return '';const active=favMeals().some(m=>favoriteKey(m)===favoriteKey(item));return `<button class="mini-btn meal-favorite" data-action="fav-meal" data-key="${key}" aria-pressed="${active}">${heartSvg(active)} ${active?'Retirer des':'Ajouter aux'} repas favoris</button>`}

function renderRecipes(){const categories=['','viande','poisson','végétarien'];const season=seasonOf(fromISO(state.week));const filtered=state.recipes.filter(r=>(!favOnly||favIds().includes(r.id))&&(!state.filter||r.name.toLowerCase().includes(state.filter.toLowerCase())||r.ingredients.some(i=>i.name.toLowerCase().includes(state.filter.toLowerCase())))&&(!state.category||r.category===state.category)&&(!state.seasonFilter||r.seasons.includes('toute')||r.seasons.includes(state.seasonFilter))&&(!state.cookingFilter||recipeCookingMode(r)===state.cookingFilter));return `<div class="page-header"><div><div class="eyebrow">Ta bibliothèque</div><h1>Mes recettes 🍽</h1><p>${state.recipes.length} recettes à retrouver, personnaliser et utiliser dans tes menus.</p></div><button class="btn btn-primary" data-action="new-recipe">＋ Ajouter une recette</button></div><div class="row"><button class="btn btn-soft" data-action="filter-fav">${favOnly?"Toutes les recettes":"♥ Recettes favorites"}</button><button class="btn btn-soft" data-action="list-fav-meals">Repas favoris (${favMeals().length})</button></div><div class="filters"><input id="search-recipes" placeholder="🔎 Rechercher recette ou ingrédient…" value="${escapeHtml(state.filter)}"><select id="category-filter">${categories.map(x=>`<option value="${x}" ${x===state.category?'selected':''}>${x||'Toutes les catégories'}</option>`).join('')}</select><select id="season-filter"><option value="">Toutes saisons</option>${['hiver','printemps','été','automne'].map(x=>`<option value="${x}" ${x===state.seasonFilter?'selected':''}>${x[0].toUpperCase()+x.slice(1)}</option>`).join('')}</select><select id="cooking-filter" aria-label="Mode de cuisson">${cookingModes.map(([v,label])=>`<option value="${v}" ${state.cookingFilter===v?'selected':''}>${label}</option>`).join('')}</select></div><div class="recipe-grid">${filtered.map(r=>`<article class="recipe-card"><button class="favorite-heart" data-action="fav-recipe" data-id="${escapeHtml(r.id)}" aria-label="Favori" aria-pressed="${favIds().includes(r.id)}">${heartSvg(favIds().includes(r.id))}</button><div class="recipe-icon">${escapeHtml(r.emoji||'🍽')}</div><div class="recipe-name">${escapeHtml(r.name)}</div><div class="muted small">${escapeHtml(r.category)} · ${r.people||4} personnes</div><div class="muted small">${escapeHtml(cookingModes.find(x=>x[0]===recipeCookingMode(r))?.[1]||"Mode non précisé")}</div><div class="muted small">◷ ${r.prep} min prépa · ${r.cook} min cuisson</div><div class="grow"></div><button class="btn btn-soft btn-sm" data-action="view-recipe" data-id="${r.id}">Voir / modifier →</button></article>`).join('')}</div>${filtered.length?'':'<div class="empty-state">Aucune recette ne correspond aux filtres.</div>'}<div class="notes" style="margin-top:20px">Tu peux enregistrer les recettes découvertes sur Internet en renseignant leur fiche. La récupération automatique depuis un site sera une amélioration future.</div>`}
function recipeForm(r={}){const entries=r.ingredients?.length?r.ingredients:[{name:'',qty:'',unit:'g'}];return `<form id="recipe-form"><div class="form-grid"><div class="form-field full"><label>Nom de la recette *</label><input name="name" required value="${escapeHtml(r.name||'')}" placeholder="Ex. Gratin de courgettes"></div><div class="form-field"><label>Catégorie</label><select name="category">${['végétarien','viande','poisson'].map(c=>`<option ${r.category===c?'selected':''}>${c}</option>`).join('')}</select></div><div class="form-field"><label>Mode de cuisson</label><select name="cookingMode">${cookingModes.filter(x=>x[0]).map(([v,label])=>`<option value="${v}" ${recipeCookingMode(r)===v?'selected':''}>${label}</option>`).join('')}</select></div><div class="form-field full"><label>Choisir un emoji</label><div class="emoji-picker" aria-label="Choisir un emoji">${['🍽️','🍲','🥘','🍳','🥗','🥣','🍝','🍕','🥧','🍛','🍚','🍜','🍔','🌮','🥪','🥙','🍗','🥩','🥓','🐟','🍤','🦐','🥦','🥕','🥔','🍅','🥒','🍆','🍄','🧀','🥚','🥑','🌽','🫘','🥖','🥐','🧆','🍋','🍓','🍎','🍰'].map(e=>`<button type="button" class="emoji-choice" data-emoji="${e}" aria-label="Choisir ${e}" aria-pressed="${(r.emoji||'🍽')===e?'true':'false'}">${e}</button>`).join('')}</div><div class="emoji-manual"><label for="recipe-emoji">Ou saisir un autre emoji :</label><input id="recipe-emoji" name="emoji" value="${escapeHtml(r.emoji||'🍽')}" maxlength="16" aria-label="Emoji personnalisé"></div></div><div class="form-field"><label>Personnes</label><input name="people" type="number" min="1" max="30" value="${r.people||4}"></div><div class="form-field"><label>Préparation (min)</label><input name="prep" type="number" min="0" max="900" value="${r.prep||0}"></div><div class="form-field"><label>Cuisson (min)</label><input name="cook" type="number" min="0" max="900" value="${r.cook||0}"></div><div class="form-field full"><label>Saisons</label><div class="meal-picker">${['hiver','printemps','été','automne','toute'].map(s=>`<label><input type="checkbox" name="season" value="${s}" ${(r.seasons||['toute']).includes(s)?'checked':''}>${s}</label>`).join('')}</div></div><div class="form-field full"><label>Ingrédients : 1 ligne par ingrédient (nom ; quantité ; unité)</label><textarea name="ingredients" rows="6" placeholder="tomate ; 400 ; g&#10;œuf ; 2 ; pièce">${escapeHtml(entries.map(i=>`${i.name} ; ${i.qty} ; ${i.unit}`).join('\n'))}</textarea><small class="muted">Ces quantités sont celles de la recette pour le nombre de personnes indiqué.</small></div><div class="form-field full"><label>Préparation / notes</label><textarea name="instructions" rows="4" placeholder="Les étapes de préparation…">${escapeHtml(r.instructions||'')}</textarea></div></div><div class="actions-bottom"><button class="btn btn-primary" type="submit" id="save-recipe">💾 Enregistrer la recette</button>${r.id?`<button class="btn btn-danger" type="button" id="delete-recipe">Supprimer</button>`:''}</div></form>`}
function editRecipe(recipeId){if(!canEdit())return;const r=state.recipes.find(x=>x.id===recipeId)||{};modal(r.id?'Modifier la recette':'Ajouter une recette',recipeForm(r));const emojiInput=$('#recipe-emoji');const emojiButtons=[...document.querySelectorAll('#recipe-form .emoji-choice')];const syncEmoji=()=>emojiButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.emoji===emojiInput.value)));emojiButtons.forEach(b=>b.addEventListener('click',()=>{emojiInput.value=b.dataset.emoji;syncEmoji()}));emojiInput.addEventListener('input',syncEmoji);$('#recipe-form').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName!=='TEXTAREA'){e.preventDefault()}});$('#recipe-form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget);const ingredients=String(f.get('ingredients')).split('\n').filter(x=>x.trim()).map(line=>{const [name,qty,unit]=line.split(';').map(x=>x?.trim());return {name:name||'',qty:Number(String(qty||'0').replace(',','.'))||0,unit:unit||'g'}}).filter(x=>x.name);if(!ingredients.length){toast('Ajoute au moins un ingrédient');return}const val={id:r.id||id(),name:String(f.get('name')).trim(),emoji:String(f.get('emoji')||'🍽').slice(0,8),category:f.get('category'),cookingMode:String(f.get('cookingMode')||'non précisé'),people:Number(f.get('people'))||4,prep:Number(f.get('prep'))||0,cook:Number(f.get('cook'))||0,seasons:f.getAll('season').length?f.getAll('season'):['toute'],ingredients,instructions:f.get('instructions')||'',source:'personnel'};update('recipes',()=>{if(r.id)state.recipes=state.recipes.map(a=>a.id===r.id?val:a);else state.recipes.push(val)});closeDialog();toast('Recette enregistrée.')};if(r.id)$('#delete-recipe').onclick=()=>{if(!confirm('Supprimer cette recette ? Elle disparaîtra aussi des menus où elle était utilisée.'))return;update('recipes',()=>{state.recipes=state.recipes.filter(x=>x.id!==r.id)});closeDialog()}}
function recipeDetail(recipeId){const r=state.recipes.find(x=>x.id===recipeId);if(!r)return;modal(r.name,`<div class="row"><span class="pill">${r.category}</span><span class="pill">${escapeHtml(cookingModes.find(x=>x[0]===recipeCookingMode(r))?.[1]||"Mode non précisé")}</span><span class="pill">${r.people} personnes</span><span class="pill">${r.prep} min préparation</span><span class="pill">${r.cook} min cuisson</span></div><p class="hint">Saison : ${escapeHtml(r.seasons.join(', '))}</p><h3>Ingrédients</h3><ul>${r.ingredients.map(i=>`<li>${escapeHtml(i.name)} : ${i.qty} ${escapeHtml(i.unit)}</li>`).join('')}</ul>${r.instructions?`<h3>Préparation</h3><p>${escapeHtml(r.instructions).replace(/\n/g,'<br>')}</p>`:''}<div class="actions-bottom"><button id="edit-detail" class="btn btn-primary">✎ Modifier</button></div>`);$('#edit-detail').onclick=()=>editRecipe(recipeId)}
function printMenus(){
  const week=actualWeek();
  const rows=['midi','soir'].map(slot=>`<tr><th scope="row">${slot==='midi'?'Midi':'Soir'}</th>${dayNames.map((_,i)=>{
    const meal=week[i+'-'+slot];
    const recipe=state.recipes.find(r=>r.id===meal?.recipeId);
    return `<td>${meal?.composed?escapeHtml(composedLabel(meal.composed)):meal?.comment?escapeHtml(meal.comment):recipe?escapeHtml((recipe.emoji||'')+' '+recipe.name):'—'}</td>`;
  }).join('')}</tr>`).join('');
  const headers=dayNames.map((day,i)=>`<th scope="col">${day}<small>${escapeHtml(addDays(fromISO(state.week),i).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}))}</small></th>`).join('');
  const html=`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Menus ${escapeHtml(weekTitle(state.week))}</title><style>
    @page{size:A4 landscape;margin:12mm}
    body{font-family:Arial,sans-serif;color:#222;margin:0}
    h1{text-align:center;font-size:19pt;margin:0 0 4mm}
    table{border-collapse:collapse;width:100%;table-layout:fixed}
    th,td{border:1px solid #888;padding:10px 6px;overflow-wrap:anywhere}
    thead th{background:#e9f1e9;font-size:11pt}
    thead th:first-child{width:48px}
    th small{display:block;font-weight:normal;margin-top:4px}
    tbody th{background:#f3f5f3;font-size:11pt}
    td{font-size:10pt;vertical-align:middle;text-align:center;height:65px}
    @media screen{body{padding:18px}}
    @media print{thead th,tbody th{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
  </style></head><body><h1>Menus du ${escapeHtml(weekTitle(state.week))}</h1><table><thead><tr><th></th>${headers}</tr></thead><tbody>${rows}</tbody></table></body></html>`;
  const w=window.open('','_blank');
  if(!w){toast("Autorise les fenêtres pop-up pour imprimer les menus.");return}
  w.document.open();w.document.write(html);w.document.close();
  w.focus();w.addEventListener('load',()=>w.print(),{once:true});
  if(w.document.readyState==='complete')w.print();
}
function moveMeal(sourceKey){
  const current=actualWeek();
  const source=current[sourceKey];
  if(!source || !(source.recipeId||source.composed||source.comment))return;
  const label=key=>{
    const [day,slot]=key.split('-');
    return `${dayNames[Number(day)]} ${slot}`;
  };
  const mealName=item=>{
    if(!item)return 'Libre';
    if(item.comment)return item.comment;
    if(item.composed)return composedLabel(item.composed);
    return state.recipes.find(r=>r.id===item.recipeId)?.name||'Repas';
  };
  const targets=dayNames.flatMap((_,i)=>['midi','soir'].map(slot=>`${i}-${slot}`)).filter(k=>k!==sourceKey);
  modal('Déplacer un repas',`<p class="hint">Déplacer <strong>${escapeHtml(mealName(source))}</strong> (${escapeHtml(label(sourceKey))}). Choisis sa nouvelle place. Si elle est occupée, les deux repas seront échangés.</p><div class="move-targets">${targets.map(k=>`<button type="button" class="move-target" data-move-target="${k}"><strong>${escapeHtml(label(k))}</strong><span>${escapeHtml(mealName(current[k]))}</span></button>`).join('')}</div>`);
  document.querySelectorAll('[data-move-target]').forEach(button=>button.onclick=()=>{
    const targetKey=button.dataset.moveTarget;
    const target=current[targetKey];
    const recurringSource=!!pinnedFor(sourceKey),recurringTarget=!!pinnedFor(targetKey);
    const text=target?`Échanger ${mealName(source)} (${label(sourceKey)}) et ${mealName(target)} (${label(targetKey)}) ?`:`Déplacer ${mealName(source)} vers ${label(targetKey)} ?`;
    if(!confirm(text+(recurringSource||recurringTarget?'\n\nAttention : les répétitions « Garder chaque semaine » de ces créneaux seront arrêtées.':'')))return;
    if(recurringSource||recurringTarget){
      update('settings',()=>{
        if(recurringSource)delete state.settings.pinnedMeals[sourceKey];
        if(recurringTarget)delete state.settings.pinnedMeals[targetKey];
      });
    }
    update('weeks',()=>{
      const w={...(state.weeks[state.week]||{})};
      w[targetKey]={...source,locked:true};delete w[targetKey].recurring;
      if(target){w[sourceKey]={...target,locked:true};delete w[sourceKey].recurring;}
      else delete w[sourceKey];
      state.weeks[state.week]=w;
    });
    closeDialog();
    toast(target?'Les deux repas ont été échangés.':'Repas déplacé.');
  });
}
function pickMeal(key,initialTab="recipe"){
  if(!canEdit())return;
  const original=actualWeek()[key]?.recipeId;
  const pinned=!!pinnedFor(key);
  const opts=state.recipes.slice().sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  modal('Choisir un repas',`<div class="picker-tabs" role="tablist">${[['recipe','Recette'],['compose','Composer'],['comment','Commentaire']].map(([id,label])=>`<button type="button" role="tab" data-picker-tab="${id}">${label}</button>`).join('')}</div><div class="picker-pane" data-pane="recipe"><div class="row"><button type="button" id="meal-random" class="btn btn-primary">🎲 Choix aléatoire</button></div><div id="meal-random-result" class="panel" style="display:none;margin:12px 0"></div><input id="meal-search" placeholder="Rechercher une recette…"><div class="choice-list" id="meal-choices"></div><div class="divider"></div><button id="meal-clear" class="btn btn-quiet">✕ Laisser la case vide</button></div><div class="picker-pane" data-pane="compose" hidden><strong>🍽️ Composer un repas</strong><p class="hint">Choisis un aliment existant ou écris-en un nouveau. Un seul accompagnement.</p><label for="simple-protein">Viande ou poisson (facultatif)</label><input id="simple-protein" list="simple-proteins" maxlength="80" placeholder="Ex. Poulet" value="${escapeHtml(actualWeek()[key]?.composed?.protein||'')}" style="width:100%;margin:6px 0"><datalist id="simple-proteins">${(state.settings.simpleFoods?.proteins||[]).map(x=>`<option value="${escapeHtml(x)}">`).join('')}</datalist><label for="simple-kind">Type de l'aliment principal</label><select id="simple-kind" style="width:100%;margin:6px 0"><option value="viande">Viande</option><option value="poisson" ${actualWeek()[key]?.composed?.kind==='poisson'?'selected':''}>Poisson</option><option value="autre" ${actualWeek()[key]?.composed?.kind==='autre'?'selected':''}>Autre</option></select><label for="simple-side">Accompagnement</label><input id="simple-side" list="simple-sides" maxlength="80" placeholder="Ex. Haricots verts" value="${escapeHtml(actualWeek()[key]?.composed?.side||'')}" style="width:100%;margin:6px 0"><datalist id="simple-sides">${(state.settings.simpleFoods?.sides||[]).map(x=>`<option value="${escapeHtml(x)}">`).join('')}</datalist><button type="button" id="simple-save" class="btn btn-primary">✓ Enregistrer ce repas</button></div><div class="picker-pane" data-pane="comment" hidden><p class="hint">${actualWeek()[key]?.recipeId||actualWeek()[key]?.composed?'Commentaire complémentaire : le repas reste inchangé.':'Commentaire affiché à la place du repas.'} Aucun effet sur les courses.</p><label for="meal-comment">Commentaire</label><textarea id="meal-comment" rows="4" maxlength="300">${escapeHtml([actualWeek()[key]?.comment,weeklyNote(key)].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join('\n'))}</textarea><div class="row"><button id="meal-comment-save" class="btn btn-primary">Enregistrer</button><button id="meal-comment-delete" class="btn btn-soft">Supprimer le commentaire</button></div></div>`);
  const favorites=document.createElement('div');favorites.className='row';favorites.innerHTML='<button class="btn btn-soft" id="pick-favorites">♥ Favoris</button>';$('#meal-search').before(favorites);$('#pick-favorites').onclick=()=>{const list=$('#meal-choices');list.innerHTML=favMeals().map((m,i)=>`<button class="btn btn-soft" data-fav-index="${i}">${escapeHtml(viewerMeal(m))}</button>`).join('')||'Aucun favori';list.querySelectorAll('[data-fav-id]').forEach(b=>b.onclick=()=>commit(b.dataset.favId));list.querySelectorAll('[data-fav-index]').forEach(b=>b.onclick=()=>{const m=favMeals()[Number(b.dataset.favIndex)];if(m.recipeId){commit(m.recipeId);return}if(pinned&&!confirm('Arrêter la répétition de ce repas ?'))return;if(pinned)update('settings',()=>delete state.settings.pinnedMeals[key]);update('weeks',()=>{(state.weeks[state.week]??={})[key]={composed:structuredClone(m.composed),locked:true}});closeDialog()})};
  const selectTab=tab=>{document.querySelectorAll('[data-picker-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.pickerTab===tab)));document.querySelectorAll('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==tab)};
  document.querySelectorAll('[data-picker-tab]').forEach(b=>b.onclick=()=>selectTab(b.dataset.pickerTab));selectTab(initialTab);

  const commit=(recipeId)=>{
    if(pinned&&!confirm('Ce plat revient chaque semaine. Le remplacer arrêtera sa répétition. Continuer ?'))return;
    if(recipeId&&actualWeek()[key]?.comment&&!weeklyNote(key))update('settings',()=>{((state.settings.weeklyNotes??={})[state.week]??={})[key]=actualWeek()[key].comment});
    if(pinned)update('settings',()=>{delete state.settings.pinnedMeals[key]});
    update('weeks',()=>{
      const w={...(state.weeks[state.week]||{})};
      if(recipeId)w[key]={recipeId,locked:true,carryForward:false};
      else delete w[key];
      state.weeks[state.week]=w;
    });
    closeDialog();
  };
  const fill=()=>{
    const q=$('#meal-search').value.toLocaleLowerCase('fr');
    $('#meal-choices').innerHTML=opts.filter(r=>r.name.toLocaleLowerCase('fr').includes(q)).map(r=>`<div class="choice"><div><div class="choice-name">${escapeHtml(r.emoji||'🍽')} ${escapeHtml(r.name)}</div><small>${escapeHtml(r.category)} · ${r.prep} min préparation</small></div><button class="btn btn-soft btn-sm" data-recipe="${escapeHtml(r.id)}">Choisir</button></div>`).join('');
    document.querySelectorAll('#meal-choices [data-recipe]').forEach(b=>b.onclick=()=>commit(b.dataset.recipe));
  };
  let previous=null;
  $('#meal-random').onclick=()=>{
    const settings=state.settings;
    const week=actualWeek();
    const otherKey=key.split('-')[0]+'-'+(key.endsWith('midi')?'soir':'midi');
    const other=state.recipes.find(r=>r.id===week[otherKey]?.recipeId);const otherIsMeat=other?.category==='viande'||week[otherKey]?.composed?.kind==='viande';
    const used=new Set(Object.entries(week).filter(([k])=>k!==key).map(([,v])=>v?.recipeId));
    const recentWeeks=Object.keys(state.weeks).filter(k=>k!==state.week&&Math.abs((fromISO(k)-fromISO(state.week))/86400000)<=((settings.avoidRepeatWeeks||0)*7));
    const recent=new Set(recentWeeks.flatMap(k=>Object.values(state.weeks[k]).map(v=>v?.recipeId)));
    const season=seasonOf(fromISO(state.week));
    let pool=opts.filter(r=>r.id!==original&&r.id!==previous&&r.prep<=settings.maxPrep&&r.cook<=settings.maxCook&&(!settings.noDoubleMeat||r.category!=='viande'||!otherIsMeat));
    if(!pool.length)pool=opts.filter(r=>r.id!==original&&r.id!==previous);
    if(!pool.length)pool=opts.filter(r=>r.id!==original);
    const result=$('#meal-random-result');
    result.style.display='block';
    if(!pool.length){result.innerHTML='<p>Aucune autre recette disponible.</p>';return}
    const weighted=pool.map(r=>({r,weight:Math.max(1,10+(settings.preferSeason&&r.seasons?.includes(season)?12:0)-(used.has(r.id)?7:0)-(recent.has(r.id)?5:0))}));
    const total=weighted.reduce((sum,x)=>sum+x.weight,0);
    let draw=Math.random()*total;
    const chosen=weighted.find(x=>(draw-=x.weight)<0)?.r||weighted.at(-1).r;
    previous=chosen.id;
    result.innerHTML=`<div class="choice"><div><strong>${escapeHtml(chosen.emoji||'🍽')} ${escapeHtml(chosen.name)}</strong><div class="muted small">${escapeHtml(chosen.category)} · ${chosen.prep} min préparation</div></div><button type="button" class="btn btn-primary" id="meal-random-confirm">✓ Valider ce choix</button></div>`;
    $('#meal-random-confirm').onclick=()=>commit(chosen.id);
  };
  $('#simple-save').onclick=()=>{
    const protein=$('#simple-protein').value.trim(),side=$('#simple-side').value.trim(),kind=$('#simple-kind').value;
    if(!protein&&!side){toast('Indique au moins un aliment.');return}
    if(pinned&&!confirm('Ce créneau est répété chaque semaine. Le modifier arrêtera cette répétition. Continuer ?'))return;
    const composed={protein,side,kind:protein?kind:'autre'};
    if(actualWeek()[key]?.comment&&!weeklyNote(key))update('settings',()=>{((state.settings.weeklyNotes??={})[state.week]??={})[key]=actualWeek()[key].comment});
    if(pinned)update('settings',()=>{delete state.settings.pinnedMeals[key]});
    update('weeks',()=>{const w={...(state.weeks[state.week]||{})};w[key]={composed,locked:true};state.weeks[state.week]=w});
    const foods=state.settings.simpleFoods||{proteins:[],sides:[]};
    const add=(arr,value)=>value&&!arr.some(x=>x.toLocaleLowerCase('fr')===value.toLocaleLowerCase('fr'))?[...arr,value]:arr;
    const proteins=add(foods.proteins||[],protein),sides=add(foods.sides||[],side);
    if(proteins.length!==(foods.proteins||[]).length||sides.length!==(foods.sides||[]).length)
      update('settings',()=>{state.settings.simpleFoods={proteins,sides}});
    closeDialog();
  };
  const saveComment=value=>{
    const item=actualWeek()[key];
    if(item?.recipeId||item?.composed){
      update('settings',()=>{const all=state.settings.weeklyNotes??={};const notes=all[state.week]??={};if(value)notes[key]=value;else delete notes[key]});
    }else{
      if(pinned&&!confirm('Modifier ce commentaire arrêtera sa répétition. Continuer ?'))return;
      if(pinned)update('settings',()=>{delete state.settings.pinnedMeals[key]});
      update('weeks',()=>{const w={...(state.weeks[state.week]||{})};if(value)w[key]={comment:value,locked:true};else delete w[key];state.weeks[state.week]=w});
      if(weeklyNote(key))update('settings',()=>{delete state.settings.weeklyNotes[state.week][key]});
    }
    closeDialog();
  };
  $('#meal-comment-save').onclick=()=>{const value=$('#meal-comment').value.trim();if(!value){toast('Écris un commentaire ou utilise Supprimer.');return}saveComment(value)};
  $('#meal-comment-delete').onclick=()=>saveComment('');
  $('#meal-search').oninput=fill;
  fill();
  $('#meal-clear').onclick=()=>commit(null);
}

function calculateShopping(){const totals=new Map();const w=actualWeek();for(const m of Object.values(w)){if(m?.composed){for(const name of [m.composed.protein,m.composed.side].filter(Boolean)){const key=name.toLocaleLowerCase('fr').trim()+'|';const old=totals.get(key);if(old)old.qty+=0;else totals.set(key,{name,qty:0,unit:''})}continue}if(!m?.recipeId)continue;const r=state.recipes.find(a=>a.id===m.recipeId);if(!r)continue;const ratio=state.settings.people/(r.people||4);for(const ing of r.ingredients){let unit=(ing.unit||'').toLowerCase().trim(),qty=Number(ing.qty)||0;let name=ing.name.toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'');if(unit==='kg'){qty*=1000;unit='g'}if(unit==='l'){qty*=100;unit='cl'}if(unit==='ml'){qty/=10;unit='cl'}const key=name+'|'+unit;const old=totals.get(key);if(old)old.qty+=qty*ratio;else totals.set(key,{name:ing.name,qty:qty*ratio,unit})}}return [...totals.values()].sort((a,b)=>a.name.localeCompare(b.name,'fr'))}
function composedLabel(c){return [c?.protein,c?.side].filter(Boolean).join(' + ')}
function syncShoppingBadge(){const count=calculateShopping().filter(x=>!state.shoppingChecked[state.week+'|'+x.name+'|'+x.unit]).length;document.querySelectorAll('[data-tab="shopping"]').forEach(b=>{let badge=b.querySelector('.shopping-badge');if(!badge){badge=document.createElement('span');badge.className='shopping-badge';b.append(badge)}badge.hidden=!count;badge.textContent=count>99?'99+':String(count);b.setAttribute('aria-label','Courses : '+count+' produits restants')})}
function categoryOf(name){const n=name.toLowerCase();if(/poulet|bœuf|boeuf|saumon|cabillaud|poisson|jambon|viande/.test(n))return '🥩 Viandes & poissons';if(/tomate|courgette|brocoli|carotte|poireau|champignon|salade|poivron|oignon|aubergine|citron|potimarron|concombre/.test(n))return '🥬 Fruits & légumes';if(/œuf|oeuf|lait|crème|beurre|fromage|feta|mozzarella|emmental|parmesan/.test(n))return '🧀 Produits frais';return '🛒 Épicerie & autres'}
function quantity(i){if(i.qty===0&&!i.unit)return 'à prévoir';const q=Math.round(i.qty*100)/100;return `${q.toLocaleString('fr-FR',{maximumFractionDigits:2})} ${i.unit}`}
function renderShopping(){const items=calculateShopping();const groups=Object.groupBy?Object.groupBy(items,i=>categoryOf(i.name)):items.reduce((a,i)=>{(a[categoryOf(i.name)]??=[]).push(i);return a},{});return `<div class="page-header"><div><div class="eyebrow">Courses simplifiées</div><h1>Ma liste de courses 🛒</h1><p>Calculée à partir des menus du ${escapeHtml(weekTitle(state.week))}.</p></div><div class="row"><button class="btn btn-soft" data-action="copy-courses">⧉ Copier la liste</button><button class="btn btn-soft" data-action="reset-courses">↻ Réinitialiser les coches</button><button class="btn btn-white" data-action="print">▤ Imprimer</button></div></div>${items.length?`<div class="shopping-groups">${Object.entries(groups).map(([group,things])=>`<section class="panel"><h3>${group}</h3>${things.map(x=>{const checked=state.shoppingChecked[state.week+'|'+x.name+'|'+x.unit];return `<div class="shopping-row"><label class="shopping-item ${checked?'checked':''}"><input type="checkbox" data-shop="${encodeURIComponent(x.name+'|'+x.unit)}" ${checked?'checked':''}><span>${escapeHtml(x.name)} — <strong>${quantity(x)}</strong></span></label>${driveMode?`<a class="btn btn-soft btn-sm drive-link" target="_blank" rel="noopener noreferrer" href="https://www.carrefour.fr/s?q=${encodeURIComponent(x.name)}">⌕ Drive</a>`:""}</div>`}).join('')}</section>`).join('')}</div><p class="hint">Les quantités identiques sont additionnées automatiquement. Pense à vérifier tes placards avant les courses.</p>`:'<div class="empty-state"><b>Aucune course à prévoir</b>Ajoute des repas à la semaine pour obtenir ta liste.</div>'}`}
const originalShopping=renderShopping;renderShopping=function(){return `<div class="row drive-switch"><button class="btn ${driveMode?"btn-soft":"btn-primary"}" data-action="shop-store">Magasin</button><button class="btn ${driveMode?"btn-primary":"btn-soft"}" data-action="shop-drive">Drive Carrefour</button></div>`+originalShopping()};
function renderHistory(){const weeks=Object.entries(state.weeks).filter(([date,w])=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&countMeals(w)>0).sort(([a],[b])=>b.localeCompare(a));return `<div class="page-header"><div><div class="eyebrow">Pour varier les plaisirs</div><h1>Historique des menus ◷</h1><p>Retrouve les semaines précédentes et évite les répétitions.</p></div></div><div class="panel">${weeks.length?weeks.map(([date,w])=>`<div class="history-item"><div><strong>${escapeHtml(weekTitle(date))}</strong><p class="muted small" style="margin:6px 0 0">${countMeals(w)} repas enregistrés</p></div><button class="btn btn-soft btn-sm" data-action="go-week" data-week="${date}">Consulter →</button></div>`).join(''):'<div class="empty-state">Les semaines apparaîtront ici après avoir créé tes premiers menus.</div>'}</div>`}
function renderSettings(){const s=state.settings;const week=fromISO(state.week);return `<div class="page-header"><div><div class="eyebrow">À ton rythme</div><h1>Critères des menus ⚙</h1><p>Définis tes habitudes. Les réglages sont conservés pour les prochaines semaines.</p></div></div><form id="settings-form"><section class="panel"><h2>Quels repas veux-tu prévoir ?</h2><p class="hint">Coche uniquement les repas à générer. Les autres cases restent vides. Tu pourras toujours ajouter un plat manuellement.</p><div class="checklist">${dayNames.map((d,i)=>`<div class="daycheck"><b>${d.slice(0,3)}</b><label><input type="checkbox" name="slot-${i}-midi" ${s.active[i]?.[0]?'checked':''}>Midi</label><label><input type="checkbox" name="slot-${i}-soir" ${s.active[i]?.[1]?'checked':''}>Soir</label></div>`).join('')}</div><div class="actions-bottom"><button type="button" class="btn btn-soft btn-sm" data-action="all-meals">Tout cocher</button><button type="button" class="btn btn-soft btn-sm" data-action="dinners">Soirs seulement</button><button type="button" class="btn btn-soft btn-sm" data-action="no-meals">Tout décocher</button></div></section><section class="panel" style="margin-top:16px"><h2>Équilibre et saison</h2><div class="setting-grid"><div class="form-field"><label>Personnes par repas</label><input name="people" type="number" min="1" max="30" value="${s.people}"></div><div class="form-field"><label>Maximum de repas avec viande / semaine</label><input name="limitMeat" type="number" min="0" max="14" value="${s.limitMeat}"></div><div class="form-field"><label>Maximum poisson / semaine</label><input name="limitFish" type="number" min="0" max="14" value="${s.limitFish}"></div><div class="form-field"><label>Éviter les recettes des dernières semaines</label><select name="avoidRepeatWeeks">${[0,1,2,3,4,6,8].map(v=>`<option value="${v}" ${s.avoidRepeatWeeks===v?'selected':''}>${v} semaine${v>1?'s':''}</option>`).join('')}</select></div></div><label class="toggle-line"><input type="checkbox" name="noDoubleMeat" ${s.noDoubleMeat?'checked':''}>Ne pas proposer deux repas avec viande le même jour</label><label class="toggle-line"><input type="checkbox" name="preferSeason" ${s.preferSeason?'checked':''}>Privilégier automatiquement les recettes de saison (${seasonOf(week)})</label><p class="hint">La saison dépend automatiquement de la semaine sélectionnée. Les règles sont respectées autant que possible selon les recettes disponibles.</p></section><section class="panel" style="margin-top:16px"><h2>Variété et favoris</h2><label class="toggle-line"><input type="checkbox" name="noDoubleFish" ${s.noDoubleFish!==false?"checked":""}> Éviter deux repas de poisson le même jour</label><label class="toggle-line"><input type="checkbox" name="varySides" ${s.varySides!==false?"checked":""}> Varier les accompagnements</label><label class="toggle-line"><input type="checkbox" name="preferFavorites" ${s.preferFavorites!==false?"checked":""}> Privilégier les favoris</label><label>Proportion souhaitée (%) <input type="number" name="favoritePercent" min="0" max="100" value="${s.favoritePercent??30}"></label><h2>Temps disponible</h2><div class="setting-grid"><div class="form-field"><label>Préparation active maximale (minutes)</label><input name="maxPrep" type="number" min="0" max="900" value="${s.maxPrep}"></div><div class="form-field"><label>Cuisson maximale (minutes)</label><input name="maxCook" type="number" min="0" max="900" value="${s.maxCook}"></div></div><p class="hint">Le temps de préparation et le temps de cuisson sont indépendants : un plat qui cuit longtemps au four peut rester rapide à préparer.</p></section><div class="actions-bottom"><button class="btn btn-primary">💾 Enregistrer les critères</button><button type="button" class="btn btn-soft" data-action="planning">Retour à la semaine</button></div></form>`}
function sideGroup(r){return (r?.ingredients||[]).map(i=>i.name.toLowerCase()).join(" ").match(/\b(riz|pâtes|pommes de terre|semoule|quinoa|lentilles|haricots verts)\b/)?.[0]||""}
function generate(){if(!canEdit())return;const s=state.settings;const w={...actualWeek()};const season=seasonOf(fromISO(state.week));const recentDates=Object.keys(state.weeks).filter(k=>k!==state.week&&Math.abs((fromISO(k)-fromISO(state.week))/86400000)<=(s.avoidRepeatWeeks*7));const recentlyUsed=new Set(recentDates.flatMap(k=>Object.values(state.weeks[k]).map(m=>m?.recipeId).filter(Boolean)));const used=new Set(Object.values(w).filter(x=>x?.locked).map(x=>x.recipeId));const candidates=[...state.recipes];let changed=0,missing=0;for(let i=0;i<7;i++){for(let slot of ['midi','soir']){const key=i+'-'+slot;const active=!!s.active[i]?.[slot==='midi'?0:1];if(!active){if(!w[key]?.locked)delete w[key];continue}if(w[key]?.locked || w[key]?.comment || w[key]?.composed)continue;const chosen=Object.entries(w).filter(([k,v])=>k!==key&&v?.recipeId).map(([,v])=>state.recipes.find(x=>x.id===v.recipeId)).filter(Boolean);const meatCount=chosen.filter(x=>x.category==='viande').length+Object.values(w).filter(x=>x?.composed?.kind==='viande').length;const fishCount=chosen.filter(x=>x.category==='poisson').length+Object.values(w).filter(x=>x?.composed?.kind==='poisson').length;const otherKey=i+'-'+(slot==='midi'?'soir':'midi');const otherRec=state.recipes.find(x=>x.id===w[otherKey]?.recipeId);const otherMeat=otherRec?.category==='viande'||w[otherKey]?.composed?.kind==='viande';const valid=candidates.filter(r=>r.prep<=s.maxPrep&&r.cook<=s.maxCook&&(r.category!=='viande'||(meatCount<s.limitMeat&&(!s.noDoubleMeat||!otherMeat)))&&(r.category!=='poisson'||(fishCount<s.limitFish&&(s.noDoubleFish===false||!(otherRec?.category==='poisson'||w[otherKey]?.composed?.kind==='poisson')))));if(!valid.length){delete w[key];missing++;continue}const favorTarget=Math.round(Object.values(s.active).flat().filter(Boolean).length*(s.favoritePercent??30)/100);const favorCount=Object.entries(w).filter(([k,m])=>k!==key&&favIds().includes(m?.recipeId)).length;const score=r=> (s.preferFavorites!==false&&favorCount<favorTarget&&favIds().includes(r.id)?65:0)+(s.varySides!==false? -10*chosen.filter(x=>sideGroup(x)&&sideGroup(x)===sideGroup(r)).length:0)+ (used.has(r.id)?-100:0)+(recentlyUsed.has(r.id)?-35:0)+(s.preferSeason?(r.seasons.includes('toute')?5:r.seasons.includes(season)?35:-20):0)+(r.category==='végétarien'?5:0)+Math.random()*15;const ranked=valid.map(r=>({r,points:score(r)})).sort((a,b)=>b.points-a.points);const selected=ranked[0].r;w[key]={recipeId:selected.id,locked:false};used.add(selected.id);changed++}}update('weeks',()=>{for(const key of Object.keys(state.settings.pinnedMeals||{}))if(pinnedFor(key))delete w[key];state.weeks[state.week]=w});toast(`${changed} repas proposés.${missing?' Certains créneaux restent vides faute de recettes compatibles.':''} Les repas fixés restent identiques chaque semaine.`)}
function saveSettings(e){e.preventDefault();const f=new FormData(e.currentTarget);const v=Object.fromEntries(['people','limitMeat','limitFish','avoidRepeatWeeks','maxPrep','maxCook'].map(k=>[k,Number(f.get(k))]));v.noDoubleFish=!!f.get("noDoubleFish");v.varySides=!!f.get("varySides");v.preferFavorites=!!f.get("preferFavorites");v.favoritePercent=Math.max(0,Math.min(100,Number(f.get("favoritePercent"))));v.noDoubleMeat=!!f.get('noDoubleMeat');v.preferSeason=!!f.get('preferSeason');v.active=dayNames.map((_,i)=>[!!f.get(`slot-${i}-midi`),!!f.get(`slot-${i}-soir`)]);update('settings',()=>{state.settings={...state.settings,...v}});toast('Critères enregistrés. Les prochains menus utiliseront ces choix.')}
function bindView(){const view=$('#view');view.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>{const a=b.dataset.action;const key=b.dataset.key;if(a==='shop-store'||a==='shop-drive'){driveMode=a==='shop-drive';render()}if(a==='filter-fav'){favOnly=!favOnly;render()}if(a==='undo-last')undoLast();if(a==='fav-recipe'){toggleFavorite({recipeId:b.dataset.id})}if(a==='fav-meal'){const m=actualWeek()[key];if(m?.recipeId||m?.composed)toggleFavorite(m)}if(a==='list-fav-meals'){modal('Repas favoris',favMeals().map((m,i)=>`<div class="choice">${escapeHtml(viewerMeal(m))}<button class="btn btn-soft" data-delete-fav="${i}">Retirer</button></div>`).join('')||'Aucun repas favori');document.querySelectorAll('[data-delete-fav]').forEach(el=>el.onclick=()=>{const m=favMeals()[Number(el.dataset.deleteFav)];if(m)toggleFavorite(m);closeDialog()})}if(a==='viewer'){state.tab='viewer';render();window.scrollTo(0,0)}if(a==='note')pickMeal(key,'comment');if(a==='show-note'){modal('Commentaire du repas',`<p style="white-space:pre-wrap;overflow-wrap:break-word">${escapeHtml(weeklyNote(key))}</p><button class="btn btn-soft" id="edit-visible-note">Modifier le commentaire</button>`);$('#edit-visible-note').onclick=()=>pickMeal(key,'comment');}if(a==='criteria'){state.tab='settings';render()}if(a==='planning'){state.tab='planning';render();focusToday()}if(a==='shopping'){state.tab='shopping';render()}if(a==='prev')changePlanningWeek(-1);if(a==='next')changePlanningWeek(1);if(a==='day-step')navigateDay(b.dataset.date,Number(b.dataset.delta));if(a==='today'){state.week=initialWeek();render();focusToday()}if(a==='generate')generate();if(a==='pick')pickMeal(key);if(a==='move')moveMeal(key);if(a==='meal-menu'){const tools=b.closest('.meal-tools');const menu=tools.querySelector('.meal-action-list');const opening=menu.hidden;view.querySelectorAll('.meal-action-list').forEach(m=>{m.hidden=true;m.closest('.meal-tools').querySelector('.meal-more').setAttribute('aria-expanded','false')});menu.hidden=!opening;b.setAttribute('aria-expanded',String(opening));}if(a==='lock'){
  const item=actualWeek()[key];
  if(item?.recipeId || item?.comment || item?.composed){
    const wasPinned=!!pinnedFor(key);
    update('settings',()=>{
      state.settings.pinnedMeals??={};
      if(wasPinned)delete state.settings.pinnedMeals[key];
      else state.settings.pinnedMeals[key]={...(item.composed?{composed:item.composed}:item.comment?{comment:item.comment}:{recipeId:item.recipeId}),startWeek:state.week};
    });
    toast(wasPinned?'Répétition hebdomadaire arrêtée.':'Ce créneau sera conservé chaque semaine.');
  }
}
if(a==='remove'){
  if(pinnedFor(key)){
    if(!confirm('Ce repas est fixé chaque semaine. Le retirer arrêtera aussi la répétition pour les prochaines semaines. Continuer ?'))return;
    update('settings',()=>{delete state.settings.pinnedMeals[key]});
  }
  update('weeks',()=>{const w={...(state.weeks[state.week]||{})};delete w[key];state.weeks[state.week]=w});
}if(a==='new-recipe')editRecipe();if(a==='view-recipe')recipeDetail(b.dataset.id);if(a==='go-week'){state.week=b.dataset.week;state.tab='planning';render()}if(a==='print')window.print();if(a==='print-menus')printMenus();if(a==='reset-courses')resetShoppingChecks();if(a==='copy-courses'){const items=calculateShopping();navigator.clipboard?.writeText('Courses : '+weekTitle(state.week)+'\n'+items.map(x=>'- '+x.name+' : '+quantity(x)).join('\n')).then(()=>toast('Liste copiée !')).catch(()=>toast('Copie impossible dans ce navigateur.'))}if(['all-meals','dinners','no-meals'].includes(a)){view.querySelectorAll('.daycheck').forEach(el=>{const inputs=el.querySelectorAll('input');inputs[0].checked=a==='all-meals';inputs[1].checked=a!=='no-meals'})}}));const f=$('#settings-form');if(f)f.onsubmit=saveSettings;const filter=$('#search-recipes');if(filter)filter.addEventListener('input',e=>{const caret=e.target.selectionStart;state.filter=e.target.value;render();const newFilter=$('#search-recipes');newFilter.focus();newFilter.setSelectionRange(caret,caret)});const cat=$('#category-filter');if(cat)cat.onchange=e=>{state.category=e.target.value;render()};const cf=$('#cooking-filter');if(cf)cf.onchange=e=>{state.cookingFilter=e.target.value;render()};const sf=$('#season-filter');if(sf)sf.onchange=e=>{state.seasonFilter=e.target.value;render()};view.querySelectorAll('[data-shop]').forEach(c=>c.onchange=e=>{const key=state.week+'|'+decodeURIComponent(e.target.dataset.shop);if(e.target.checked)state.shoppingChecked[key]=true;else delete state.shoppingChecked[key];saveShoppingChecks();e.target.closest('.shopping-item').classList.toggle('checked',e.target.checked);syncShoppingBadge()})}
init();

// Thème propre à cet appareil, indépendant des recettes et menus partagés.
(function setupTheme(){
 const select=document.getElementById('theme-select');
 if(!select)return;
 const allowed=['auto','light','dark'];
 const media=window.matchMedia('(prefers-color-scheme: dark)');
 let choice=document.documentElement.dataset.theme||'auto';
 if(!allowed.includes(choice))choice='auto';
 select.value=choice;
 function apply(){
   document.documentElement.dataset.theme=choice;
   const dark=choice==='dark'||(choice==='auto'&&media.matches);
   const meta=document.getElementById('browser-theme-color');
   if(meta)meta.content=dark?'#17231d':'#f5f7ee';
 }
 select.addEventListener('change',()=>{choice=select.value;try{localStorage.setItem('menus_theme',choice)}catch(e){}apply()});
 if(media.addEventListener)media.addEventListener('change',apply);else if(media.addListener)media.addListener(apply);
 apply();
})();


// Installation facultative : le navigateur décide quand la proposer.
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
let miraInstallPrompt=null;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();miraInstallPrompt=event;const button=document.getElementById('install-app');if(button)button.hidden=false;});
document.getElementById('install-app')?.addEventListener('click',async()=>{if(!miraInstallPrompt)return;const prompt=miraInstallPrompt;miraInstallPrompt=null;document.getElementById('install-app').hidden=true;await prompt.prompt();});
window.addEventListener('appinstalled',()=>{miraInstallPrompt=null;const button=document.getElementById('install-app');if(button)button.hidden=true;});

// Fermer le menu d’actions lorsqu’on clique ailleurs ou appuie sur Échap.
document.addEventListener('click',event=>{if(event.target.closest('.meal-tools'))return;document.querySelectorAll('.meal-action-list').forEach(menu=>{menu.hidden=true;menu.closest('.meal-tools')?.querySelector('.meal-more')?.setAttribute('aria-expanded','false')})});
document.addEventListener('keydown',event=>{if(event.key==='Escape')document.querySelectorAll('.meal-action-list').forEach(menu=>{menu.hidden=true;menu.closest('.meal-tools')?.querySelector('.meal-more')?.setAttribute('aria-expanded','false')})});
