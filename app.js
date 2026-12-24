"use strict";
const M=PixelsModel, main=document.querySelector("#main"), modal=document.querySelector("#modal"), content=document.querySelector("#modal-content");
let state, tab="today", selected=M.clampDate(M.today()), detail=null, wrapped=false, draft=null, editingId=null, toastTimer;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=n=>n===null?"–":new Intl.NumberFormat("da-DK",{maximumFractionDigits:1}).format(n);
const dateFmt=(d,full=true)=>new Intl.DateTimeFormat("da-DK",{weekday:full?"long":undefined,day:"numeric",month:"long",year:full?undefined:"numeric"}).format(M.parse(d));
const typeNames={scale:"Skala 1–5",count:"Antal",boolean:"Ja/nej",category:"Kategorivalg"};
try{const saved=localStorage.getItem(M.KEY);state=saved?M.validate(JSON.parse(saved)):M.defaults()}catch(e){state=M.defaults();setTimeout(()=>notify("Gemte data kunne ikke indlæses. Eksportér kun, hvis du vil bruge den nye tilstand.",true),0)}
function notify(message,error=false){const t=document.querySelector("#toast");t.textContent=message;t.className="visible"+(error?" error":"");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.className="",3500)}
function save(){try{localStorage.setItem(M.KEY,JSON.stringify(state));return true}catch(e){notify("Data kunne ikke gemmes. Eksportér en backup.",true);return false}}
function applyTheme(){let theme="auto";try{theme=localStorage.getItem("pixels-theme")||"auto"}catch{};document.documentElement.dataset.theme=theme;document.querySelector("#theme").textContent=theme==="dark"?"☾":theme==="light"?"☀":"◐";document.querySelector("#theme").title="Tema: "+({auto:"Automatisk",light:"Lyst",dark:"Mørkt"}[theme]);}
applyTheme();document.querySelector("#theme").onclick=()=>{const next={auto:"light",light:"dark",dark:"auto"}[document.documentElement.dataset.theme];try{localStorage.setItem("pixels-theme",next)}catch{}applyTheme();notify("Tema: "+({auto:"Automatisk",light:"Lyst",dark:"Mørkt"}[next]))};
function navigate(next){tab=next;detail=null;wrapped=false;render();window.scrollTo(0,0)}
document.querySelector(".nav").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(b)navigate(b.dataset.tab)});
const find=id=>state.trackers.find(t=>t.id===id);
const active=()=>state.trackers.filter(t=>t.active);
const order=()=>[...state.trackers].sort((a,b)=>(b.id==="overall")-(a.id==="overall"));
function header(title,sub="",extra=""){return '<div class="page-head"><div><h1>'+esc(title)+'</h1>'+(sub?'<p>'+esc(sub)+'</p>':"")+'</div>'+extra+'</div>'}
function render(){
 document.querySelectorAll("[data-tab]").forEach(b=>{b.classList.toggle("active",b.dataset.tab===tab);b.setAttribute("aria-current",b.dataset.tab===tab?"page":"false")});
 main.dataset.view=tab==="pixels"&&detail?"detail":tab;
 main.innerHTML=tab==="today"?todayView():tab==="trackers"?trackersView():wrapped?wrappedView():detail?detailView(find(detail)):pixelsView();
}
function todayView(){
 const ts=active(), n=ts.filter(t=>M.get(state,selected,t.id)!==null).length;
 return header("I dag", "Din dag i pixels")+
 '<section class="date-panel"><button class="arrow" data-action="prev" aria-label="Forrige dag" '+(selected===M.dates[0]?"disabled":"")+'>‹</button><div class="date-center"><label class="date-label" for="date">'+esc(dateFmt(selected))+'</label><input id="date" type="date" min="2027-01-01" max="2027-12-31" value="'+selected+'" aria-label="Vælg dato"><span>'+ (selected===M.today()?"I dag":selected>M.today()?"Fremtidig dato":"Historisk dato")+'</span></div><button class="arrow" data-action="next" aria-label="Næste dag" '+(selected===M.dates[364]?"disabled":"")+'>›</button></section>'+
 '<div class="list-head"><span>Registreringer</span><button class="text-btn" data-action="jump">'+(selected===M.clampDate(M.today())?esc(n+"/"+ts.length+" udfyldt"):"Til dags dato")+'</button></div>'+
 '<section class="entry-list">'+(ts.length?ts.map(entry).join(""):'<p class="empty">Ingen aktive trackere. Tilføj en i Trackere.</p>')+'</section>'+
 '<div class="note"><label for="note">Dagsnote <span>Valgfri</span></label><textarea id="note" maxlength="500" rows="2" placeholder="Hvad vil du huske fra dagen?">'+esc(state.days[selected]?.note||"")+'</textarea></div><p class="save-hint"><span class="dot"></span> Gemmes automatisk på denne enhed</p>';
}
function entry(t){
 const v=M.get(state,selected,t.id), id=esc(t.id), primary=t.id==="overall"?" primary":"";
 const title='<div class="entry-title"><span>'+esc(t.name)+'</span>'+(v!==null?'<button class="clear" data-action="clear" data-id="'+id+'" aria-label="Fjern registrering for '+esc(t.name)+'" title="Fjern registrering">×</button>':'')+'</div>';
 let controls;
 if(t.type==="count")controls='<div class="stepper"><button data-action="minus" data-id="'+id+'" aria-label="Minus '+esc(t.name)+'" '+(v===0?"disabled":"")+'>−</button><button class="count-display '+(v===null?"unset":"")+'" data-action="count-edit" data-id="'+id+'" aria-label="Angiv antal '+esc(t.name)+'">'+(v===null?"–":v)+'</button><button data-action="plus" data-id="'+id+'" aria-label="Plus '+esc(t.name)+'">+</button>'+(v===null?'<button class="zero" data-action="zero" data-id="'+id+'">0</button>':'')+'</div>';
 else controls='<div class="choices '+t.type+'">'+t.options.map((o,i)=>'<button data-action="pick" data-id="'+id+'" data-index="'+i+'" aria-pressed="'+(v===o.id)+'" aria-label="'+esc(t.name+": "+o.label)+'" class="'+(v===o.id?"picked":"")+'" style="--choice:'+o.color+'">'+esc(t.type==="scale"?o.id:o.label)+'</button>').join("")+'</div>';
 return '<div class="entry'+primary+'"><div class="entry-info">'+title+'<span class="entry-value">'+esc(v===null?"Ikke registreret":t.type==="count"?"Registreret":M.valueLabel(t,v))+'</span></div>'+controls+'</div>';
}
function grid(t){
 return '<div class="year-grid" aria-label="Alle 365 dage i 2027">'+M.dates.map(d=>{
 const v=M.get(state,d,t.id), future=d>M.today(), color=M.color(t,v);return '<button class="pixel '+(v===null?"missing":"recorded")+(future?" future":"")+'" '+(color?'style="--pixel:'+color+'"':"")+' data-action="pixel" data-id="'+esc(t.id)+'" data-date="'+d+'" aria-label="'+esc(dateFmt(d,false)+": "+M.valueLabel(t,v))+'" title="'+esc(dateFmt(d,false)+": "+M.valueLabel(t,v))+'"></button>';
 }).join("")+'</div>';
}
function legend(t){
 const os=t.type==="count"?[{label:"0",color:t.low},{label:fmt(t.max/2),color:M.color(t,t.max/2)},{label:t.max+"+",color:t.high}]:t.options;
 return '<div class="legend">'+os.map(o=>'<span><i style="background:'+o.color+'"></i>'+esc(t.type==="scale"?o.id+" · "+o.label:o.label)+'</span>').join("")+'<span><i class="legend-missing"></i>Ingen data</span></div>';
}
function trackerCard(t){
 const s=M.stats(state,t);return '<section class="pixel-card '+(t.id==="overall"?"hero-card":"")+'"><div class="card-head"><div><h2>'+esc(t.name)+(t.active?"":' <small>Deaktiveret</small>')+'</h2><p>'+s.n+' / 365 dage'+(s.n&&s.avg!==null?" · "+(t.type==="count"?fmt(s.total)+" i alt":fmt(s.avg)+" i snit"):"")+'</p></div><button class="detail-button" data-action="detail" data-id="'+esc(t.id)+'" aria-label="Detaljer for '+esc(t.name)+'">↗</button></div>'+grid(t)+legend(t)+'</section>';
}
function pixelsView(){return header("Pixels","2027 · Året dag for dag",'<button class="primary-btn" data-action="wrapped">Året samlet ↗</button>')+(state.trackers.length?order().map(trackerCard).join(""):'<p class="empty">Opret en tracker for at se årets pixels.</p>')}
function statBox(label,val){return '<div class="stat"><span>'+esc(label)+'</span><strong>'+esc(val)+'</strong></div>'}
function detailView(t){
 if(!t){detail=null;return pixelsView()}
 const s=M.stats(state,t), numeric=t.type==="count"||t.type==="scale";
 const max=t.type==="scale"?5:Math.max(1,...s.months.map(m=>m.value||0));
 return '<button class="back" data-action="overview">‹ Alle pixels</button>'+header(t.name,t.description||typeNames[t.type])+trackerCard(t)+
 '<div class="stats">'+statBox("Registrerede dage",s.n)+(numeric?statBox(t.type==="count"?"Samlet antal":"Gennemsnit",fmt(t.type==="count"?s.total:s.avg))+(t.type==="count"?statBox("Dagligt gennemsnit",fmt(s.avg)):""):"")+'</div>'+
 (numeric?'<section class="pixel-card"><h2>'+(t.type==="count"?"Månedlige totaler":"Månedlige gennemsnit")+'</h2><div class="bars">'+s.months.map(m=>'<div class="bar-row"><span>'+esc(m.name.slice(0,3))+'</span><div class="bar-track"><i style="width:'+(m.value===null?0:m.value/max*100)+'%"></i></div><b>'+fmt(m.value)+'</b></div>').join("")+'</div></section>':"")+
 (s.distribution.length?'<section class="pixel-card"><h2>Fordeling</h2><div class="bars">'+s.distribution.map(o=>'<div class="bar-row distribution"><span>'+esc(o.label)+'</span><div class="bar-track"><i style="width:'+o.p+'%;background:'+o.color+'"></i></div><b>'+o.n+' · '+fmt(o.p)+'%</b></div>').join("")+'</div></section>':"");
}
function wrappedView(){
 const overall=find("overall"), s=overall?M.stats(state,overall):null, best=s?[...s.months].filter(m=>m.value!==null).sort((a,b)=>b.value-a.value):[], coffee=find("coffee"),activity=find("activity"),sleep=find("sleep");
 const recorded=M.dates.filter(d=>Object.keys(state.days[d]?.values||{}).length||state.days[d]?.note?.trim()).length;
 return '<button class="back" data-action="overview">‹ Alle pixels</button>'+header("Året samlet","2027 · Year Wrapped")+
 '<section class="wrapped-lead"><div class="wrapped-number">'+recorded+'<span>/365</span></div><div>Dage med registreringer</div><div class="progress"><i style="width:'+recorded/365*100+'%"></i></div></section>'+
 '<div class="stats">'+(s?statBox("Gode og fantastiske dage",M.dates.filter(d=>{const v=M.get(state,d,"overall");return typeof v==="number"&&v>=4}).length)+statBox("Bedste måned",best.length?best.filter(m=>m.value===best[0].value).map(m=>m.name).join(", "):"–"):"")+(coffee?statBox("Kopper kaffe",fmt(M.stats(state,coffee).total)):"")+(activity?statBox("Aktivitetsniveau",fmt(M.stats(state,activity).avg)):"")+(sleep?statBox("Søvnkvalitet",fmt(M.stats(state,sleep).avg)):"")+'</div>'+order().map(trackerCard).join("");
}
function trackersView(){
 return header("Trackere","Tilpas det, du vil huske",'<button class="primary-btn" data-action="new">+ Ny tracker</button>')+
 '<section class="settings-list">'+(state.trackers.length?state.trackers.map((t,i)=>'<div class="setting-row"><div class="tracker-swatch" style="background:'+M.color(t,t.type==="count"?t.max:t.options.at(-1).id)+'"></div><button class="setting-name" data-action="edit" data-id="'+esc(t.id)+'"><strong>'+esc(t.name)+'</strong><span>'+typeNames[t.type]+(t.active?"":" · Deaktiveret")+'</span></button><div class="reorder"><button data-action="up" data-id="'+esc(t.id)+'" aria-label="Flyt '+esc(t.name)+' op" '+(i===0?"disabled":"")+'>↑</button><button data-action="down" data-id="'+esc(t.id)+'" aria-label="Flyt '+esc(t.name)+' ned" '+(i===state.trackers.length-1?"disabled":"")+'>↓</button></div><button class="chevron" data-action="edit" data-id="'+esc(t.id)+'" aria-label="Rediger '+esc(t.name)+'">›</button></div>').join(""):'<p class="empty">Ingen trackere endnu.</p>')+'</section>'+
 '<h2 class="section-title">Data og backup</h2><section class="settings-list"><button class="backup-row" data-action="export"><span>Eksportér backup <small>JSON-fil med alle registreringer</small></span><b>↓</b></button><button class="backup-row" data-action="import"><span>Importér backup <small>Erstat lokale data fra en JSON-fil</small></span><b>↑</b></button></section><p class="save-hint">Data er kun gemt på denne enhed. Tag jævnligt en backup.</p>';
}
function showModal(html){content.innerHTML=html;if(!modal.open)modal.showModal()}
function closeModal(){modal.close();draft=null;editingId=null}
function modalHead(title){return '<div class="modal-head"><h2>'+esc(title)+'</h2><button class="icon-btn" data-action="close" aria-label="Luk">×</button></div>'}
modal.addEventListener("click",e=>{if(e.target===modal)closeModal()});
function editTracker(id){
 editingId=id||null;draft=id?JSON.parse(JSON.stringify(find(id))):M.blankTracker("scale");drawEditor();
}
function drawEditor(){
 const locked=editingId&&M.has(state,editingId); const original=editingId?find(editingId):null;
 showModal(modalHead(editingId?"Rediger tracker":"Ny tracker")+'<form id="tracker-form"><label>Navn<input name="name" required maxlength="80" value="'+esc(draft.name)+'" placeholder="Fx Læsning"></label><label>Beskrivelse<input name="description" maxlength="180" value="'+esc(draft.description)+'" placeholder="Valgfri"></label><label>Type<select name="type" '+(locked||editingId==="overall"?"disabled":"")+'>'+Object.entries(typeNames).map(([v,n])=>'<option value="'+v+'" '+(draft.type===v?"selected":"")+'>'+n+'</option>').join("")+'</select></label>'+(locked?'<p class="help">Typen kan ikke ændres, når der findes historiske registreringer.</p>':"")+
 (draft.type==="count"?'<div class="field-pair"><label>Farve ved 0<input type="color" name="low" value="'+draft.low+'"></label><label>Farve ved højt antal<input type="color" name="high" value="'+draft.high+'"></label></div><label>Antal ved mørkeste farve<input type="number" min="1" max="1000000" step="1" name="max" required value="'+draft.max+'"></label><p class="help">Højere værdier kan stadig registreres.</p>':'<label>Valgmuligheder</label><div class="option-editor">'+draft.options.map((o,i)=>'<div class="option-row"><input type="color" name="color'+i+'" value="'+o.color+'" aria-label="Farve for mulighed '+(i+1)+'">'+(draft.type==="scale"?'<span>'+o.id+'</span>':"")+'<input name="label'+i+'" value="'+esc(o.label)+'" required maxlength="80" aria-label="Navn på mulighed '+(i+1)+'">'+(draft.type==="category"?'<button type="button" class="icon-btn" data-action="option-remove" data-index="'+i+'" aria-label="Fjern mulighed" '+(draft.options.length<=2||(original&&M.dates.some(d=>M.get(state,d,original.id)===o.id))?"disabled":"")+'>×</button>':"")+'</div>').join("")+'</div>'+(draft.type==="category"?'<button type="button" class="secondary-btn" data-action="option-add">+ Tilføj mulighed</button>':""))+
 '<label class="checkbox-label"><input type="checkbox" name="active" '+(draft.active?"checked":"")+'> Aktiv tracker</label><button class="primary-btn wide" type="submit">Gem tracker</button>'+(editingId?'<button type="button" class="danger-btn" data-action="delete" data-id="'+esc(editingId)+'">Slet tracker og historik</button>':"")+'</form>');
}
function readDraft(){const f=document.querySelector("#tracker-form");if(!f)return;draft.name=f.elements.name.value;draft.description=f.elements.description.value;draft.active=f.elements.active.checked;if(draft.type==="count"){draft.low=f.elements.low.value;draft.high=f.elements.high.value;draft.max=Number(f.elements.max.value)}else draft.options.forEach((o,i)=>{o.label=f.elements["label"+i].value;o.color=f.elements["color"+i].value})}
modal.addEventListener("change",e=>{if(e.target.name==="type"&&draft){readDraft();const {id,name,description,active}=draft;draft={id,name,description,active,...M.typeConfig(e.target.value)};drawEditor()}});
modal.addEventListener("submit",e=>{
 e.preventDefault();
 if(e.target.id==="tracker-form"){
 readDraft();draft.name=draft.name.trim();if(!draft.name||draft.options?.some(o=>!o.label.trim())){notify("Udfyld navn og valgmuligheder.",true);return}
 const updated=JSON.parse(JSON.stringify(state)), i=updated.trackers.findIndex(t=>t.id===editingId);if(i<0)updated.trackers.push(draft);else updated.trackers[i]=draft;
 try{state=M.validate(updated)}catch(err){notify(err.message,true);return}
 save();closeModal();render();
 }else if(e.target.id==="count-form"){const id=e.target.dataset.id,v=Number(e.target.elements.amount.value);if(Number.isSafeInteger(v)&&v>=0){update(id,v);closeModal()}}
});
function update(id,v){M.set(state,selected,id,v);save();render()}
function shift(delta){selected=M.dates[Math.max(0,Math.min(364,M.dates.indexOf(selected)+delta))];render()}
main.addEventListener("change",e=>{if(e.target.id==="date"&&M.validDate(e.target.value)){selected=e.target.value;render()}});
main.addEventListener("input",e=>{if(e.target.id==="note"){M.note(state,selected,e.target.value);save()}});
function action(e){
 const b=e.target.closest("[data-action]");if(!b||b.disabled)return;const a=b.dataset.action,id=b.dataset.id,t=find(id),v=t?M.get(state,selected,id):null;
 switch(a){
 case "prev":shift(-1);break;case "next":shift(1);break;case "jump":selected=M.clampDate(M.today());render();break;
 case "clear":update(id,null);break;case "pick":update(id,t.options[Number(b.dataset.index)].id);break;
 case "plus":update(id,Math.min(Number.MAX_SAFE_INTEGER,(v??0)+1));break;case "minus":update(id,Math.max(0,(v??1)-1));break;case "zero":update(id,0);break;
 case "count-edit":showModal(modalHead(t.name)+'<form id="count-form" data-id="'+esc(id)+'"><label>Antal<input name="amount" type="number" min="0" max="'+Number.MAX_SAFE_INTEGER+'" step="1" required value="'+(v??0)+'" inputmode="numeric"></label><button class="primary-btn wide">Registrér</button></form>');break;
 case "detail":detail=id;wrapped=false;render();window.scrollTo(0,0);break;case "wrapped":wrapped=true;detail=null;render();window.scrollTo(0,0);break;case "overview":detail=null;wrapped=false;render();window.scrollTo(0,0);break;
 case "pixel":{const d=b.dataset.date,p=M.get(state,d,id);showModal(modalHead(t.name)+'<p class="pixel-date">'+esc(dateFmt(d,false))+'</p><div class="pixel-result"><i style="background:'+(M.color(t,p)||"var(--missing)")+'"></i><strong>'+esc(M.valueLabel(t,p))+'</strong></div>'+(state.days[d]?.note?'<p class="note-preview">'+esc(state.days[d].note)+'</p>':"")+'<button class="primary-btn wide" data-action="open-day" data-date="'+d+'">Åbn dagens registrering</button>');break}
 case "open-day":selected=b.dataset.date;closeModal();navigate("today");break;
 case "new":editTracker();break;case "edit":editTracker(id);break;case "close":closeModal();break;
 case "up":case "down":{const i=state.trackers.indexOf(t),j=i+(a==="up"?-1:1);if(j>=0&&j<state.trackers.length){[state.trackers[i],state.trackers[j]]=[state.trackers[j],state.trackers[i]];save();render()}break}
 case "option-add":readDraft();draft.options.push({id:M.uid(),label:"",color:M.CAT[draft.options.length%M.CAT.length]});drawEditor();break;
 case "option-remove":readDraft();draft.options.splice(Number(b.dataset.index),1);drawEditor();break;
 case "delete":if(confirm('Slet "'+t.name+'" og alle dens historiske registreringer? Dette kan ikke fortrydes.')){M.remove(state,id);save();closeModal();render();notify("Tracker slettet")}break;
 case "export":{const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="2027-in-pixels-backup-"+M.today()+".json";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);break}
 case "import":document.querySelector("#import-file").click();break;
 }
}
main.addEventListener("click",action);modal.addEventListener("click",action);
document.querySelector("#import-file").addEventListener("change",async e=>{const file=e.target.files[0];e.target.value="";if(!file)return;try{const imported=M.validate(JSON.parse(await file.text()));if(confirm("Importér backup? Alle nuværende trackere og registreringer erstattes.")){state=imported;save();render();notify("Backup importeret")}}catch(err){notify("Import mislykkedes: "+err.message,true)}});
render();
if("serviceWorker" in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js").catch(()=>notify("Offline-cache kunne ikke aktiveres.",true));



