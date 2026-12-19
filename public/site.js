const $ = selector => document.querySelector(selector)
const all = selector => Array.from(document.querySelectorAll(selector))
// Venue opening hours, Monday first.
const hours = [
 ['09:30','22:30'], ['08:00','23:00'], ['10:00','01:00'],
 ['08:00','23:00'], ['10:00','02:00'], ['10:00','02:00'], ['09:30','22:30']
]
const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Nicosia', weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
function renderWeek(lang){
 const parts=Object.fromEntries(clock.formatToParts(new Date()).map(o=>[o.type,o.value]))
 const tr=lang==='tr'
 const names=tr ? ['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'] :
    ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
 const day=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(parts.weekday)
 const [open,close]=hours[day]
 const [yOpen,yClose]=hours[(day+6)%7]
 const afterMidnight=yClose<yOpen && parts.hour+':'+parts.minute < yClose
 $('#today').textContent=afterMidnight ? (tr ? 'Kapanış '+yClose : 'Open until '+yClose) :
    (tr?'Bugün ':'Today ')+open+' – '+close
 $('#week').replaceChildren(...hours.map(([from,to],i)=>{
   const el=document.createElement('div')
   if(i===day)el.setAttribute('aria-current','date')
   el.innerHTML='<h3>'+names[i]+'</h3><span>'+from+' – '+to+'</span>'
   return el
 }))
}
setInterval(()=>renderWeek(document.documentElement.lang),60000)
window.addEventListener('pageshow',()=>renderWeek(document.documentElement.lang))
const categories=all('.filters button')
categories.forEach(btn=>btn.onclick=()=>{
 categories.forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(b===btn))
   document.getElementById(b.getAttribute('aria-controls')).hidden=b!==btn
   all('.dish img')[i].hidden=b!==btn
 })
})

const film=$('.film'), video=$('.scene'), playback=$('#playback'), expand=$('#expand')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let autoPlay=!reduced.matches && !navigator.connection?.saveData
let inView=true
const isLarge=()=>document.fullscreenElement===film || film.classList.contains('large')
function syncControls(){
 const tr=document.documentElement.lang==='tr'
 const playing=!video.paused
 film.classList.toggle('playing',playing)
 film.classList.toggle('expanded',isLarge())
 playback.setAttribute('aria-label',playing?(tr?'Filmi duraklat':'Pause film'):(tr?'Filmi oynat':'Play film'))
 expand.setAttribute('aria-label',isLarge()?(tr?'Küçült':'Exit full screen'):(tr?'Filmi büyüt':'Full screen'))
}
// The browser may discard its video surface off screen. Leave a decoded still
// above that surface until a frame from this playback has actually been painted.
let generation=0, frameRequest=null
function showCover(){
 generation++
 if(frameRequest!==null)video.cancelVideoFrameCallback(frameRequest)
 frameRequest=null
 film.classList.remove('has-frame')
}
function waitForFrame(){
 if(video.paused || film.classList.contains('has-frame') || frameRequest!==null)return
 const active=generation
 const reveal=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(active===generation && !video.paused && video.readyState>=2){
     film.classList.add('has-frame')
   }
 }))
 if(video.requestVideoFrameCallback){
   frameRequest=video.requestVideoFrameCallback(()=>{frameRequest=null;reveal()})
 }else if(video.readyState>=3){
   reveal()
 }
}
function wantsFilm(){
 return autoPlay && !document.body.classList.contains('cafe') && !document.querySelector("dialog[open]") && (inView || isLarge()) && !document.hidden
}
function runFilm(){
 if(!wantsFilm()){
   if(!inView || document.hidden || autoPlay)showCover()
   video.pause()
   return
 }
 const active=generation
 video.muted=true
 video.play().then(()=>{
   if(active===generation)waitForFrame()
 }).catch(()=>{
   if(active===generation){showCover();syncControls()}
 })
}
playback.onclick=()=>{autoPlay=video.paused;runFilm()}
video.onplay=syncControls
video.onpause=()=>{
 if(autoPlay && video.paused)showCover()
 syncControls()
}
video.onplaying=waitForFrame
video.onwaiting=video.onemptied=video.onseeking=showCover
video.onseeked=waitForFrame
video.onerror=()=>{showCover();film.classList.add('failed')}
// Some mobile browsers suspend decoding independently of the page.
window.addEventListener('pageshow',runFilm)
function sizeChange(){
 syncControls()
 document.body.classList.toggle('cinema',film.classList.contains('large'))
 if(!isLarge())expand.focus({preventScroll:true})
 runFilm()
}
expand.onclick=async()=>{
 if(document.fullscreenElement===film) return document.exitFullscreen()
 if(!film.classList.contains('large') && film.requestFullscreen){
  try {await film.requestFullscreen();return} catch {}
 }
 film.classList.toggle('large')
 sizeChange()
}
document.addEventListener('fullscreenchange',sizeChange)
document.addEventListener('keydown',e=>{
 if(e.key==='Escape' && film.classList.contains('large'))expand.click()
 if(e.key==='Tab' && film.classList.contains('large')){
   e.preventDefault()
   ;(document.activeElement===expand?playback:expand).focus()
 }
})
reduced.addEventListener('change',e=>{if(e.matches){autoPlay=false;runFilm()}})
document.addEventListener('visibilitychange',runFilm)
new IntersectionObserver(entries=>{
 inView=entries[entries.length-1].isIntersecting
 runFilm()
},{rootMargin:'160px 0px'}).observe(film)
new IntersectionObserver(entries=>{
 if(entries[entries.length-1].isIntersecting && wantsFilm() && video.paused)runFilm()
}).observe(film)
const languages = all('.lang button')
const localizable = [
  ['en', 'textContent'], ['alt', 'alt'], ['label', 'aria-label']
].flatMap(([key, attr]) => all('[data-'+key+']').map(el => ({
  el, attr, tr: attr === 'textContent' ? el.textContent : el.getAttribute(attr), en: el.dataset[key]
})))
function translate(lang){
  document.documentElement.lang = lang
  renderWeek(lang)
  renderPosters()
  syncSong()
  syncControls()
  localizable.forEach(item => {
    if(item.attr === 'textContent') item.el.textContent = item[lang]
    else item.el.setAttribute(item.attr, item[lang])
  })
  languages.forEach(b => b.setAttribute('aria-pressed', String(b.lang === lang)))
  all('.booking').forEach(b => b.setAttribute('aria-label', b.querySelector('span').textContent))
  try { localStorage.setItem('soulist-language',lang) } catch {}
}
languages.forEach(b => b.onclick = () => translate(b.lang))
let current = 'tr'
try { if(localStorage.getItem('soulist-language') === 'en') current='en' } catch {}

const toggle = $('.hamburger')
const nav = $('nav')
function toggleNav(open){
  toggle.setAttribute('aria-expanded',String(open))
  nav.classList.toggle('open',open)
}
toggle.onclick = () => toggleNav(!nav.classList.contains('open'))
document.addEventListener('click', e => {
  if(!toggle.contains(e.target)) toggleNav(false)
})
document.addEventListener('keydown',e=>{
  if(e.key === 'Escape' && nav.classList.contains('open')) {
    toggleNav(false)
    toggle.focus()
  }
})
matchMedia('(max-width:900px)').addEventListener('change',()=>toggleNav(false))
all('[data-open]').forEach(b => b.onclick = () => {
  if(nav.contains(b) && nav.classList.contains('open')) toggle.focus()
  toggleNav(false)
  if(b.dataset.open==='reserve'){selectedShow=null;prepareBooking()}
  document.getElementById(b.dataset.open).showModal()
  video.pause()
})
all('dialog').forEach(d => {
  d.addEventListener('close',runFilm)
  d.querySelector('.close').onclick = () => d.close()
  d.onclick = e => {
    if(e.target !== d) return
    const r = d.getBoundingClientRect()
    if(d.id === 'viewer' || e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) d.close()
  }
})

function carousel(root, count, render){
  let active = 0
  function select(n){
    active = (n + count) % count
    render(active)
  }
  root.querySelector('.next').onclick = () => select(active + 1)
  root.querySelector('.prev').onclick = () => select(active - 1)
  root.onkeydown = e => {
    if(e.key === 'ArrowLeft') select(active-1)
    if(e.key === 'ArrowRight') select(active+1)
  }
  let start
  root.addEventListener('touchstart',e=>start=e.touches[0],{passive:true})
  root.addEventListener('touchend',e=>{
    if(!start) return
    const dx = e.changedTouches[0].clientX - start.clientX
    const dy = e.changedTouches[0].clientY - start.clientY
    if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5) select(active - Math.sign(dx))
    start=null
  },{passive:true})
  return select
}
const viewer=$('#viewer')
const pictures=all('.grid img')
const showImage=carousel(viewer,pictures.length,i=>{
  $('#viewer img').src=pictures[i].dataset.full
  $('#viewer img').alt=pictures[i].alt
})
pictures.forEach((img,i)=>img.parentElement.onclick=()=>{
  showImage(i)
  viewer.showModal()
  video.pause()
})

// Booking requests are composed locally. The visitor sends the message inside WhatsApp.
const bookingDate=$('#booking-date'), arrival=$('#arrival'), send=$('#send')
const venueTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Nicosia',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const localTime=()=>{
 const c=Object.fromEntries(venueTime.formatToParts(new Date()).map(part=>[part.type,part.value]))
 return {date:[c.year,c.month,c.day].join('-'),minutes:Number(c.hour)*60+Number(c.minute)}
}
const dayAt = iso=>new Date(iso+'T12:00:00Z')
const offsetDate=(iso,n)=>new Date(dayAt(iso).getTime()+n*86400000).toISOString().slice(0,10)
const dayIndex=iso=>(dayAt(iso).getUTCDay()+6)%7
const asMinutes=s=>Number(s.slice(0,2))*60+Number(s.slice(-2))
const formatDay=(iso,withYear=false)=>dayAt(iso).toLocaleDateString(document.documentElement.lang==='tr'?'tr-TR':'en-GB',
 {timeZone:'UTC',month:'long',day:'numeric',weekday:'long',year:withYear?'numeric':undefined})
function slots(iso,now){
 if(!iso || iso<now.date)return []
 const i=dayIndex(iso)
 const [open,close]=hours[i].map(asMinutes)
 const [prevStart,prevEnd]=hours[(i+6)%7].map(asMinutes)
 const times=[]
 const announced=program.concerts.filter(g=>g.date===iso).map(g=>asMinutes(g.time))
 for(let m=0;m<1440;m++) {
  if(m%30 && !announced.includes(m))continue
  if(iso===now.date && m<=now.minutes)continue
  // A post-midnight arrival belongs to the calendar date printed in the message.
  if((prevStart>prevEnd && m<prevEnd)||(m>=open && (close<open || m<close))){
   times.push(String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'))
  }
 }
 return times
}
function updateLink(){
 const d=bookingDate.value, t=arrival.value, guests=Number($('#guests').value)
 const tr=document.documentElement.lang==='tr'
 const name=$('#guest').value.trim().replace(/\s+/g,' ')
 if(!d || !t){send.removeAttribute('href');return}
 const body=tr
  ? ['Merhaba Alper, The Soulist’te masa ayırtmak istiyorum.',formatDay(d,true)+' · Saat '+t+' · '+guests+' kişi',name?'İsim: '+name:'','Müsaitlik durumunu teyit edebilir misiniz?']
  : ['Hi Alper, I’d like to book a table at The Soulist.',formatDay(d,true)+' · '+t+' · '+guests+(guests===1?' guest':' guests'),name?'Name: '+name:'','Could you please confirm availability?']
 if(selectedShow && selectedShow.date===d)body.splice(1,0,selectedShow.title+' · '+selectedShow.time)
 send.href='https://wa.me/905488398994?text='+encodeURIComponent(body.filter(Boolean).join('\n'))
}
function selectDate(d,now=localTime()){
 const times=slots(d,now)
 bookingDate.min=now.date
 bookingDate.value=d
 const today=d===now.date, tomorrow=d===offsetDate(now.date,1)
 $('#day0').disabled=slots(now.date,now).length===0
 $('#day0').setAttribute('aria-pressed',today)
 $('#day1').setAttribute('aria-pressed',tomorrow)
 $('.calendar').classList.toggle('selected',!today && !tomorrow)
 $('#chosen-date').textContent=formatDay(d,d.slice(0,4)!==now.date.slice(0,4))
 const concert=selectedShow?.date===d ? selectedShow : null
 const start=concert?.time||program.concerts.find(g=>g.date===d)?.time
 $('#music-hint').hidden=!start
 $('#show-hour').textContent=start||''
 $('#selected-show').hidden=!concert
 $('#selected-show').textContent=concert?.title||''
 arrival.replaceChildren(...times.map(time=>new Option(time,time)))
 arrival.value=concert && times.includes(concert.time) ? concert.time : times.find(t=>t>='21:00')||times[0]||''
 $('#booking-error').hidden=true
 updateLink()
}
function prepareBooking(){
 const now=localTime()
 const previous=arrival.value
 const date=bookingDate.value
 const keep=slots(date,now).includes(previous)
 selectDate(keep?date:slots(now.date,now).length?now.date:offsetDate(now.date,1),now)
 if(keep){arrival.value=previous;updateLink()}
 $('#reserve').scrollTop=0
}
$('#day0').onclick=()=>selectDate(localTime().date)
$('#day1').onclick=()=>selectDate(offsetDate(localTime().date,1))
bookingDate.onchange=()=>{
 const now=localTime()
 if(slots(bookingDate.value,now).length)selectDate(bookingDate.value,now)
 else selectDate(slots(now.date,now).length?now.date:offsetDate(now.date,1),now)
}
function party(delta){
 const n=Math.max(1,Number($('#guests').value)+delta)
 $('#guests').value=String(n)
 $('#less').disabled=n===1
 updateLink()
}
$('#less').onclick=()=>party(-1)
$('#more').onclick=()=>party(1)
$('#guest').oninput=arrival.onchange=updateLink
$('#guest').onkeydown=e=>{if(e.key==='Enter')e.target.blur()}
send.onclick=e=>{
 const now=localTime()
 if(!slots(bookingDate.value,now).includes(arrival.value)){
  e.preventDefault()
  prepareBooking()
  const msg=$('#booking-error')
  msg.textContent=document.documentElement.lang==='tr'?'Seçtiğiniz saat geçti. Güncel tarih ve saati kontrol edin.':'That time has passed. Please check the new date and time.'
  msg.hidden=false
  return
 }
 updateLink()
}

function flipRecord(){
 const b=document.body.classList.toggle('cafe')
 $('#flip').setAttribute('aria-pressed',String(b))
 $('.turntable').dispatchEvent(new Event('sidechange'))
 runFilm()
}
const song=$('#anniversary'),turntable=$('.turntable')
const songButtons=[$('#vinyl'),$('#song-title')]
function syncSong(){
 const active=!song.paused && !song.ended
 turntable.classList.toggle('on-air',active)
 const action=document.documentElement.lang==='tr'
  ? 'I Came for Coffee şarkısını '+(active?'duraklat':song.currentTime&&!song.ended?'devam ettir':'çal')
  : (active?'Pause':song.currentTime&&!song.ended?'Resume':'Play')+' I Came for Coffee'
 songButtons.forEach(button=>button.setAttribute('aria-label',action))
}
function showSongError(){
 $('#song-error').textContent=document.documentElement.lang==='tr'?'Şarkı açılamadı. Tekrar dokunun.':'Could not play. Tap to retry.'
 $('#song-error').hidden=false
}
function toggleSong(){
 $('#song-error').hidden=true
 if(!song.paused){song.pause();syncSong();return}
 if(song.error)song.load()
 if(song.ended)song.currentTime=0
 song.play().catch(error=>{if(error.name!=='AbortError')showSongError();syncSong()})
}
songButtons.forEach(button=>button.addEventListener('click',toggleSong))
for(const event of ['play','playing','pause','ended','error','emptied'])song.addEventListener(event,syncSong)
song.addEventListener('timeupdate',()=>{
 const seconds=Math.floor(song.currentTime)
 $('#elapsed').textContent=song.ended?'3:59':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
})
song.addEventListener('ended',()=>{$('#elapsed').textContent='3:59'})
window.addEventListener('pagehide',()=>song.pause())
$('#flip').addEventListener('click',flipRecord)

let selectedShow=null
const rail=$('#posters'), posterView=$('#poster-view')
function nextShows(){
 const now=localTime()
 return program.concerts.filter(g=>g.date>now.date||g.date===now.date&&asMinutes(g.time)>now.minutes)
  .sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
}
function openBooking(g){
 if(posterView.open)posterView.close()
 if(!g.date){
  selectedShow=null
  prepareBooking()
  $('#reserve').showModal()
  video.pause()
  return
 }
 const now=localTime()
 if(!slots(g.date,now).length || g.date===now.date && asMinutes(g.time)<=now.minutes){renderPosters();return}
 selectedShow=g
 selectDate(g.date,now)
 $('#reserve').showModal()
 $('#reserve').scrollTop=0
 video.pause()
}
function syncRail(){
 const max=rail.scrollWidth-rail.clientWidth
 $('.paging').hidden=max<2
 $('#prev-gig').disabled=rail.scrollLeft<2
 $('#next-gig').disabled=rail.scrollLeft>=max-2
}
function renderPosters(){
 const tr=document.documentElement.lang==='tr', gigs=nextShows()
 const schedule=gigs.length>0
 $('#lineup-title').textContent=schedule?(tr?'Haftalık program':'Weekly schedule'):(tr?'Sahnenin sesi':'Our sound')
 const cards=(schedule?gigs:program.genres).map((g,index)=>{
  const item=document.createElement('article')
  item.setAttribute('role','listitem')
  item.innerHTML='<button class="poster" aria-haspopup="dialog"><span class="art"><img loading="lazy" alt=""></span><span class="enlarge"><svg viewBox="0 0 24 24"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg></span></button><div class="gig-date"><time></time><b></b></div><button class="ticket" aria-haspopup="dialog"><svg><use href="#wa"/></svg><span></span></button>'
  const poster=item.querySelector('.poster'),art=item.querySelector('.art'),book=item.querySelector('.ticket')
  art.querySelector('img').src=g.image
  let detail='The Soulist · Alsancak, '+(tr?'Girne':'Kyrenia')+' · KKTC'
  if(!schedule){
   art.classList.add('sleeve','vol-'+(index+1))
   art.style.setProperty('--paper',g.ink)
   art.insertAdjacentHTML('beforeend','<span class="mast">THE SOULIST <i>✦</i> LIVE</span><strong lang="en"></strong><span class="stamp">ALSANCAK &nbsp; ✦ &nbsp; KKTC</span><small>VOL. 0'+(index+1)+'</small>')
   art.querySelector('strong').textContent=g.lines.join('\n')
   item.querySelector('.gig-date').remove()
   book.remove()
  }else{
   const name=document.createElement('h3')
   name.textContent=g.title
   poster.after(name)
   detail=formatDay(g.date)+' · '+g.time
   item.querySelector('time').dateTime=g.date+'T'+g.time
   item.querySelector('time').textContent=dayAt(g.date).toLocaleDateString(tr?'tr-TR':'en-GB',{timeZone:'UTC',weekday:'short',month:'short',day:'numeric'})
   item.querySelector('.gig-date b').textContent=g.time
  }
  const desc=g.title+', '+detail
  poster.setAttribute('aria-label',(tr?'Afişi büyüt, ':'Enlarge poster, ')+desc)
  const label=tr?'Masa ayırt':'Book a table'
  book.setAttribute('aria-label',label+', '+desc)
  book.querySelector('span').textContent=label
  book.onclick=()=>openBooking(g)
  poster.onclick=()=>{
   $('#large-art').replaceChildren(art.cloneNode(true))
   $('#show-name').textContent=g.title
   $('#show-time').textContent=detail
   $('#show-book').onclick=()=>openBooking(g)
   posterView.showModal()
   posterView.scrollTop=0
   video.pause()
  }
  return item
 })
 rail.replaceChildren(...cards)
 requestAnimationFrame(syncRail)
}
function pageBy(n){
 if(rail.firstChild)rail.scrollBy({left:n*(rail.firstChild.offsetWidth+parseFloat(getComputedStyle(rail).columnGap)),behavior:reduced.matches?'instant':'smooth'})
}
$('#next-gig').onclick=()=>pageBy(1)
$('#prev-gig').onclick=()=>pageBy(-1)
rail.addEventListener('scroll',syncRail,{passive:true})
new ResizeObserver(syncRail).observe(rail)
translate(current)
let lastShows=JSON.stringify(nextShows())
setInterval(()=>{
 const currentShows=JSON.stringify(nextShows())
 if(lastShows!==currentShows){lastShows=currentShows;renderPosters()}
},60000)
