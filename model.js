(function(root){
"use strict";
const YEAR=2027, KEY="pixels-2027-v1";
const MONTHS=["Januar","Februar","Marts","April","Maj","Juni","Juli","August","September","Oktober","November","December"];
const SCALE=["#c96f70","#dd9b62","#e2c36b","#a9c987","#609b78"];
const CAT=["#739da5","#b4a1c9","#d59c79","#89aa87","#d1b76e","#8d9ab9"];
const pad=n=>String(n).padStart(2,"0");
const dateKey=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const today=()=>dateKey(new Date());
const clampDate=s=>s<"2027-01-01"?"2027-01-01":s>"2027-12-31"?"2027-12-31":s;
const parse=s=>new Date(Number(s.slice(0,4)),Number(s.slice(5,7))-1,Number(s.slice(8,10)),12);
const dates=Array.from({length:365},(_,i)=>dateKey(new Date(YEAR,0,i+1,12)));
const validDate=s=>typeof s==="string"&&dates.includes(s);
const uid=()=>globalThis.crypto?.randomUUID?.()||"t-"+Date.now()+"-"+Math.random().toString(36).slice(2);
const scale=(id,name,description,labels)=>({id,name,description,type:"scale",active:true,options:labels.map((label,i)=>({id:i+1,label,color:SCALE[i]}))});
const count=(id,name,description,low,high,max)=>({id,name,description,type:"count",active:true,low,high,max});
const defaults=()=>({version:1,year:YEAR,trackers:[
scale("overall","Dagen samlet set","Hvordan var dagen som helhed?",["Dårlig","Under middel","Okay","God","Fantastisk"]),
scale("mood","Humør","Hvordan var dit humør?",["Meget dårligt","Dårligt","Neutralt","Godt","Fantastisk"]),
scale("sleep","Søvnkvalitet","Hvordan sov du i nat?",["Meget dårlig","Dårlig","Okay","God","Fantastisk"]),
scale("productivity","Produktivitet","Hvor produktiv følte du dig?",["Meget lav","Lav","Middel","Høj","Meget høj"]),
scale("activity","Aktivitetsniveau","Hele dagens aktivitet, inklusive transport.",["Stillesiddende","Let aktiv","Moderat aktiv","Meget aktiv","Ekstraordinært aktiv"]),
count("coffee","Kaffe","Antal kopper","#e1cfb9","#78513e",5),
count("energy","Energidrik","Antal energidrikke","#c9dfe2","#437984",3),
count("alcohol","Alkohol","Antal genstande","#dfcce4","#805b93",5)
],days:{}});
const blankTracker=type=>({id:uid(),name:"",description:"",active:true,...typeConfig(type)});
function typeConfig(type){
 if(type==="count")return {type,low:"#d4e2e0",high:"#4e8581",max:5};
 if(type==="scale")return {type,options:SCALE.map((color,i)=>({id:i+1,label:["Meget lav","Lav","Middel","Høj","Meget høj"][i],color}))};
 if(type==="boolean")return {type,options:[{id:"no",label:"Nej",color:"#c5b7a5"},{id:"yes",label:"Ja",color:"#609b78"}]};
 return {type:"category",options:[{id:uid(),label:"Mulighed 1",color:CAT[0]},{id:uid(),label:"Mulighed 2",color:CAT[1]}]};
}
const get=(state,date,id)=>state.days[date]?.values?.[id]??null;
const has=(state,id)=>dates.some(d=>get(state,d,id)!==null);
function set(state,date,id,value){
 if(!validDate(date))throw Error("Ugyldig dato");
 const t=state.trackers.find(t=>t.id===id);
 if(!t||!validValue(t,value))throw Error("Ugyldig værdi");
 const entry=state.days[date]??={values:{},note:""};
 if(value===null)delete entry.values[id];else entry.values[id]=value;
 if(!Object.keys(entry.values).length&&!entry.note)delete state.days[date];
}
function note(state,date,value){
 if(!validDate(date))throw Error("Ugyldig dato");
 const entry=state.days[date]??={values:{},note:""};entry.note=value.slice(0,500);
 if(!Object.keys(entry.values).length&&!entry.note)delete state.days[date];
}
function remove(state,id){state.trackers=state.trackers.filter(t=>t.id!==id);for(const d of Object.keys(state.days)){delete state.days[d].values[id];if(!Object.keys(state.days[d].values).length&&!state.days[d].note)delete state.days[d]}}
const validValue=(t,v)=>v===null||(t.type==="count"?Number.isSafeInteger(v)&&v>=0:t.options.some(o=>o.id===v));
function color(t,v){
 if(v===null)return null;
 if(t.type!=="count")return t.options.find(o=>o.id===v)?.color??null;
 const a=t.low,b=t.high, f=Math.min(v/t.max,1);
 return "#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,"0")).join("");
}
const valueLabel=(t,v)=>v===null?"Ikke registreret":t.type==="count"?String(v):t.options.find(o=>o.id===v)?.label??String(v);
function stats(state,t){
 const values=dates.map(d=>get(state,d,t.id)).filter(v=>v!==null);
 const n=values.length,numeric=t.type==="count"||t.type==="scale",total=numeric?values.reduce((a,b)=>a+b,0):null;
 const distribution=t.options?.map(o=>({...o,n:values.filter(v=>v===o.id).length,p:n?values.filter(v=>v===o.id).length/n*100:0}))??[];
 const months=MONTHS.map((name,i)=>{const a=dates.filter(d=>parse(d).getMonth()===i).map(d=>get(state,d,t.id)).filter(v=>v!==null);return {name,n:a.length,value:a.length&&numeric?(t.type==="count"?a.reduce((x,y)=>x+y,0):a.reduce((x,y)=>x+y,0)/a.length):null}});
 return {n,total,avg:n&&numeric?total/n:null,distribution,months};
}
const hex=s=>typeof s==="string"&&/^#[a-f0-9]{6}$/i.test(s);
function validate(data){
 if(!data||data.version!==1||data.year!==YEAR||!Array.isArray(data.trackers)||!data.days||typeof data.days!=="object"||Array.isArray(data.days))throw Error("Filen er ikke en gyldig 2027-backup.");
 const ids=new Set();
 const trackers=data.trackers.map(t=>{
 if(!t||typeof t.id!=="string"||!t.id||["__proto__","constructor","prototype"].includes(t.id)||ids.has(t.id)||typeof t.name!=="string"||!t.name.trim()||typeof t.description!=="string"||typeof t.active!=="boolean"||!["scale","count","boolean","category"].includes(t.type))throw Error("Ugyldig tracker i backup.");
 ids.add(t.id);
 const base={id:t.id,name:t.name,description:t.description,active:t.active,type:t.type};
 if(t.type==="count"){if(!hex(t.low)||!hex(t.high)||!Number.isSafeInteger(t.max)||t.max<1)throw Error("Ugyldig antaltracker");return {...base,low:t.low,high:t.high,max:t.max}}
 if(!Array.isArray(t.options)||t.options.length<2||new Set(t.options.map(o=>o.id)).size!==t.options.length||t.options.some(o=>!o||typeof o.label!=="string"||!o.label.trim()||!hex(o.color)||!(typeof o.id==="string"||Number.isSafeInteger(o.id))))throw Error("Ugyldige valgmuligheder");
 if(t.type==="scale"&&(t.options.length!==5||t.options.some((o,i)=>o.id!==i+1)))throw Error("Ugyldig skala");
 if(t.type==="boolean"&&(t.options.length!==2||!t.options.some(o=>o.id==="yes")||!t.options.some(o=>o.id==="no")))throw Error("Ugyldigt ja/nej-valg");
 return {...base,options:t.options.map(o=>({id:o.id,label:o.label,color:o.color}))};
 });
 const days={};
 for(const [d,entry] of Object.entries(data.days)){
 if(!validDate(d)||!entry||typeof entry.note!=="string"||entry.note.length>500||!entry.values||typeof entry.values!=="object"||Array.isArray(entry.values))throw Error("Ugyldig dagsregistrering.");
 const values={};
 for(const [id,v] of Object.entries(entry.values)){const t=trackers.find(t=>t.id===id);if(!t||v===null||!validValue(t,v))throw Error("Ugyldig registreret værdi.");values[id]=v}
 days[d]={values,note:entry.note};
 }
 return {version:1,year:YEAR,trackers,days};
}
const api={YEAR,KEY,MONTHS,SCALE,CAT,dates,dateKey,today,clampDate,parse,validDate,uid,defaults,blankTracker,typeConfig,get,has,set,note,remove,color,valueLabel,stats,validate};
if(typeof module!=="undefined")module.exports=api;else root.PixelsModel=api;
})(globalThis);
