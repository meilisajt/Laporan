/* Layar ganti password, pertanyaan keamanan, dan lupa password */
const TANYA=['Kalau ayam bisa bicara, kira-kira kata pertama yang dia ucapkan apa?','Apa nama samaran kamu kalau jadi penjahat kelas teri?','Kalau kulkas bisa mengeluh, apa keluhan pertamanya?','Hewan apa yang paling cocok jadi bos di kantor?','Kalau alien menculik kamu, benda pertama yang kamu bawa apa?','Apa nama kapal pribadi kamu kalau mendadak jadi miliarder?','Kalau sandal jepit punya cita-cita, ingin jadi apa?','Apa makanan yang tetap kamu bela meskipun seluruh dunia membencinya?'];
const isianSandi=(n,l,t='password',x='')=>`<label>${l}<input name="${n}" type="${t}" required ${x}></label>`;
const isianTanya=()=>`<label>Pilih pertanyaan<select name="pilih">${TANYA.map(t=>`<option>${esc(t)}</option>`).join('')}<option value="">Tulis pertanyaan sendiri</option></select></label><label hidden>Pertanyaan sendiri<input name="sendiri" maxlength="150"></label>`;
const isianJawab=q=>`${q?`<p><b>${esc(q)}</b></p>`:''}${isianSandi('jawaban','Jawaban','text','autocomplete="off" minlength="3"')}`;
function layar(judul,isi,tombol,kirim,batal){
  $('#m').innerHTML=`<form id="fs" style="max-width:420px;margin:5vh auto"><h2>${judul}</h2>${isi}<button class="p">${tombol}</button><button type="button" id="bs">${batal?'Kembali':'Keluar'}</button><p id="es" class="galat" role="alert"></p></form>`;
  const f=$('#fs'),p=f.elements.pilih;
  if(p)p.onchange=()=>{const s=f.elements.sendiri;s.parentNode.hidden=!!p.value;s.required=!p.value};
  $('#bs').onclick=batal||(async()=>{try{await call('logout')}catch(e){}keluar()});
  f.onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(f));
    if('pilih' in v)v.pertanyaan=v.pilih||v.sendiri;
    if('ulang' in v&&v.ulang!==v.baru){$('#es').textContent='Ulangan password tidak sama';return}
    try{await kirim(v)}catch(x){if($('#es'))$('#es').textContent=x.message}};
}
async function gantiSandi(){
  const s=await call('statusSandi');
  layar(s.wajib?'Ganti password dulu':'Ganti password',
    isianSandi('lama',s.wajib?'Password sementara':'Password lama')+isianSandi('baru','Password baru (min. 8)','password','minlength="8" autocomplete="new-password"')+isianSandi('ulang','Ulangi password baru')+(s.pertanyaan?isianJawab(s.pertanyaan):isianTanya()+isianJawab()),
    'Simpan',async v=>{await call('gantiPassword',v);keluar();pesan('Password diganti. Silakan masuk lagi.')},s.wajib?null:()=>render());
}
function gantiTanya(){
  layar('Ganti pertanyaan',isianSandi('password','Password saat ini')+isianTanya()+isianJawab(),'Simpan',async v=>{await call('aturPertanyaan',v);pesan('Pertanyaan disimpan');render()},()=>render());
}
function menuSandi(){
  dialog('Keamanan akun',`<p>${on(()=>{$('#d').close();gantiSandi().catch(e=>pesan(e.message,1))},'Ganti password','p')} ${on(()=>{$('#d').close();gantiTanya()},'Ganti pertanyaan')}</p>`);
}
function lupaSandi(){
  layar('Lupa password',isianSandi('username','Username','text'),'Lanjut',async a=>{
    const q=await call('lupaTanya',a);
    layar('Jawab pertanyaanmu',isianJawab(q.pertanyaan),'Buat password baru',async v=>{
      const r=await call('lupaReset',{username:a.username,jawaban:v.jawaban});
      $('#m').innerHTML=`<div class="c" style="max-width:420px;margin:5vh auto"><h2>Password sementara</h2><p><b style="font-size:22px;user-select:all">${esc(r.password)}</b></p><p>Catat sekarang, hanya tampil sekali. Setelah masuk, kamu wajib menggantinya.</p><button class="p" id="bs">Ke halaman masuk</button></div>`;
      $('#bs').onclick=()=>login();
    },()=>login());
  },()=>login());
}
/* tombol mata di semua isian password, di halaman mana pun */
const MATA=svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  MATA_TUTUP=svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM4 20L20 4"/><circle cx="12" cy="12" r="3"/>');
function pasangMata(){
  document.querySelectorAll('input[type=password]:not([data-mata])').forEach(i=>{
    i.dataset.mata=1;
    const w=document.createElement('span'),b=document.createElement('button');
    w.className='mata';b.type='button';i.before(w);w.append(i,b);
    const atur=lihat=>{i.type=lihat?'text':'password';b.innerHTML=lihat?MATA_TUTUP:MATA;b.title=lihat?'Sembunyikan password':'Lihat password';b.setAttribute('aria-label',b.title)};
    atur(false);b.onclick=e=>{e.preventDefault();atur(i.type==='password')};
  });
}
new MutationObserver(pasangMata).observe(document.body,{childList:true,subtree:true});
pasangMata();
