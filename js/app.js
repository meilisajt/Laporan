const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let api=URL_API||localStorage.getItem('api')||'', token=sessionStorage.getItem('t')||localStorage.getItem('t'), D, tab='Dashboard', bulan='', aksi=[], rentang={};
const rb=n=>n===null||n===''||n===undefined?'-':Number(n).toLocaleString('id-ID');
const BL='Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des'.split(' ');
const tg=s=>{const[y,m,d]=s.split('-');return +d+' '+BL[m-1]+' '+y};
const on=(f,label,cls='')=>`<button class="${cls}" data-a="${aksi.push(f)-1}">${label}</button>`;
const tbl=(h,r)=>r.length?`<div class="w"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(x=>`<tr>${x.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`:'<il-state nama="no-data"></il-state><p class="kosong">Belum ada data.</p>';
const toko=k=>(D.toko.find(t=>t.toko_kode===k)||{nama_toko:k}).nama_toko;
const link=(u,l)=>/^https?:\/\//i.test(u)?`<a href="${esc(u)}" target="_blank" rel="noopener">${l}</a>`:'-';
const admin=()=>!!D.user&&D.user.role!=='SALES';

/* di HP: satu tombol ringkasan, isinya terbuka sebagai lembar bawah. Di layar lebar tampil seperti biasa */
const lipat=(jenis,judul,wajah,isi)=>`<div class="lipat saring ${jenis}"><button type="button" class="lipat-tombol" aria-expanded="false" aria-label="${judul}">${wajah}</button><div class="lipat-isi bar" role="group" aria-label="${judul}"><div class="lipat-kepala">${judul}<button type="button" class="lipat-tutup">Tutup</button></div>${isi}</div></div>`;

/* pesan di tengah layar dengan ilustrasi aset. popover = lapisan teratas, di atas lonceng, pengaturan, dan dialog */
let waktuPesan;
function pesan(t,gagal){
  document.querySelector('.toast')?.remove();clearTimeout(waktuPesan);
  const x=document.createElement('div'),proses=t.endsWith('…');
  x.className='toast'+(gagal?' beda':'');x.popover='manual';x.setAttribute('role',gagal?'alert':'status');
  x.innerHTML=(proses?'':`<il-state nama="${gagal?'error':'success'}-state"></il-state>`)+`<b>${esc(t)}</b>`;
  x.onclick=()=>x.remove();document.body.append(x);x.showPopover?.();
  waktuPesan=setTimeout(()=>x.remove(),gagal?Math.max(6000,t.length*80):3000);
}
let sibuk=0;
/* hanya aksi baca yang dibatasi waktunya. Aksi simpan tidak diputus, karena server bisa tetap menyimpannya */
const AKSI_BACA=['data','publik','kinerja','log'];
let BATAS_BACA=60000;
async function call(a,data={}){
  if(!['data','publik','kinerja','login','log','logout','gantiPassword','statusSandi','aturPertanyaan','lupaTanya','lupaReset'].includes(a))data={...data,muat:{bulan,...rentang}};
  const el=document.activeElement,tombol=el?.closest?.('form')?.querySelector('button.p')||el?.closest?.('button')||$('#m .isian form button.p');
  tombol?.classList.add('sibuk');tombol?.setAttribute('aria-busy','true');
  // bila tombol atau rangka sudah menunjukkan proses, lapisan penuh baru tampak kalau lama
  $('#load').classList.toggle('diam',!!tombol||!!$('#m .rangka'));
  sibuk++;$('#load').hidden=false;el?.blur?.();
  try{
    const henti=new AbortController(),jam=AKSI_BACA.includes(a)?setTimeout(()=>henti.abort(),BATAS_BACA):0;
    const r=await fetch(api,{method:'POST',body:JSON.stringify({aksi:a,token,data}),signal:henti.signal}).then(x=>x.json())
      .catch(()=>{throw Error(henti.signal.aborted?'Server terlalu lama menjawab. Coba lagi.':'Tidak bisa terhubung ke server. Periksa koneksi. Kalau sedang menyimpan, cek dulu apakah data sudah masuk sebelum mengulang.')})
      .finally(()=>clearTimeout(jam));
    if(!r.ok){if(/Sesi habis/.test(r.pesan))keluar();throw Error(r.pesan)}
    if(data.muat){D=r.data.data;bulan=D.bulan;if(!['kirimLaporan','setorVideo'].includes(a))pesan('Tersimpan');return r.data.hasil}
    return r.data;
  }finally{tombol?.classList.remove('sibuk');tombol?.removeAttribute('aria-busy');if(!--sibuk)$('#load').hidden=true}
}
const rangka=()=>`<div class="rangka" role="status" aria-label="Memuat data"><i></i><div class="g">${'<i></i>'.repeat(8)}</div><i></i></div>`;
async function muat(){
  if(!D)$('#m').innerHTML=rangka();
  try{D=await call('data',{bulan,...rentang});bulan=D.bulan;render()}
  catch(e){if(!token)return;if(e.message==='Ganti password dulu'){$('#h').hidden=true;return gantiSandi().catch(x=>pesan(x.message,1))}if(D)pesan(e.message,1);else $('#m').innerHTML=`<il-state nama="error-state"></il-state><p class="kosong">${esc(e.message)}</p><button onclick="muat()">Coba lagi</button>`}
}
function keluar(){token=null;D=null;sessionStorage.clear();localStorage.removeItem('t');$('#d').close();$('#h').hidden=true;login()}
function login(){
  $('#m').innerHTML=`<form id="f" style="max-width:340px;margin:10vh auto"><img class="logomasuk" src="assets/brand/logo-${document.documentElement.dataset.theme==='dark'?'dark':'light'}.svg" alt="" width="200"><h2>Laporan Sales Doran</h2>
  ${api?'':'<label>URL API (/exec)<input name="api" type="url" required></label>'}
  <label>Username<input name="u" autocomplete="username" required></label><label>Password<input name="p" type="password" autocomplete="current-password" required></label><button class="p">Masuk</button><button type="button" id="lupa">Lupa password?</button><p id="e"></p></form>`;
  $('#lupa').onclick=()=>{const a=$('#f').elements.api;if(a?.value){api=a.value;localStorage.setItem('api',api)}lupaSandi()};
  $('#f').onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));
    if(v.api){api=v.api;localStorage.setItem('api',api)}
    $('#e').textContent='Memeriksa…';
    try{token=(await call('login',{username:v.u,password:v.p})).token;sessionStorage.setItem('t',token);if(matchMedia('(pointer:coarse)').matches)localStorage.setItem('t',token);tab='Dashboard';muat()}
    catch(x){$('#e').textContent=x.message}};
}
/* isian: [nama, label, jenis, nilai, opsi/pilihan, boleh kosong] */
const ribuan=s=>{const m=String(s).trim().startsWith('-')?'-':'',n=String(s).replace(/\D/g,'');return n?m+Number(n).toLocaleString('id-ID'):m};
function form(judul,isian,a,tetap={},konfirmasi){
  $('#m').innerHTML=`<div class="c isian"><button type="button" id="batal">${ik('arrow-left')} Kembali</button><form><h1>${judul}</h1>${isian.map(([n,l,j='text',v='',o,opt])=>`<label class="${j==='area'?'penuh':''}">${l}${
    j==='select'?`<select name="${n}">${o.map(([k,t])=>`<option value="${esc(k)}" ${k==v?'selected':''}>${esc(t)}</option>`).join('')}</select>`
    :j==='area'?`<textarea name="${n}">${esc(v)}</textarea>`
    :`<input name="${n}" ${j==='rp'?`inputmode="numeric" data-rp value="${v===''?'':ribuan(v)}"`:`type="${j}" ${j==='number'?'step="any" min="0"':''} value="${esc(v)}"`} ${opt?'':'required'}>`}</label>`).join('')}
  <p id="x" class="penuh"></p><button class="p">Simpan</button></form></div>`;
  scrollTo(0,0);
  $('#batal').onclick=()=>render();
  $('#m form').onsubmit=async e=>{e.preventDefault();if(e.target.querySelector('.sibuk'))return;const v={...tetap,...Object.fromEntries(new FormData(e.target))};
    if(v.setuju)v.setuju=v.setuju==='ya';
    if(konfirmasi&&!await konfirmasi(v))return;
    try{const hasil=await (typeof a==='function'?a(v):call(a,v));if(konfirmasi)setTimeout(berhasil,0,hasil);if(a==='gantiPassword')keluar();else render()}catch(x){if($('#x'))$('#x').textContent=x.message;e.target.dispatchEvent(new CustomEvent('galat',{detail:x.message}))}};
}
document.addEventListener('input',e=>{if(e.target.dataset.rp!==undefined)e.target.value=ribuan(e.target.value)});
document.addEventListener('paste',e=>{if(e.target.dataset.rp===undefined)return;e.preventDefault();
  e.target.value=ribuan(e.clipboardData.getData('text').replace(/rp\.?|idr|\s/gi,'').replace(/,-$/,'').replace(/[.,]\d{1,2}$/,''))});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)aksi[b.dataset.a]()});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('td[data-a],div[data-a]')){e.preventDefault();aksi[e.target.dataset.a]()}});
/* setiap dialog diberi nama dari judulnya, untuk pembaca layar */
new MutationObserver(()=>{const d=$('#d'),h=d.querySelector('h2');if(h){h.id='judul-dialog';d.setAttribute('aria-labelledby',h.id)}else d.removeAttribute('aria-labelledby')}).observe($('#d'),{childList:true,subtree:true});
addEventListener('offline',()=>pesan('Tidak ada koneksi. Jangan tutup halaman, kirim lagi setelah tersambung.',1));
const opsiToko=()=>D.toko.map(t=>[t.toko_kode,t.nama_toko]);
const ik=n=>`<i class="ai ai-${n}" aria-hidden="true"></i>`;
const svg=d=>`<svg class="ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IK={toko:svg('<path d="M3 9l1.5-5h15L21 9M4 9v11h16V9M3 9h18M9 20v-6h6v6"/>'),cek:svg('<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>'),belum:svg('<circle cx="12" cy="12" r="9"/>')};
/* true/false dari data yang sudah dimuat; null bila tanggalnya di luar data (status tidak ditampilkan) */
function sudahLapor(k,t){
  const sama=x=>x.toko_kode===k&&x.tanggal_data===t;
  if((D.terisi||[]).includes(k+'|'+t)||D.laporan.some(sama)||(D.laporan_bulan||[]).some(sama))return true;
  return (D.belum_lapor||[]).some(b=>b.toko_kode===k&&b.tanggal===t)||t.slice(0,7)===D.bulan?false:null;
}
function pilihToko(t){
  const hari=D.toko[0]?.hari_ini;t=t||hari;
  $('#m').innerHTML=`<div class="isian pilih"><button type="button" id="batal">${ik('arrow-left')} Kembali</button><h1>Pilih toko yang akan dilaporkan</h1>
  <label class="tglp">Tanggal data<input type="date" id="tp" value="${t}" max="${hari}"></label>
  <div class="kartu">${D.toko.map(x=>{const s=sudahLapor(x.toko_kode,t);return `<button type="button" class="toko" data-k="${esc(x.toko_kode)}"><img class="gtoko" src="assets/images/stores/store-default.svg" alt="" onerror="this.onerror=null;this.src='assets/images/stores/store-placeholder.webp'"><span><b>${esc(x.nama_toko)}</b><small>${esc(x.toko_kode)}${adaMono()?' · '+esc(labelBrand(x)):''}${x.zona_waktu?' · '+ik('map-pin')+esc(x.zona_waktu):''}</small>${s===null?'':`<span class="status ${s?'ok':''}">${s?ik('check-circle')+'Sudah dilaporkan':ik('alert-circle')+'Belum dilaporkan'}</span>`}</span></button>`}).join('')||'<div><il-state nama="empty-reports"></il-state><p>Belum ada toko yang ditugaskan. Hubungi admin.</p></div>'}</div></div>`;
  scrollTo(0,0);
  $('#batal').onclick=()=>render();
  $('#tp').onchange=e=>{if(e.target.value)pilihToko(e.target.value)};
  document.querySelectorAll('.toko').forEach(b=>b.onclick=()=>lapor(b.dataset.k,$('#tp').value||t));
}
/* lewat batas isi = harus lewat pengajuan, kecuali admin atau sudah disetujui */
const ajuanSaya=(k,t,status)=>D.pengajuan.some(p=>p.status===status&&p.toko_kode===k&&p.tanggal_data===t&&p.pemohon===D.user.username);
/* pengajuan yang disetujui hanya berlaku sekali: yang sudah terisi tidak membuka form lagi */
const izinSusulan=(k,t)=>D.pengajuan.some(p=>p.status==='DISETUJUI'&&!p.terisi&&p.toko_kode===k&&p.tanggal_data===t&&p.pemohon===D.user.username);
const lewatBatas=(k,t)=>!admin()&&!!D.batas?.[k]&&t<D.batas[k]&&!izinSusulan(k,t);
function popupLewat(k,t){
  dialog('Sudah lewat batas pengisian',`<p>Laporan <b>${esc(toko(k))}</b> tanggal <b>${tg(t)}</b> sudah lewat batas.</p>${ajuanSaya(k,t,'MENUNGGU')?'<p>Pengajuannya sudah dikirim dan menunggu keputusan admin.</p>'
    :`<p>Buat pengajuan ke admin dulu. Toko dan tanggal sudah terisi.</p><p>${on(()=>{$('#d').close();ajukan(k,t)},'Buat pengajuan','p')}</p>`}`);
}
/* draft laporan disimpan di browser ini, per akun, toko, dan tanggal */
const awalanDraft=()=>'draft:'+D.user.username+':';
const kunciDraft=(k,t)=>awalanDraft()+k+':'+t;
const bacaDraft=key=>{try{return JSON.parse(localStorage.getItem(key))}catch(e){return null}};
const tulisDraft=(key,v)=>{try{localStorage.setItem(key,JSON.stringify({v,waktu:Date.now()}));return true}catch(e){return false}};
const hapusDraft=key=>{try{localStorage.removeItem(key)}catch(e){}};
const daftarDraft=()=>{try{return Object.keys(localStorage).filter(x=>x.startsWith(awalanDraft())).map(x=>{const [k,t]=x.slice(awalanDraft().length).split(':');return {k,t}})}catch(e){return []}};
function konfirmasiLapor(v){
  const d=$('#d'),ganti=sudahLapor(v.toko_kode,v.tanggal_data);
  d.innerHTML=`<form method="dialog"><h2>Simpan laporan ini?</h2><div class="rinci"><div><small>Toko</small><b>${esc(toko(v.toko_kode))}</b></div><div><small>Tanggal data</small><b>${tg(v.tanggal_data)}</b></div></div>
  ${ganti?'<p>Laporan untuk toko dan tanggal ini sudah ada dan akan diganti.</p>':''}<div class="bar"><button value="">Periksa lagi</button><button class="p" value="ya">Simpan laporan</button></div></form>`;
  d.returnValue='';d.showModal();
  return new Promise(r=>d.addEventListener('close',()=>r(d.returnValue==='ya'),{once:true}));
}
function berhasil(judul){
  const d=$('#d');
  d.innerHTML=`<form method="dialog"><il-state nama="success-state"></il-state><h2 class="kosong">${esc(typeof judul==='string'?judul:'Laporan tersimpan')}</h2><button class="p">Selesai</button></form>`;
  if(!d.open)d.showModal();
}
function lapor(k,t){
  const s=D.toko.find(x=>x.toko_kode===k);
  if(!s)return pilihToko(t);
  if(lewatBatas(k,t))return popupLewat(k,t);
  const l=[...D.laporan,...(D.laporan_bulan||[])].find(x=>x.toko_kode===k&&x.tanggal_data===t)||{};
  const f=(n,label,j,opt)=>[n,label,j,l[n]??'',null,opt];
  let key=kunciDraft(k,t),diubah=false,fm,awal='';
  const isian=()=>{const v=Object.fromEntries(new FormData(fm));delete v.tanggal_data;return v};
  const simpanDraft=()=>{const baru=kunciDraft(k,fm.tanggal_data.value);if(baru!==key)hapusDraft(key);key=baru;return tulisDraft(key,isian())};
  /* satu tombol: yang dikirim mengikuti isian */
  const bagianLaporan=()=>{const {link_video,...x}=isian();return JSON.stringify(x)};
  const berubah=()=>fm.tanggal_data.value!==t||bagianLaporan()!==awal;
  const mode=()=>{const i=fm.link_video,video=i.value&&i.validity.valid,ubahan=berubah(),
      lengkap=[...fm.elements].every(x=>x===i||!x.willValidate||x.validity.valid);
    if(video&&(!ubahan||!lengkap))return 'video';
    return l.toko_kode&&!ubahan&&!i.value?'terkirim':'laporan'};
  const kirimIsi=async v=>{
    const {link_video,...laporan}=v;
    if(mode()==='video'){
      await call('setorVideo',{toko_kode:k,link:link_video});
      fm.link_video.value='';if(berubah())simpanDraft();else hapusDraft(key);
      return 'Video tersimpan';
    }
    let kirim;
    try{kirim=await call('kirimLaporan',laporan)}
    catch(e){if(/lewat batas/i.test(e.message)){simpanDraft();popupLewat(k,v.tanggal_data)}throw e}
    hapusDraft(key);
    if(link_video)try{await call('setorVideo',{toko_kode:k,link:link_video})}
      catch(e){tulisDraft(key,{link_video});return 'Laporan tersimpan, tetapi video gagal: '+e.message}
    // waktu dari server, bukti bahwa bukan sekadar draft di perangkat
    if(kirim?.waktu)return 'Laporan terkirim '+kirim.waktu;
  };
  form('Laporan harian',[['tanggal_data','Tanggal data','date',t],
    f('omset_kotor','Omset kotor','rp'),f('pesanan_batal','Pesanan batal (Rp)','rp'),f('jumlah_order','Jumlah order','rp'),f('pengunjung','Pengunjung','rp'),f('biaya_iklan','Biaya iklan','rp'),
    f('link_flash_sale','Link flash sale 1','url'),f('link_flash_sale_2','Link flash sale 2','url'),f('link_flash_sale_3','Link flash sale 3','url'),['link_video','Link video','url','',null,1],f('kendala','Kendala','area',1),f('butuh_bantuan','Butuh bantuan?','area',1),f('produk_habis','Produk habis','area',1)],kirimIsi,{toko_kode:k},v=>mode()==='video'||konfirmasiLapor(v));
  fm=$('#m form');
  fm.insertAdjacentHTML('afterbegin',`<div class="identitas penuh"><img class="gtoko" src="assets/images/stores/store-default.svg" alt="" onerror="this.onerror=null;this.src='assets/images/stores/store-placeholder.webp'"><div><small>TOKO YANG SEDANG DILAPORKAN</small><b>${esc(s.nama_toko)}</b><small>${esc(k)}${adaMono()?' · '+esc(labelBrand(s)):''} · <span id="it">${tg(t)}</span></small></div><button type="button" id="gt">${ik('edit')} Ganti toko</button></div>`);
  const ubah=e=>{if(e.target.name&&e.target.name!=='tanggal_data'){diubah=true;const ok=simpanDraft();atur(ok)}};
  fm.addEventListener('input',ubah);
  // tempel di kolom angka tidak memicu "input"
  fm.addEventListener('paste',e=>setTimeout(ubah,0,{target:e.target}));
  $('#gt').onclick=()=>pilihToko(fm.tanggal_data.value);
  susunForm(fm,s);
  const hariIni=s.hari_ini,video=(D.video||[]).filter(x=>x.toko_kode===k&&x.tanggal_data===hariIni);
  fm.link_video.closest('fieldset').insertAdjacentHTML('beforeend',`<div class="penuh"><small>Video tercatat pada hari dikirim (${tg(hariIni)}), bukan mengikuti tanggal data.${video.length?' Sudah disetor hari ini: '+video.map((x,i)=>link(x.link,'Video '+(i+1))).join(' · '):''}</small></div>`);
  const tombol=fm.querySelector('button.p');
  tombol.insertAdjacentHTML('afterend','<small class="penuh" id="ket" role="status"></small>');
  // tombol dan status draft satu blok, supaya bisa menempel di bawah layar HP
  const simpan=document.createElement('div');simpan.className='simpan penuh';tombol.before(simpan);simpan.append(tombol,$('#ket'));
  const atur=(tersimpan=true)=>{const m=mode();
    fm.noValidate=m==='video';tombol.disabled=m==='terkirim';
    tombol.textContent=m==='video'?'Kirim video':m==='terkirim'?'Sudah terkirim':l.toko_kode&&fm.tanggal_data.value===t?'Kirim perubahan':'Kirim laporan';
    $('#ket').textContent=!tersimpan?'Draft tidak bisa disimpan di browser ini. Jangan tutup halaman sebelum dikirim.'
      :m==='video'&&berubah()?'Laporan belum lengkap, jadi yang dikirim hanya video. Isian lain tetap tersimpan sebagai draft.'
      :m==='terkirim'?'Ubah isian atau tambahkan link video untuk mengirim lagi.':'Isian tersimpan otomatis sebagai draft. Bisa dilanjutkan nanti dari menu Laporan.'};
  awal=bagianLaporan();
  const draft=bacaDraft(key);
  if(draft){
    Object.entries(draft.v).forEach(([n,v])=>{const i=fm.elements[n];if(i)i.value=i.dataset.rp===undefined?v:ribuan(v)});
    fm.querySelector('.identitas').insertAdjacentHTML('afterend',`<div class="info penuh">Draft yang belum dikirim dipulihkan. <button type="button" id="hd">Hapus draft</button></div>`);
    $('#hd').onclick=()=>{if(confirm('Hapus draft ini?')){hapusDraft(key);lapor(k,fm.tanggal_data.value)}};
  }
  atur();
  let tanggal=t;
  fm.tanggal_data.onchange=e=>{
    const baru=e.target.value;if(!baru)return;
    // form belum diisi: ganti tanggal memuat ulang data tanggal itu
    if(!diubah){if(lewatBatas(k,baru)){e.target.value=tanggal;return popupLewat(k,baru)}return lapor(k,baru)}
    if(lewatBatas(k,baru)){e.target.value=tanggal;return popupLewat(k,baru)}
    if(bacaDraft(kunciDraft(k,baru))&&!confirm('Tanggal itu sudah punya draft. Ganti dengan isian sekarang?')){e.target.value=tanggal;return}
    tanggal=baru;$('#it').textContent=tg(baru);atur(simpanDraft());
  };
}
/* briefing toko yang sedang dilaporkan */
function briefingForm(k){
  const hari=D.analitik.hari,baris=pesanSales(KPI.toko(D.analitik,k,hari.slice(0,7)),hari).split('\n').slice(1);
  const ringkas=baris.find(x=>/^(Sisa target|Target tercapai|Target bulan ini belum)/.test(x))||'';
  return `<details class="info penuh briefing" ${matchMedia('(min-width:768px)').matches?'open':''}><summary><b>Briefing ${esc(toko(k))}, ${tg(hari)}</b><small class="hint">${esc(ringkas)}</small></summary>${baris.map(x=>`<div>${esc(x)}</div>`).join('')}</details>`;
}
/* Langkah 3: kelompokkan isian, galat per kolom, panel konteks */
function susunForm(fm,s){
  const kotak=$('#m .isian');kotak.classList.add('lapor');
  const x=$('#x');
  fm.querySelector('.identitas').insertAdjacentHTML('afterend',briefingForm(s.toko_kode));
  const wajibLink=()=>{const ym=(fm.tanggal_data.value||D.analitik.hari).slice(0,7),n=D.analitik.wajib?.flash===false?0:aturanDi(D.analitik.link?.[s.toko_kode],ym).flash;
    ['link_flash_sale','link_flash_sale_2','link_flash_sale_3'].forEach((x,i)=>{const el=fm.querySelector(`[name=${x}]`);if(el)el.required=i<n})};
  wajibLink();fm.addEventListener('change',wajibLink);
  [['Identitas laporan',['tanggal_data']],['Performa penjualan',['omset_kotor','pesanan_batal','jumlah_order','pengunjung','biaya_iklan']],
   ['Aktivitas promosi',['link_flash_sale','link_flash_sale_2','link_flash_sale_3']],['Video',['link_video']],['Kondisi toko',['kendala','butuh_bantuan','produk_habis']]].forEach(([judul,nama])=>{
    const f=document.createElement('fieldset');f.className='penuh';f.innerHTML=`<legend>${judul}</legend>`;
    nama.forEach(n=>f.append(fm.elements[n].closest('label')));
    fm.insertBefore(f,x);
  });
  fm.querySelectorAll('input[type=url]').forEach(i=>i.placeholder='https://…');
  x.setAttribute('role','alert');
  const tandai=(i,p)=>{hapus(i);i.setAttribute('aria-invalid','true');i.insertAdjacentHTML('afterend',`<small class="galat">${esc(p)}</small>`)};
  const hapus=i=>{i.removeAttribute('aria-invalid');i.parentNode.querySelector('.galat')?.remove()};
  fm.addEventListener('invalid',e=>{e.preventDefault();tandai(e.target,e.target.validity.valueMissing?'Wajib diisi':'Format tidak sesuai');
    if(e.target===fm.querySelector(':invalid:not(fieldset)'))e.target.focus()},true);
  fm.addEventListener('input',e=>hapus(e.target));
  // pesan server diawali nama kolomnya
  fm.addEventListener('galat',e=>{const n=Object.entries({'Omset kotor':'omset_kotor','Pesanan batal':'pesanan_batal','Jumlah order':'jumlah_order','Pengunjung':'pengunjung','Biaya iklan':'biaya_iklan',
    'Link flash sale 1':'link_flash_sale','Link flash sale 2':'link_flash_sale_2','Link flash sale 3':'link_flash_sale_3'}).find(([a])=>e.detail.startsWith(a));
    if(n){const i=fm.elements[n[1]];tandai(i,e.detail);i.focus()}});
  kotak.insertAdjacentHTML('beforeend',panelLapor(s));
}
function panelLapor(s){
  const buka=matchMedia('(min-width:768px)').matches?'open':'';
  const bagian=(j,isi)=>`<details ${buka}><summary>${j}</summary>${isi}</details>`;
  const st=D.toko.map(t=>sudahLapor(t.toko_kode,t.hari_ini));
  const sales=D.ringkas?.find(r=>r.toko_kode===s.toko_kode)?.sales||[];
  const riwayat=[...new Map([...D.laporan,...(D.laporan_bulan||[])].filter(l=>l.toko_kode===s.toko_kode).map(l=>[l.tanggal_data,l])).values()]
    .sort((a,b)=>b.tanggal_data.localeCompare(a.tanggal_data)).slice(0,5);
  return `<aside aria-label="Informasi pendukung">${st.includes(null)?'':bagian('Progres laporan hari ini',`<p><b>${st.filter(Boolean).length} dari ${st.length}</b> toko sudah dilaporkan</p>`)}
  ${sales.length?bagian('Sales toko ini',`<p>${sales.map(esc).join(', ')}</p>`):''}
  ${bagian('Riwayat laporan terakhir',riwayat.length?`<ul>${riwayat.map(l=>`<li><span>${tg(l.tanggal_data)}</span><b>Rp ${ribuan(Number(l.omset_kotor)-Number(l.pesanan_batal))}</b></li>`).join('')}</ul><small>Omset bersih, dari periode yang sedang dimuat.</small>`:'<il-state nama="empty-reports"></il-state><p>Belum ada laporan pada periode yang dimuat.</p>')}
  ${bagian(ik('info')+'Panduan pengisian','<ul class="tips"><li>Pesanan batal tidak boleh melebihi omset kotor.</li><li>Jumlah order tidak boleh melebihi pengunjung.</li><li>Link dalam satu laporan harus berbeda. Link yang diulang melewati batas aturan toko akan ditolak.</li><li>Isian otomatis tersimpan sebagai draft di perangkat ini sampai dikirim.</li></ul>')}</aside>`;
}
function susulan(b){
  const ok=izinSusulan(b.toko_kode,b.tanggal);
  if(admin()||!b.perluPengajuan||ok)return lapor(b.toko_kode,b.tanggal);
  popupLewat(b.toko_kode,b.tanggal);
}
const jml=(a,k)=>a.reduce((t,x)=>t+Number(x[k]),0), bagi=(a,b)=>b?a/b:0, pc=x=>(x*100).toLocaleString('id-ID',{maximumFractionDigits:1})+'%';
function rinci(judul,rows){
  $('#d').innerHTML=`<h2>${esc(judul)}</h2>${tbl(['Tanggal','Toko','Omzet bersih','Order','Penginput'],rows.map(l=>[tg(l.tanggal_data),esc(toko(l.toko_kode)),rb(l.omset_kotor-l.pesanan_batal),rb(l.jumlah_order),esc(l.diinput_oleh)]))}<button onclick="$('#d').close()">Tutup</button>`;
  $('#d').showModal();
}
