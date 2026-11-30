(function(){
'use strict';
var API='https://www.wixapis.com';
var CFG={clientId:'64e9ad6e-3da2-4f24-b3d2-1eb0ed4eb4ba',formId:'a091e694-6e1c-486f-87a1-153dda96ab73',
 t:{first:'first_name_fnq8zv',last:'last_name_y9md45',email:'email_ninjnq',phone:'phone_6qcr83',service:'service_needed_mng9wt',details:'project_details_3k7p0c'}};
/* ===== FALLBACK CONTENT =====
   Everything below is only used if the Wix CMS cannot be reached.
   The real content lives in the Wix dashboard (CMS): Projects, Team, Services, Settings, Reviews.
   Reviews come from Google (googleReview below), not from a CMS collection. */
var D={
 phone:'425.610.5620',tel:'+14256105620',email:'hello@arkaremodeling.com',address:'Kirkland, WA',hours:'Mon-Fri 8AM-5PM',
 ig:'https://www.instagram.com/arkaremodeling/',googleReview:'https://g.page/r/CbCpJO14ZycJEAE/review',pinterest:'https://www.pinterest.com/',
 igPosts:[],
 sample:true,
 hero:[],
 services:[
  {n:'Bathroom Remodeling',d:'Spa-inspired bathrooms with durable materials, smart layouts and flawless finishes.'},
  {n:'Kitchen Remodeling',d:'From custom cabinetry to lighting and counters, kitchens designed around how you live.'},
  {n:'Home Additions',d:'Add the space your family needs with an addition that blends seamlessly with your home.'},
  {n:'Basement Remodeling',d:'Turn an unused basement into a bright living area, office, gym or guest suite.'},
  {n:'Whole Home Remodeling',d:'One accountable team to renovate multiple rooms or your entire home.'},
  {n:'Outdoor Living Spaces',d:'Decks, patios and outdoor kitchens made for Pacific Northwest living.'},
  {n:'ADU and DADU Construction',d:'Accessory and detached dwelling units, from design and permits to move-in day.'}],
 projects:[],
 team:null,
 cities:{pri:['Redmond','Issaquah','Sammamish','Newcastle'],more:['Kirkland','Bellevue','Bainbridge Island','West Seattle','Bothell','Kenmore','Woodinville','Mercer Island']}
};
window.ARKA=D;
var NAV=[['Meet the Team','meet-the-team.html'],['Services','services.html'],['Projects','projects.html'],['Financing','financing.html'],['Homeowner Resources','homeowner-resources.html'],['Contact Us','contact.html']];
function $(s,r){return (r||document).querySelector(s)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function pic(url,label,i){return url?'<img class="cover" loading="lazy" src="'+esc(url)+'" alt="'+esc(label)+'">':'<div class="ph" data-i="'+((i||0)%4)+'">'+esc(label)+'</div>'}
function here(){return location.pathname.split('/').pop()||'index.html'}
function slug(n){return String(n||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')}
/* ===== Wix visitor API ===== */
var cmsLayer=import('./wix-data.mjs');
var mediaLayer=import('./project-media.mjs');
var tok=null;
function token(){
 if(tok&&tok.exp>Date.now())return Promise.resolve(tok.t);
 return fetch(API+'/oauth2/token',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({clientId:CFG.clientId,grantType:'anonymous'})}).then(function(r){if(!r.ok)throw new Error('auth');return r.json()}).then(function(j){tok={t:j.access_token,exp:Date.now()+(j.expires_in-120)*1000};return tok.t});
}
function api(method,path,body){
 return token().then(function(t){return fetch(API+path,{method:method,headers:{Authorization:t,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})}).then(function(r){return r.json().then(function(j){if(!r.ok){var e=new Error((j&&j.message)||'Request failed');e.status=r.status;throw e}return j})});
}
/* ===== CMS (Wix Data) ===== */
function imgUrl(v){
 if(!v)return '';
 if(typeof v==='object')v=v.src||v.url||v.uri||'';
 if(typeof v!=='string'||!v)return '';
 var m=v.match(/^wix:image:\/\/v1\/([^\/#]+)/);
 if(m)return 'https://static.wixstatic.com/media/'+m[1];
 if(/^wix:(video|document|audio)/.test(v))return '';
 if(v.indexOf('//')===0)return 'https:'+v;
 return /^https?:/.test(v)?v:'';
}
function imgList(v){
 if(!v)return [];
 if(typeof v==='string')v=[v];
 if(!Array.isArray(v))return [];
 return v.map(imgUrl).filter(Boolean);
}
function items(coll){
 return cmsLayer.then(function(layer){return layer.collectionItems(coll)}).then(function(rows){
  return rows.filter(function(d){return d.show!==false}).sort(function(a,b){
   var x=typeof a.order==='number'?a.order:1e9,y=typeof b.order==='number'?b.order:1e9;return x-y});
 });
}
function list(s){return String(s||'').split(/\r?\n|,/).map(function(x){return x.trim()}).filter(Boolean)}
function loadCMS(){
 var get=function(c){return items(c).catch(function(error){console.error(c+' could not be loaded',error);if(c==='Projects')D.projectError=true;return null})};
 return Promise.all([get('Projects'),get('Team'),get('Services'),get('Settings'),get('Reviews')]).then(function(r){
  var p=r[0],tm=r[1],sv=r[2],st=r[3],rv=r[4];
  if(p)D.projects=p.filter(function(x){return x.title}).map(function(x){
   var g=imgList(x.gallery);
   return {id:x._id,mainImg:imgUrl(x.mainPhoto),s:x.slug||slug(x.title),t:x.title,l:x.location||'',brief:typeof x.brief==='string'?x.brief.trim():'',scope:list(x.scope),img:imgUrl(x.mainPhoto)||g[0]||'',gallery:g};
  });
  if(rv&&rv.length)D.reviews=rv.filter(function(x){return x.comment}).map(function(x){return {n:x.reviewerName||'',t:x.comment,st:typeof x.starRating==='number'?x.starRating:5,date:x.createTime||''}});
  if(tm&&tm.length)D.team=tm.filter(function(x){return x.name}).map(function(x){return {n:x.name,r:x.role||'',b:x.bio||'',img:imgUrl(x.photo)}});
  if(sv&&sv.length)D.services=sv.filter(function(x){return x.name}).map(function(x){return {n:x.name,d:x.description||'',img:imgUrl(x.photo)}});
  if(st&&st.length){var s=st[0];
   if(s.phone)D.phone=s.phone;
   if(s.tel)D.tel=s.tel;
   if(s.email)D.email=s.email;
   if(s.address)D.address=s.address;
   if(s.hours)D.hours=s.hours;
   if(s.instagram)D.ig=s.instagram;
   if(s.pinterest)D.pinterest=s.pinterest;
   D.googleReview=s.googleReviewUrl||D.googleReview;
   if(s.citiesPriority||s.citiesMore)D.cities={pri:list(s.citiesPriority),more:list(s.citiesMore)};
   var hp=imgList(s.heroPhotos);if(hp.length)D.hero=hp;
   if(typeof s.sampleLabels==='boolean')D.sample=s.sampleLabels;
  }
  if($('#proj-detail')||$('#proj-gallery')){
   var q=new URLSearchParams(location.search).get('p');
   var project=D.projects.filter(function(x){return x.s===q})[0];
   if(project&&project.id)return loadProjectHighlights(project);
  }
 });
}
/* Highlights are explicitly linked to a project; never infer image pairings. */
function loadProjectHighlights(project){
 return cmsLayer.then(function(layer){return layer.collectionItems('ProjectHighlights',[{field:'project',op:'eq',value:project.id}])}).then(function(rows){
  project.highlights=rows.map(function(row,i){return {after:imgUrl(row.afterPhoto),before:imgUrl(row.beforePhoto),title:typeof row.title==='string'?row.title.trim():'',order:typeof row.order==='number'?row.order:1e9,index:i}}).filter(function(row){return row.after}).sort(function(a,b){return a.order-b.order||a.index-b.index});
 }).catch(function(error){project.highlightError=true;console.error('Project highlights could not be loaded',error)});
}
/* ===== header / footer ===== */
var navBound=false;
function chrome(){
 var inner=document.body.classList.contains('inner');
 var links=NAV.map(function(x){return '<a href="'+x[1]+'"'+(here()===x[1]?' class="on"':'')+'>'+x[0]+'</a>'}).join('');
 var h='<div class="nav'+(inner?' solid':'')+'" id="nav"><div class="nav-in"><div class="nav-bar"><a class="logo img" href="index.html"><img src="assets/arka-logo-white.png" alt="ARKA Remodeling"></a><button class="burger" id="burger" aria-label="Menu">&#9776;</button><nav class="menu" id="menu">'+links+'<a class="tel" href="tel:'+esc(D.tel)+'">'+esc(D.phone)+'</a><a class="cta" href="contact.html#estimate">Get a Quote</a></nav></div></div><div class="subbar">Licensed, Bonded &amp; Insured<i>&bull;</i>Design. Build. Remodeling<i>&bull;</i>'+esc(D.address)+'</div></div>';
 var f='<footer class="site"><div class="f-in"><div><div class="logo img" style="margin-bottom:14px"><img src="assets/arka-logo-white.png" alt="ARKA Remodeling"></div><p>ARKA Remodeling LLC<br>General Contractor in WA<br>Licensed, Bonded &amp; Insured</p></div><div><h4>Explore</h4>'+links+'</div><div><h4>Contact</h4><a href="tel:'+esc(D.tel)+'">'+esc(D.phone)+'</a><a href="mailto:'+esc(D.email)+'">'+esc(D.email)+'</a><a>'+esc(D.address)+'</a><a>'+esc(D.hours)+'</a><a href="'+esc(D.ig)+'" target="_blank" rel="noopener" aria-label="Instagram"><img class="ig-ico" src="assets/instagram-white.svg" alt=""></a></div></div><div class="f-bot">&copy; '+new Date().getFullYear()+' ARKA Remodeling LLC. All rights reserved.</div></footer><a class="fab" href="contact.html#estimate">Free Estimate</a>';
 var hd=$('#site-header'),ft=$('#site-footer');
 if(hd)hd.innerHTML=h;if(ft)ft.innerHTML=f;
 var nav=$('#nav'),bg=$('#burger'),mn=$('#menu');
 if(bg)bg.onclick=function(){mn.classList.toggle('open')};
 if(nav&&!inner){nav.classList.toggle('solid',window.scrollY>40);if(!navBound){navBound=true;window.addEventListener('scroll',function(){var n=$('#nav');if(n)n.classList.toggle('solid',window.scrollY>40)},{passive:true})}}
}
/* ===== hero slideshow ===== */
var heroTimer=null;
function hero(){
 var box=$('#slides');if(!box)return;
 if(heroTimer){clearInterval(heroTimer);heroTimer=null}
 var imgs=D.hero.length?D.hero:[0,1,2,3];
 box.innerHTML=imgs.map(function(u,i){return D.hero.length?'<div class="slide" style="background-image:url(\''+esc(u)+'\')"></div>':'<div class="slide ph'+i+'"></div>'}).join('');
 var s=box.children,k=0;s[0].classList.add('on');
 if(s.length>1)heroTimer=setInterval(function(){s[k].classList.remove('on');k=(k+1)%s.length;s[k].classList.add('on')},6000);
}
/* ===== renderers ===== */
function services(){
 var g=$('#svc-grid');
 if(g)g.innerHTML=D.services.map(function(s,i){return '<a class="svc" href="services.html#'+slug(s.n)+'">'+pic(s.img,s.n,i)+'<span>'+esc(s.n)+'</span></a>'}).join('');
 var l=$('#svc-list');
 if(l)l.innerHTML=D.services.map(function(s,i){return '<div class="svc-row" id="'+slug(s.n)+'"><div class="im">'+pic(s.img,s.n,i)+'</div><div><h2>'+esc(s.n)+'</h2><p>'+esc(s.d)+'</p><div class="btns"><a class="btn" href="contact.html#estimate">Get a Free Estimate</a></div></div></div>'}).join('');
}
function projects(detail){
 var c=$('#proj-car');
 if(c){c.innerHTML='<div class="arrows"><button type="button" id="pl" aria-label="Previous">&#8592;</button><button type="button" id="pr" aria-label="Next">&#8594;</button></div><div class="track" id="trk">'+D.projects.map(function(p,i){return '<a class="card" href="project.html?p='+encodeURIComponent(p.s)+'"><div class="im">'+pic(p.img,p.t,i)+'</div><h3>'+esc(p.t)+'</h3><div class="loc">'+esc(p.l)+'</div><span class="more">View More</span></a>'}).join('')+'</div>';
  var t=$('#trk');$('#pl').onclick=function(){t.scrollBy({left:-t.clientWidth*.8,behavior:'smooth'})};$('#pr').onclick=function(){t.scrollBy({left:t.clientWidth*.8,behavior:'smooth'})}}
 var g=$('#proj-grid');
 if(g)g.innerHTML=D.projects.map(function(p,i){return '<a class="pcard" href="project.html?p='+encodeURIComponent(p.s)+'"><div class="im">'+pic(p.img,p.t,i)+'</div><p>'+esc(p.t)+'<small>'+esc(p.l)+'</small></p></a>'}).join('');
 var d=$('#proj-detail');
 if(d&&detail){var q=new URLSearchParams(location.search).get('p');var p=D.projects.filter(function(x){return x.s===q})[0];
  if(!p){d.innerHTML='<p class="empty">'+(D.projectError?'Projects could not be loaded. Please try again.':'Project not found.')+' <a href="projects.html">Back to Projects</a></p>';return}
  document.title=p.t+' | ARKA Remodeling';
  var scope=(p.scope||[]).filter(function(x){return String(x).trim()});
  var brief=typeof p.brief==='string'?p.brief.trim():'';
  d.innerHTML='<div class="eyebrow">'+esc(p.l)+'</div><h1>'+esc(p.t)+'</h1>'+(brief?'<div class="project-brief">'+brief.split(/\n\s*\n/).map(function(paragraph){return '<p>'+esc(paragraph).replace(/\r?\n/g,'<br>')+'</p>'}).join('')+'</div>':'')+(scope.length?'<section class="project-scope"><h2>Scope of work</h2><ul class="checks">'+scope.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></section>':'')+'<div class="btns"><a class="btn" href="contact.html#estimate">Get a Free Estimate</a><a class="btn ghost" href="tel:'+esc(D.tel)+'">Call '+esc(D.phone)+'</a><a class="btn ghost" href="projects.html">All Projects</a></div><div id="project-media"></div>';
  setProjectMetadata(p,false);
  projectHighlights(d,p);
 }
}
function mediaIdentity(url){return window.ARKAMedia.mediaIdentity(url)}
function setProjectMetadata(project,gallery){
 var title=project.t+(gallery?' — Gallery':'')+' | ARKA Remodeling';
 var description=(gallery?'View the photo gallery for ':'Explore ')+project.t+(project.l?' in '+project.l:'')+'.';
 document.title=title;
 [['meta[name="description"]','content',description],['meta[property="og:title"]','content',title],['meta[property="og:description"]','content',description],['meta[property="og:url"]','content',location.origin+location.pathname+'?p='+encodeURIComponent(project.s)],['link[rel="canonical"]','href',location.origin+location.pathname+'?p='+encodeURIComponent(project.s)]].forEach(function(x){var el=$(x[0]);if(el)el.setAttribute(x[1],x[2])});
 if(project.img){var image=$('meta[property="og:image"]');if(image)image.content=project.img}
}
function photoButton(photo,index){return '<button type="button" class="im project-photo" data-photo="'+index+'" aria-haspopup="dialog" aria-label="'+esc('Enlarge '+photo.label)+'">'+pic(photo.url,photo.label,index)+'<span class="photo-enlarge" aria-hidden="true">View larger</span></button>'}
function projectGallery(){
 var root=$('#proj-gallery');if(!root)return;
 var key=new URLSearchParams(location.search).get('p'),project=D.projects.filter(function(p){return p.s===key})[0];
 if(!project){root.innerHTML='<h1>'+(D.projectError?'Projects could not be loaded':'Project not found')+'</h1><p><a href="projects.html">Back to Projects</a></p>';return}
 setProjectMetadata(project,true);
 var photos=window.ARKAMedia.galleryPhotos(project);
 root.innerHTML='<div class="eyebrow">'+esc(project.l)+'</div><h1>'+esc(project.t)+'</h1><p><a class="btn ghost" href="project.html?p='+encodeURIComponent(project.s)+'">Back to project</a></p>'+(photos.length?'<div class="gal gallery-grid">'+photos.map(photoButton).join('')+'</div>':'<p class="empty">No gallery photos are available yet.</p>');
 projectViewer(root,photos);
}
function projectHighlights(container,project){
 var host=$('#project-media',container),images=[],highlights=(project.highlights||[]).slice();
 var gallery=project.gallery||[];
 if(!highlights.length){
  var fallback=project.mainImg||gallery[0]||project.img;
  if(fallback)highlights=[{after:fallback,before:'',title:'',fallback:true}];
 }
 function add(url,label,key){var index=images.length;images.push({url:url,label:project.t+' — '+label,group:label,groupKey:key});return index}
 highlights.forEach(function(highlight,i){
  var key='highlight-'+i;
  highlight.afterIndex=add(highlight.after,highlight.fallback?'Project photo':'After',key);
  if(highlight.before){highlight.beforeIndex=add(highlight.before,'Before',key)}
 });
 var galleryImages=window.ARKAMedia.galleryPhotos(project);
 var preview=window.ARKAMedia.previewPhotos(project,highlights);
 var galleryStart=images.length;images=images.concat(galleryImages);
 var previewHtml='<section class="project-photos" aria-label="Project gallery">'+(preview.length?'<h2>More project photos</h2><div class="gal project-preview">'+preview.map(function(photo){return photoButton(photo,galleryStart+galleryImages.findIndex(function(item){return mediaIdentity(item.url)===mediaIdentity(photo.url)}))}).join('')+'</div>':'')+(galleryImages.length?'<div class="btns"><a class="btn ghost" href="gallery.html?p='+encodeURIComponent(project.s)+'">Show more</a></div>':'<p class="empty">No additional gallery photos are available yet.</p>')+'</section>';
 if(!highlights.length){host.innerHTML=previewHtml;projectViewer(container,images);return}
 var total=highlights.length,current=0;
 function icon(name){
  var paths={previous:'<path d="m15 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',expand:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M3 3l6 6m12-6-6 6M3 21l6-6m12 6-6-6"/>'};
  return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
 }
 host.innerHTML='<section class="project-highlights" aria-label="Project highlights"><h2>Project highlights</h2>'+(project.highlightError?'<p role="status">Project highlights could not be loaded. Showing available project photos.</p>':'')+'<div class="highlight-title" id="highlight-title"></div><div class="carousel-frame"><div id="highlight-content"></div><button type="button" class="carousel-control carousel-prev" id="highlight-prev" aria-label="Previous highlight"'+(total<2?' hidden':'')+'>'+icon('previous')+'</button><button type="button" class="carousel-control carousel-next" id="highlight-next" aria-label="Next highlight"'+(total<2?' hidden':'')+'>'+icon('next')+'</button><button type="button" class="carousel-control carousel-expand" id="highlight-expand" aria-label="Expand highlight" aria-haspopup="dialog">'+icon('expand')+'</button><span class="carousel-counter" id="highlight-counter" aria-live="polite" aria-atomic="true"></span></div><p class="comparison-hint" id="comparison-hint" hidden>Drag the divider to compare before and after.</p><p class="highlight-error" role="status" hidden>An image could not be loaded. Try another highlight or view the available photos below.</p><div class="highlight-thumbnails" aria-label="Choose a project highlight">'+highlights.map(function(item,i){return '<button type="button" class="highlight-thumbnail" data-highlight="'+i+'" aria-label="'+esc('Highlight '+(i+1)+(item.title?': '+item.title:'')+(item.before?' — Before and After':''))+'" aria-pressed="false"><img src="'+esc(item.after)+'" alt="" loading="lazy">'+(item.before?'<span class="thumbnail-badge">Before / After</span>':'')+'</button>'}).join('')+'</div></section>'+previewHtml;
 var content=$('#highlight-content',host),prev=$('#highlight-prev',host),next=$('#highlight-next',host),expand=$('#highlight-expand',host),thumbs=Array.from(host.querySelectorAll('[data-highlight]'));
 var comparisonDialog=$('#comparison-viewer');if(comparisonDialog){if(comparisonDialog.open)comparisonDialog.close();comparisonDialog.remove()}
 comparisonDialog=document.createElement('dialog');comparisonDialog.id='comparison-viewer';comparisonDialog.className='project-viewer comparison-viewer';comparisonDialog.setAttribute('aria-label','Enlarged Before and After comparison');
 comparisonDialog.innerHTML='<div class="viewer-panel"><div class="viewer-toolbar"><p class="viewer-caption"></p><button type="button" class="viewer-close" aria-label="Close comparison viewer" autofocus>Close <span aria-hidden="true">×</span></button></div><div class="comparison-dialog-content"></div><p class="comparison-hint">Drag the divider or use the arrow keys to compare.</p><p class="highlight-error" role="status" hidden>An image could not be loaded. Close the viewer to try another highlight.</p></div>';
 document.body.appendChild(comparisonDialog);
 var comparisonOpener=null,comparisonOverflow='';
 $('.viewer-close',comparisonDialog).onclick=function(){comparisonDialog.close()};
 var backdropDown=false;
 comparisonDialog.addEventListener('pointerdown',function(e){backdropDown=e.target===comparisonDialog});
 comparisonDialog.addEventListener('click',function(e){if(backdropDown&&e.target===comparisonDialog)comparisonDialog.close();backdropDown=false});
 comparisonDialog.addEventListener('close',function(){document.body.style.overflow=comparisonOverflow;if(comparisonOpener&&comparisonOpener.isConnected)comparisonOpener.focus()});
 comparisonDialog.addEventListener('keydown',function(e){
  if(e.key!=='Tab')return;
  var close=$('.viewer-close',comparisonDialog),range=$('.comparison-range',comparisonDialog);
  if(e.shiftKey&&document.activeElement===close){e.preventDefault();range.focus()}
  else if(!e.shiftKey&&document.activeElement===range){e.preventDefault();close.focus()}
 });
 function openComparison(){
  var item=highlights[current];comparisonOpener=expand;comparisonOverflow=document.body.style.overflow;
  $('.viewer-caption',comparisonDialog).textContent=item.title||project.t;
  $('.highlight-error',comparisonDialog).hidden=true;
  var area=$('.comparison-dialog-content',comparisonDialog);area.innerHTML=projectComparisonMarkup(item,project.t,true);
  bindProjectComparison(area,$('.highlight-error',comparisonDialog));
  comparisonDialog.showModal();document.body.style.overflow='hidden';$('.viewer-close',comparisonDialog).focus();
 }
 function render(index,scrollThumb){
  current=index;var item=highlights[index],isMore=!item;
  $('#highlight-title',host).textContent=item&&item.title||'';$('#highlight-title',host).hidden=!(item&&item.title);
  $('.highlight-error',host).hidden=true;
  content.innerHTML=projectComparisonMarkup(item,project.t,false);
  if(!item.before){var stage=$('.comparison-stage',content);stage.insertAdjacentHTML('beforeend','<button type="button" class="highlight-image-open" data-photo="'+item.afterIndex+'" aria-label="Enlarge '+esc(project.t)+'" aria-haspopup="dialog"></button>')}
  bindProjectComparison(content,$('.highlight-error',host));
  $('#comparison-hint',host).hidden=isMore||!item.before;
  expand.hidden=isMore;expand.removeAttribute('data-photo');
  if(item){expand.setAttribute('aria-label',item.before?'Expand Before and After comparison':'Enlarge project photo');if(!item.before)expand.setAttribute('data-photo',item.afterIndex)}
  expand.onclick=item&&item.before?openComparison:null;
  prev.disabled=current===0;next.disabled=current===total-1;
  $('#highlight-counter',host).textContent=isMore?'More photos':(current+1)+' / '+highlights.length;
  thumbs.forEach(function(thumb,i){thumb.setAttribute('aria-pressed',String(i===current))});
  if(scrollThumb){var selected=thumbs[index],strip=$('.highlight-thumbnails',host);if(selected.offsetLeft<strip.scrollLeft)strip.scrollLeft=selected.offsetLeft;else if(selected.offsetLeft+selected.offsetWidth>strip.scrollLeft+strip.clientWidth)strip.scrollLeft=selected.offsetLeft+selected.offsetWidth-strip.clientWidth}
  if(document.activeElement===prev&&prev.disabled||document.activeElement===next&&next.disabled)thumbs[index].focus({preventScroll:true});
 }
 prev.onclick=function(){if(current>0)render(current-1,true)};next.onclick=function(){if(current<total-1)render(current+1,true)};
 thumbs.forEach(function(thumb,i){
  thumb.onclick=function(){render(i,true)};
  thumb.addEventListener('keydown',function(e){var index=i;if(e.key==='ArrowRight')index=(i+1)%total;else if(e.key==='ArrowLeft')index=(i+total-1)%total;else if(e.key==='Home')index=0;else if(e.key==='End')index=total-1;else return;e.preventDefault();render(index,true);thumbs[index].focus({preventScroll:true})});
 });
 render(0,false);projectViewer(container,images);
}
function projectComparisonMarkup(item,title,expanded){
 return '<div class="comparison-stage'+(expanded?' comparison-full':'')+'" style="--reveal:50%"><img class="highlight-image" src="'+esc(item.after)+'" alt="'+esc(title+(item.fallback?' — Project photo':' — After'))+'">'+(item.before?'<img class="highlight-image comparison-before" src="'+esc(item.before)+'" alt="'+esc(title+' — Before')+'"><span class="comparison-label before-label">Before</span><span class="comparison-label after-label">After</span><span class="comparison-divider" aria-hidden="true"><span>↔</span></span><input class="comparison-range" type="range" min="0" max="100" value="50" aria-label="Before and after comparison" aria-valuetext="Before 50%, After 50%">':(!item.fallback?'<span class="comparison-label after-label">After</span>':''))+'</div>';
}
function bindProjectComparison(area,error){
 var stage=$('.comparison-stage',area),range=$('.comparison-range',area);
 if(range){
  range.oninput=function(){stage.style.setProperty('--reveal',range.value+'%');range.setAttribute('aria-valuetext','Before '+range.value+'%, After '+(100-Number(range.value))+'%')};
  function move(e){var box=range.getBoundingClientRect();range.value=String(Math.round(Math.max(0,Math.min(100,(e.clientX-box.left)/box.width*100))));range.oninput()}
  range.onpointerdown=function(e){if(e.button!==0)return;e.preventDefault();range.focus({preventScroll:true});range.setPointerCapture(e.pointerId);move(e)};
  range.onpointermove=function(e){if(range.hasPointerCapture(e.pointerId))move(e)};
  range.onpointerup=function(e){if(range.hasPointerCapture(e.pointerId))range.releasePointerCapture(e.pointerId)};
 }
 area.querySelectorAll('.highlight-image').forEach(function(img){img.onerror=function(){error.hidden=false};if(img.complete&&!img.naturalWidth)img.onerror()});
}
/* Project photos use a native modal dialog for background inertness and focus containment. */
function projectViewer(container,images){
 var old=$('#project-viewer');if(old){if(old.open)old.close();old.remove()}
 if(!images.length)return;
 var dialog=document.createElement('dialog');
 dialog.id='project-viewer';dialog.className='project-viewer';
 dialog.setAttribute('aria-label','Project photo viewer');
 dialog.innerHTML='<div class="viewer-panel"><div class="viewer-toolbar"><p class="viewer-caption" aria-live="polite" aria-atomic="true"></p><button type="button" class="viewer-close" aria-label="Close image viewer" autofocus>Close <span aria-hidden="true">×</span></button></div><div class="viewer-stage"></div><p class="viewer-error" role="status" hidden>This image could not be loaded. Try another photo or close the viewer.</p><div class="viewer-navigation"><button type="button" class="viewer-prev" aria-label="Previous photo">← Previous</button><button type="button" class="viewer-next" aria-label="Next photo">Next →</button></div></div>';
 document.body.appendChild(dialog);
 var stage=$('.viewer-stage',dialog),caption=$('.viewer-caption',dialog),error=$('.viewer-error',dialog);
 var close=$('.viewer-close',dialog),prev=$('.viewer-prev',dialog),next=$('.viewer-next',dialog);
 var index=0,opener=null,overflow='',activeImages=images;
 $('.viewer-navigation',dialog).hidden=activeImages.length<2;
 function show(n){
  if(n<0||n>=activeImages.length)return;
  index=n;var photo=activeImages[index];
  caption.textContent=photo.group+' · '+(index+1)+' of '+activeImages.length;
  prev.disabled=index===0;next.disabled=index===activeImages.length-1;
  if(document.activeElement===prev&&prev.disabled||document.activeElement===next&&next.disabled)close.focus();
  error.hidden=true;
  var img=document.createElement('img');img.alt=photo.label;
  img.onerror=function(){if(stage.firstChild!==img)return;img.hidden=true;error.hidden=false};
  stage.replaceChildren(img);img.src=photo.url;
 }
 var touchStart=null;
 stage.addEventListener('touchstart',function(e){if(e.touches.length===1)touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY};else touchStart=null},{passive:true});
 stage.addEventListener('touchend',function(e){if(!touchStart)return;var t=e.changedTouches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y;touchStart=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)show(index+(dx<0?1:-1))},{passive:true});
 close.onclick=function(){dialog.close()};
 prev.onclick=function(){show(index-1)};next.onclick=function(){show(index+1)};
 dialog.addEventListener('keydown',function(e){
  if(e.key==='ArrowLeft'){e.preventDefault();show(index-1)}
  if(e.key==='ArrowRight'){e.preventDefault();show(index+1)}
  if(e.key==='Tab'){
   var buttons=[close,prev,next].filter(function(b){return !b.disabled&&!b.closest('[hidden]')});
   var first=buttons[0],last=buttons[buttons.length-1];
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
 });
 var backdropDown=false;
 dialog.addEventListener('pointerdown',function(e){backdropDown=e.target===dialog});
 dialog.addEventListener('click',function(e){if(e.target===dialog&&backdropDown)dialog.close();backdropDown=false});
 dialog.addEventListener('close',function(){document.body.style.overflow=overflow;if(opener&&opener.isConnected)opener.focus()});
 container.onclick=function(e){
   var button=e.target.closest('[data-photo]');if(!button||!container.contains(button))return;
   opener=button;overflow=document.body.style.overflow;
   var selected=images[Number(button.dataset.photo)];if(!selected)return;
   activeImages=images.filter(function(photo){return (photo.groupKey||photo.group)===(selected.groupKey||selected.group)});
   $('.viewer-navigation',dialog).hidden=activeImages.length<2;
   show(activeImages.indexOf(selected));
   dialog.showModal();document.body.style.overflow='hidden';close.focus();
 };
}

function reviews(){
 var r=$('#reviews');if(!r)return;
 var sa=$('#see-all-reviews');if(sa)sa.href=D.googleReview;
 var link='<a class="btn ghost" href="'+esc(D.googleReview)+'" target="_blank" rel="noopener">See all reviews on Google</a>';
 if(!D.reviews||!D.reviews.length){r.innerHTML='<article><p>Read what homeowners say about working with ARKA on Google.</p><footer>'+link+'</footer></article>';return}
 r.innerHTML=D.reviews.slice(0,3).map(function(x){
  return '<article><div class="stars">'+new Array(Math.max(0,Math.min(5,Math.round(x.st)))+1).join('&#9733;')+'</div><p class="rv-text">&ldquo;'+esc(x.t)+'&rdquo;</p><footer>'+esc(x.n)+'<small>Google review</small></footer></article>';
 }).join('');
}
function team(){
 var t=$('#team');if(!t||!D.team||!D.team.length)return;
 t.innerHTML=D.team.map(function(x,i){return '<div class="person"><div class="im">'+pic(x.img,'Photo: '+x.n,i)+'</div><div class="role">'+esc(x.r)+'</div><h3>'+esc(x.n)+'</h3><p>'+esc(x.b)+'</p></div>'}).join('');
}
function areas(){
 var a=$('#areas');if(!a)return;
 a.innerHTML=D.cities.pri.map(function(c){return '<span class="pill pri">'+esc(c)+'</span>'}).join('')+D.cities.more.map(function(c){return '<span class="pill">'+esc(c)+'</span>'}).join('');
}
/* Reels are public metadata from the last successful scheduled sync. */
var reelRequest=null;
function build(){
 var b=$('#build');if(!b)return;
 if(!reelRequest)reelRequest=cmsLayer.then(function(layer){return layer.latestReels()});
 reelRequest.then(function(reels){
  if(b.dataset.rendered==='true')return;b.dataset.rendered='true';
  if(!reels.length){b.innerHTML='<p class="empty">Follow along on Instagram for new project videos.</p>';return}
  b.innerHTML=reels.map(function(reel){return '<article class="reel"><blockquote class="instagram-media" data-instgrm-permalink="'+esc(reel.permalink)+'" data-instgrm-version="14"><a href="'+esc(reel.permalink)+'" target="_blank" rel="noopener">Watch this reel on Instagram</a></blockquote><a class="reel-fallback" href="'+esc(reel.permalink)+'" target="_blank" rel="noopener">Watch reel on Instagram ↗</a></article>'}).join('');
  if(window.instgrm&&window.instgrm.Embeds)window.instgrm.Embeds.process();
  else{var script=$('#instagram-embed-loader');if(!script){script=document.createElement('script');script.id='instagram-embed-loader';script.src='https://www.instagram.com/embed.js';script.async=true;document.head.appendChild(script)}script.onload=function(){if(window.instgrm&&window.instgrm.Embeds)window.instgrm.Embeds.process()}}
 }).catch(function(error){console.error('Instagram reels could not be loaded',error);b.innerHTML='<p class="empty">Reels could not be loaded. <a href="https://www.instagram.com/arkaremodeling/reels/" target="_blank" rel="noopener">Watch on Instagram</a></p>'});
}
function links(){
 var as=document.querySelectorAll('a');
 for(var i=0;i<as.length;i++){var a=as[i],h=a.getAttribute('href')||'';
  if(h==='#'&&/review/i.test(a.textContent)&&D.googleReview){a.href=D.googleReview;a.target='_blank';a.rel='noopener'}
  if(/^https:\/\/www\.pinterest\.com\/?$/.test(h)&&D.pinterest)a.href=D.pinterest;
 }
}
/* ===== blog ===== */
function txt(n){return (n.nodes||[]).map(function(c){return c.type==='TEXT'?esc(c.textData&&c.textData.text):txt(c)}).join('')}
function rich(nodes){
 return (nodes||[]).map(function(n){
  if(n.type==='HEADING')return '<h2>'+txt(n)+'</h2>';
  if(n.type==='PARAGRAPH')return '<p>'+txt(n)+'</p>';
  if(n.type==='BLOCKQUOTE')return '<blockquote>'+txt(n)+'</blockquote>';
  if(n.type==='BULLETED_LIST')return '<ul>'+(n.nodes||[]).map(function(l){return '<li>'+txt(l)+'</li>'}).join('')+'</ul>';
  if(n.type==='ORDERED_LIST')return '<ol>'+(n.nodes||[]).map(function(l){return '<li>'+txt(l)+'</li>'}).join('')+'</ol>';
  return '';}).join('');
}
function fdate(s){try{return new Date(s).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'})}catch(e){return ''}}
function blog(){
 var f=$('#blog-feed'),a=$('#blog-post');
 if(f){
  var lim=parseInt(f.getAttribute('data-limit')||'20',10);
  f.innerHTML='<p class="loading">Loading articles&hellip;</p>';
  Promise.all([api('POST','/blog/v3/posts/query',{query:{sort:[{fieldName:'firstPublishedDate',order:'DESC'}],cursorPaging:{limit:lim}}}),api('POST','/blog/v3/categories/query',{query:{paging:{limit:100}}}).catch(function(){return{categories:[]}})]).then(function(r){
   var cats={};(r[1].categories||[]).forEach(function(c){cats[c.id]=c.label});
   var ps=r[0].posts||[];
   if(!ps.length){f.innerHTML='<p class="empty">New articles are coming soon.</p>';return}
   f.innerHTML=ps.map(function(p){return '<a class="post" href="article.html?slug='+encodeURIComponent(p.slug)+'"><span class="tag">'+esc(cats[(p.categoryIds||[])[0]]||'Homeowner Resources')+'</span><h3>'+esc(p.title)+'</h3><span class="date">'+fdate(p.firstPublishedDate)+'</span><span class="more" style="font-family:var(--ff-ui);font-size:.7rem;letter-spacing:.15em;text-transform:uppercase;font-weight:700;color:var(--navy)">Read article &rarr;</span></a>'}).join('');
  }).catch(function(){f.innerHTML='<p class="empty">Articles are unavailable right now. Please check back soon.</p>'});
 }
 if(a){
  var sl=new URLSearchParams(location.search).get('slug');
  if(!sl){a.innerHTML='<p class="empty">Article not found. <a href="homeowner-resources.html">Back to Homeowner Resources</a></p>';return}
  api('GET','/blog/v3/posts/slugs/'+encodeURIComponent(sl)+'?fieldsets=RICH_CONTENT&fieldsets=CONTENT_TEXT').then(function(r){
   var p=r.post;document.title=p.title+' | ARKA Remodeling';
   a.innerHTML='<div class="eyebrow">Homeowner Resources &middot; '+fdate(p.firstPublishedDate)+'</div><h1 style="font-size:clamp(2rem,4.5vw,3.2rem)">'+esc(p.title)+'</h1>'+rich(p.richContent&&p.richContent.nodes)+'<div class="btns"><a class="btn" href="contact.html#estimate">Get a Free Estimate</a><a class="btn ghost" href="homeowner-resources.html">All articles</a></div>';
  }).catch(function(){a.innerHTML='<p class="empty">Article not found. <a href="homeowner-resources.html">Back to Homeowner Resources</a></p>'});
 }
}
/* ===== estimate form ===== */
var formBound=false;
function form(){
 var f=$('#est-form');if(!f)return;
 var sel=$('#f-service');if(sel){var cur=sel.value;sel.innerHTML='<option value="">Select a service</option>'+D.services.map(function(s){return '<option>'+esc(s.n)+'</option>'}).join('');sel.value=cur}
 if(formBound)return;formBound=true;
 f.addEventListener('submit',function(e){
  e.preventDefault();
  var m=$('#f-msg'),b=f.querySelector('button');
  var ph=f.phone.value.replace(/\D/g,'');if(ph.length===10)ph='1'+ph;
  var v={};v[CFG.t.first]=f.first.value.trim();v[CFG.t.last]=f.last.value.trim();v[CFG.t.email]=f.email.value.trim();v[CFG.t.phone]='+'+ph;v[CFG.t.service]=f.service.value;
  if(f.details.value.trim())v[CFG.t.details]=f.details.value.trim();
  b.disabled=true;m.className='msg';m.textContent='Sending…';
  api('POST','/form-submission-service/v4/submissions',{submission:{formId:CFG.formId,submissions:v}}).then(function(){
   f.reset();m.className='msg ok';m.textContent='Thank you! Our team will contact you shortly to schedule your free estimate.';b.disabled=false;
  }).catch(function(){m.className='msg err';m.innerHTML='We could not send your request. Please check your details or call us at <a href="tel:'+esc(D.tel)+'">'+esc(D.phone)+'</a>.';b.disabled=false});
 });
}
function paint(detail){chrome();hero();services();projects(detail);if(detail)projectGallery();reviews();team();areas();build();links();form()}
document.addEventListener('DOMContentLoaded',function(){
 mediaLayer.then(function(media){
  window.ARKAMedia=media;
  paint(false);blog();
  var root=$('#proj-detail')||$('#proj-gallery');if(root)root.innerHTML='<p class="empty" role="status">Loading project…</p>';
  loadCMS().then(function(){paint(true)},function(error){console.error('Site content could not be loaded',error);D.projectError=true;paint(true)});
 }).catch(function(error){console.error('Site could not be initialized',error);var root=$('#proj-detail')||$('#proj-gallery');if(root)root.textContent='Project photos could not be loaded. Please try again.'});
});
})();
