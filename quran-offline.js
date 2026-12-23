(function(){
'use strict';
const $=id=>document.getElementById(id);
const DB_NAME='noor-study-audio-v1',STORE='tracks';
let quran=null,currentObjectUrl=null;
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:'id'});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
async function dbGet(id){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readonly'),r=tx.objectStore(STORE).get(id);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);});}
async function dbPut(record){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(record);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});}
async function dbDelete(id){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});}
async function dbAll(){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readonly').objectStore(STORE).getAll();r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error);});}
function audioId(){const s=$('audio-selector'),o=s&&s.options[s.selectedIndex],n=o&&o.getAttribute('data-num'),r=$('reciter-selector');return n&&r&&r.value?r.value+':'+n:null;}
function audioStatus(msg){const e=$('noor-audio-status');if(e)e.textContent=msg;}
function currentAudioInfo(){const s=$('audio-selector'),o=s&&s.options[s.selectedIndex];return {url:s&&s.value,number:o&&o.getAttribute('data-num'),name:o&&o.getAttribute('data-name'),reciter:$('reciter-selector')?.selectedOptions?.[0]?.textContent||'القارئ'};}
async function refreshAudioStatus(){const id=audioId(),btn=$('noor-audio-download-btn');if(!id){audioStatus('اختر قارئاً وسورة أولاً لتنزيلها.');if(btn)btn.disabled=true;return;}if(btn)btn.disabled=false;try{const rec=await dbGet(id);audioStatus(rec?'✓ هذه السورة محفوظة على الجهاز ويمكن تشغيلها دون إنترنت.':'يمكن تنزيل السورة المختارة للاستماع دون اتصال.');}catch(e){audioStatus('تعذر فحص مساحة التنزيلات على هذا الجهاز.');}}
async function downloadAudio(){
 const info=currentAudioInfo(),id=audioId(),btn=$('noor-audio-download-btn'),bar=$('noor-audio-progress');
 if(!id||!info.url){audioStatus('اختر القارئ والسورة أولاً.');return;}
 btn.disabled=true;bar.hidden=false;bar.value=0;audioStatus('جارٍ الاتصال بمصدر التلاوة…');
 try{
  const response=await fetch(info.url,{mode:'cors',cache:'no-store'});
  if(!response.ok||!response.body)throw new Error('تعذر جلب ملف الصوت من المصدر.');
  const total=Number(response.headers.get('content-length'))||0,reader=response.body.getReader(),chunks=[];let loaded=0;
  while(true){const part=await reader.read();if(part.done)break;chunks.push(part.value);loaded+=part.value.byteLength;if(total){bar.value=Math.min(100,Math.round(loaded/total*100));audioStatus('جارٍ تنزيل السورة… '+bar.value+'%');}else audioStatus('جارٍ تنزيل السورة… '+(loaded/1048576).toFixed(1)+' MB');}
  const blob=new Blob(chunks,{type:response.headers.get('content-type')||'audio/mpeg'});
  if(blob.size<10000)throw new Error('الملف المستلم غير مكتمل؛ لم يتم حفظه.');
  await dbPut({id,blob,size:blob.size,reciter:info.reciter,surah:info.name,number:info.number,savedAt:Date.now()});
  bar.value=100;audioStatus('✓ تم حفظ '+info.name+' ('+(blob.size/1048576).toFixed(1)+' MB) على هذا الجهاز.');
 }catch(e){audioStatus('لم ينجح التنزيل: قد يمنع مصدر التلاوة التنزيل المباشر. جرّب قارئاً آخر أو تحقق من الاتصال.');}
 finally{btn.disabled=false;refreshAudioStatus();}
}
async function playLocalIfAvailable(autoPlay){
 const id=audioId(),player=$('global-player');if(!id||!player)return false;
 try{const rec=await dbGet(id);if(!rec)return false;
  player.pause();if(currentObjectUrl)URL.revokeObjectURL(currentObjectUrl);currentObjectUrl=URL.createObjectURL(rec.blob);player.src=currentObjectUrl;player.load();
  const label=$('hb-now-playing-text');if(label)label.textContent=(rec.surah||'السورة')+' — نسخة محفوظة دون إنترنت';
  if(autoPlay)await player.play().catch(()=>{});
  audioStatus('✓ يتم تشغيل نسخة محفوظة على الجهاز دون إنترنت.');return true;
 }catch(e){return false;}
}
async function removeCurrentAudio(){const id=audioId();if(!id)return;try{await dbDelete(id);audioStatus('تم حذف التنزيل من هذا الجهاز.');}catch(e){audioStatus('تعذر حذف الملف.');}refreshAudioStatus();}
function setupAudio(){
 const dl=$('noor-audio-download-btn'),del=$('noor-audio-delete-btn'),sel=$('audio-selector'),rec=$('reciter-selector');
 if(dl)dl.addEventListener('click',downloadAudio);if(del)del.addEventListener('click',removeCurrentAudio);
 if(sel)sel.addEventListener('change',refreshAudioStatus);if(rec)rec.addEventListener('change',()=>setTimeout(refreshAudioStatus,0));
 const original=window.hbChangeAudioSource;
 if(typeof original==='function')window.hbChangeAudioSource=function(autoPlay=true){const id=audioId();if(!id)return original(autoPlay);playLocalIfAvailable(autoPlay).then(found=>{if(!found)original(autoPlay);});};
 const sw=window.hbSwitchReciter;if(typeof sw==='function')window.hbSwitchReciter=function(id,keep){const out=sw(id,keep);setTimeout(refreshAudioStatus,0);return out;};
 refreshAudioStatus();
}
const BOOK_KEY='noor-quran-bookmarks-v1',LAST_KEY='noor-quran-last-v1',FONT_KEY='noor-quran-font-v1';
function getBookmarks(){try{return JSON.parse(localStorage.getItem(BOOK_KEY)||'[]');}catch(e){return[];}}
function setBookmarks(a){localStorage.setItem(BOOK_KEY,JSON.stringify(a));}
function arabicDigits(n){return String(n).replace(/d/g,d=>'٠١٢٣٤٥٦٧٨٩'[Number(d)]);}
function make(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function renderSurah(num){
 if(!quran)return;const surah=quran.surahs.find(s=>s.number===Number(num))||quran.surahs[0],host=$('noor-quran-verses');host.replaceChildren();
 $('noor-quran-surah').value=String(surah.number);
 $('noor-quran-meta').textContent='سورة '+surah.name+' · '+surah.verses.length+' آية · '+(surah.number<=9?'مكية أو مدنية بحسب تصنيف السورة':'');
 const progress=Math.round(surah.number/114*100);$('noor-quran-progress').style.width=progress+'%';
 if(surah.number!==1&&surah.number!==9){const b=make('div','noor-bismillah',surah.verses[0]?.bismillah||'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ');host.appendChild(b);}
 const saved=new Set(getBookmarks());
 surah.verses.forEach(v=>{
  const wrap=make('span','noor-ayah'),txt=make('span','noor-ayah-text',v.text),mark=make('span','noor-ayah-mark',arabicDigits(v.number));
  const key=surah.number+':'+v.number,btn=make('button','noor-ayah-bookmark'+(saved.has(key)?' saved':''),saved.has(key)?'★':'☆');
  btn.type='button';btn.title='حفظ علامة لهذه الآية';btn.setAttribute('aria-label','حفظ الآية '+key);
  btn.addEventListener('click',()=>{const a=getBookmarks(),i=a.indexOf(key);if(i>=0)a.splice(i,1);else a.push(key);setBookmarks(a);btn.classList.toggle('saved',i<0);btn.textContent=i<0?'★':'☆';});
  wrap.append(txt,mark,btn,document.createTextNode(' '));host.appendChild(wrap);
 });
 localStorage.setItem(LAST_KEY,String(surah.number));
}
function loadSearch(){
 const input=$('noor-quran-search'),out=$('noor-quran-search-results');const q=(input.value||'').trim().replace(/[أإآ]/g,'ا');
 if(!q){out.hidden=true;out.replaceChildren();return;}
 const hits=[];for(const s of quran.surahs){for(const v of s.verses){const t=v.text.replace(/[أإآ]/g,'ا');if(s.name.includes(q)||t.includes(q)){hits.push({s,v});if(hits.length>=45)break;}}if(hits.length>=45)break;}
 out.replaceChildren();out.hidden=false;
 if(!hits.length){out.appendChild(make('div','noor-reader-status','لا توجد نتائج مطابقة.'));return;}
 hits.forEach(({s,v})=>{const b=make('button','noor-search-result','سورة '+s.name+' · آية '+arabicDigits(v.number)+' — '+v.text);b.type='button';b.addEventListener('click',()=>{renderSurah(s.number);const target=$('noor-quran-verses');target.scrollIntoView({behavior:'smooth',block:'start'});out.hidden=true;input.value='';});out.appendChild(b);});
}
async function ensureLoaded(){
 const badge=$('noor-quran-ready');if(quran){badge.textContent='✓ المصحف جاهز دون إنترنت';return true;}
 badge.textContent='جارٍ تحميل نص المصحف…';
 try{const res=await fetch('./quran-uthmani.json',{cache:'force-cache'});if(!res.ok)throw new Error('missing quran file');quran=await res.json();
  if(quran.surahCount!==114||quran.verseCount!==6236||quran.surahs.length!==114)throw new Error('quran dataset integrity check failed');
  const select=$('noor-quran-surah');select.replaceChildren();quran.surahs.forEach(s=>{const o=document.createElement('option');o.value=String(s.number);o.textContent=arabicDigits(s.number)+' — '+s.name;select.appendChild(o);});
  const last=Number(localStorage.getItem(LAST_KEY)||1);renderSurah(last);badge.textContent='✓ المصحف الكامل جاهز على الجهاز';
  $('noor-quran-meta').textContent='114 سورة · 6236 آية · مصدر النص: Tanzil Uthmani 1.0.2';
  return true;
 }catch(e){badge.textContent='تعذر تحميل ملف المصحف';$('noor-quran-verses').textContent='لم يتم العثور على ملف المصحف المحلي. اتصل بالإنترنت مرة واحدة لتجهيزه ثم أعد فتح التطبيق.';return false;}
}
function initReader(){
 const bind=(id,fn)=>{const e=$(id);if(e)e.addEventListener('click',fn);};
 bind('noor-quran-resume',()=>{renderSurah(Number(localStorage.getItem(LAST_KEY)||1));});
 bind('noor-quran-prev',()=>{const n=Math.max(1,Number($('noor-quran-surah').value)-1);renderSurah(n);});
 bind('noor-quran-next',()=>{const n=Math.min(114,Number($('noor-quran-surah').value)+1);renderSurah(n);});
 bind('noor-quran-font-up',()=>{const n=Math.min(42,Number(localStorage.getItem(FONT_KEY)||25)+2);localStorage.setItem(FONT_KEY,n);$('noor-quran-verses').style.fontSize=n+'px';});
 bind('noor-quran-font-down',()=>{const n=Math.max(19,Number(localStorage.getItem(FONT_KEY)||25)-2);localStorage.setItem(FONT_KEY,n);$('noor-quran-verses').style.fontSize=n+'px';});
 bind('noor-quran-bookmarks',()=>{if(!quran)return;const keys=getBookmarks();if(!keys.length){$('noor-quran-meta').textContent='لا توجد علامات محفوظة بعد.';return;}const first=keys[keys.length-1].split(':').map(Number);renderSurah(first[0]);$('noor-quran-meta').textContent='لديك '+keys.length+' علامة محفوظة. آخر علامة: '+first.join(':');});
 const sel=$('noor-quran-surah');if(sel)sel.addEventListener('change',()=>renderSurah(Number(sel.value)));
 const search=$('noor-quran-search');if(search)search.addEventListener('input',()=>{if(quran)loadSearch();});
 const font=Number(localStorage.getItem(FONT_KEY)||25);$('noor-quran-verses').style.fontSize=font+'px';
}
function init(){setupAudio();initReader();if(navigator.serviceWorker?.controller)ensureLoaded();}
document.addEventListener('DOMContentLoaded',init,{once:true});
window.NOORQuranOffline={ensureLoaded,refreshAudioStatus,downloadAudio};
})();