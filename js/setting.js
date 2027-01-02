/* Menu pengaturan mengambang (kanan atas) dan mode terang/gelap */
(()=>{
const akar=document.documentElement,kotak=document.createElement('div');
kotak.id='set';document.body.append(kotak);
let buka=false;
const gelap=()=>akar.dataset.theme==='dark';
const tombol=(k,ikon,label)=>`<button type="button" data-s="${k}"><i class="fa-solid fa-${ikon}" aria-hidden="true"></i> ${label}</button>`;
function gambar(){
  kotak.innerHTML=`<button type="button" class="roda" data-s="buka" aria-label="Pengaturan" aria-expanded="${buka}"><i class="fa-solid fa-gear" aria-hidden="true"></i></button>${buka?`<div class="panel"><div class="saya"><img src="assets/images/profile/avatar-default.webp" alt="" onerror="this.onerror=null;this.src='assets/images/profile/avatar-placeholder.svg'"><span><b>${esc(D.user.nama||D.user.username||'')}</b><small>${esc(D.user.role||'')}</small></span></div>
  ${admin()?tombol('log','clock-rotate-left','Log'):''}${tombol('tema',gelap()?'sun':'moon',gelap()?'Mode terang':'Mode gelap')}${tombol('sandi','key','Password')}${pushDidukung?tombol('push',pushAktif()?'bell-slash':'bell',pushAktif()?'Matikan notifikasi HP':'Aktifkan notifikasi HP'):''}${terpasang()?'':tombol('pasang','download','Install aplikasi')}${tombol('keluar','right-from-bracket','Keluar')}</div>`:''}`;
}
const aksiSet={
  log(){tab='Log';render()},
  tema(b){
    const r=b.getBoundingClientRect(),x=r.left+22,y=r.top+r.height/2;  // titik asal: ikon menu yang diklik
    const ke=gelap()?'light':'dark';
    const ganti=()=>{
      akar.dataset.theme=ke;
      try{localStorage.setItem('tema',ke)}catch(e){}
      if(!$('#m .isian'))render();  // isian yang sedang diketik tidak digambar ulang
    };
    if(matchMedia('(prefers-reduced-motion:reduce)').matches)return ganti();
    const matahari=()=>{
      const m=document.createElement('div');m.className='surya '+ke;m.setAttribute('aria-hidden','true');
      m.style.left=x+'px';m.style.top=y+'px';
      m.innerHTML=`<i class="fa-solid fa-${ke==='light'?'sun':'moon'}"></i>`;
      document.body.append(m);setTimeout(()=>m.remove(),900);
    };
    if(!document.startViewTransition){ganti();return matahari()}  // browser lama: hanya mataharinya
    akar.classList.add('ganti-tema');
    const t=document.startViewTransition(()=>{ganti();matahari()});
    const jari=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    t.ready.then(()=>akar.animate({clipPath:[`circle(0px at ${x}px ${y}px)`,`circle(${jari}px at ${x}px ${y}px)`]},
      {duration:750,easing:'cubic-bezier(.4,0,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
    t.finished.finally(()=>akar.classList.remove('ganti-tema'));
  },
  sandi(){menuSandi()},
  pasang(){pasang()},
  push(){togglePush()},
  async keluar(){await lepasPush();try{await call('logout')}catch(e){}keluar()}
};
kotak.onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const k=b.dataset.s;buka=k==='buka'&&!buka;if(k!=='buka')aksiSet[k](b);gambar()};
/* klik di luar atau Esc = tertutup */
document.addEventListener('click',e=>{if(buka&&!e.target.closest('#set')){buka=false;gambar()}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&buka){buka=false;gambar();kotak.querySelector('.roda')?.focus()}});
gambar=(asli=>()=>{if(D?.user)asli();else kotak.innerHTML=''})(gambar);
const renderLama=render;render=function(){renderLama();gambar()};
})();
