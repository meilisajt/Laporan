/* Lonceng notifikasi: update sales + pengingat H-2. Status baca/hapus disimpan di browser ini. */
(function(){
let daftar=[],buka=false,kat='Semua',terakhir=0,sesi='',dimuat=false,galat='',sedang=null,baruLama=null;
const cadangan={};  // dipakai bila localStorage ditolak/penuh
const kunci=()=>'ntf:'+D.user.username;
const status=()=>{let s=cadangan[kunci()];if(!s)try{s=JSON.parse(localStorage.getItem(kunci()))}catch(e){}return {b:s?.b||[],h:s?.h||[]}};
const simpan=(jenis,ids)=>{const s=status();s[jenis]=[...new Set([...s[jenis],...ids])].slice(-600);try{localStorage.setItem(kunci(),JSON.stringify(s));delete cadangan[kunci()]}catch(e){cadangan[kunci()]=s}gambar()};
const waktu=t=>new Date(t+'T00:00:00+07:00').getTime();

/* pengingat muncul mulai H-2 dari batas, dan tetap ada sampai datanya terisi */
function pengingat(){
  const A=D.analitik,hari=A.hari,ym=hari.slice(0,7),r=[];
  const tambah=(id,sejak,judul,isi,ke)=>r.push({id:'R|'+id,waktu:waktu(sejak),jam:'Pengingat '+tg(sejak),jenis:'Pengingat',judul,isi,ke});
  if(admin()){
    const lalu=KPI.geser(ym+'-01',-1).slice(0,7);
    [lalu,ym].forEach(b=>KPI.minggu(b).forEach(m=>{
      const sejak=KPI.geser(m.sampai,-2);if(hari<sejak)return;
      [['All Brand',A.admin,t=>!tokoMono(t)],['JETE',A.jeteMinggu||[],t=>!tokoMono(t)],['Monobrand',A.admin,tokoMono]].forEach(([nama,sumber,masuk])=>{
        const kosong=D.toko.filter(masuk).filter(t=>!sumber.some(x=>x.k===t.toko_kode&&x.bulan===b&&x.periode==='M'+m.w));
        if(kosong.length)tambah(`rk|${b}|${m.w}|${nama}`,sejak,`${nama} minggu ${m.w} ${namaBulan(b)} belum diisi`,`${kosong.length} toko, batas ${tg(m.sampai)}`,
          ()=>{periodeR='M'+m.w;kelompok=nama==='Monobrand'?'MONO':'ALL';brandPilih='';tab='Rekonsiliasi';bulan===b?render():gantiBulan(b)})});
    }));
    const depan=KPI.geser(KPI.akhirBulan(ym),1).slice(0,7);
    [ym,depan].forEach(b=>{
      const sejak=KPI.geser(b+'-01',-2);if(hari<sejak)return;
      const kosong=D.toko.filter(t=>!A.target.some(x=>x.k===t.toko_kode&&x.bulan===b&&x.all&&(x.jete||tokoMono(t))));
      if(kosong.length)tambah('tg|'+b,sejak,`Target ${namaBulan(b)} belum lengkap`,`${kosong.length} toko`,()=>{tab='Kelola';sub='Target';bulan===b?render():gantiBulan(b)});
    });
  }
  (D.belum_lapor||[]).filter(x=>!x.hariIni).forEach(x=>{
    const k=x.toko_kode,n=t=>KPI.kerja(A,k,t,KPI.geser(hari,-1)).length,sisa=n(D.batas[k])-n(x.tanggal);
    if(!x.perluPengajuan&&sisa>2)return;
    tambah(`lp|${k}|${x.tanggal}|${x.perluPengajuan?'lewat':'h2'}`,x.tanggal,`Laporan ${tg(x.tanggal)} belum diisi`,
      `${toko(k)} · ${x.perluPengajuan?'lewat batas, perlu pengajuan':'sisa '+Math.max(0,sisa)+' hari kerja'}`,
      ()=>{if(!admin())return susulan(x);saring.toko=k;kelompok=tokoMono(cariToko(k))?'MONO':'ALL';brandPilih='';tab='Dashboard';bulan===x.tanggal.slice(0,7)?render():gantiBulan(x.tanggal.slice(0,7))});
  });
  return r;
}
function bukaSales(n){
  if(n.jenis==='Pengajuan'){tab='Pengajuan';return render()}
  const d=n.data,uang=v=>v===undefined?'-':rp(v);
  const isi=n.jenis==='Video'?[['Video',link(d.link,'Buka video')]]
    :[['Omset kotor',uang(d.omset_kotor)],['Pesanan batal',uang(d.pesanan_batal)],['Order',rb(d.jumlah_order)],['Pengunjung',rb(d.pengunjung)],['Biaya iklan',uang(d.biaya_iklan)],['Kendala',esc(d.kendala||'-')],['Butuh bantuan',esc(d.butuh_bantuan||'-')],['Produk habis',esc(d.produk_habis||'-')]];
  dialog(`${n.jenis} ${esc(namaUser(n.oleh))} · ${esc(toko(n.toko))}`,`<p><small>Data ${n.tanggal?tg(n.tanggal):'-'} · dikirim ${esc(n.jam)}</small></p>`+tbl(['Isian','Nilai'],isi));
}
const semua=()=>{const s=status();return [...daftar.map(n=>({...n,judul:n.aksi==='SETUJUI'?'Pengajuan disetujui':n.aksi==='TOLAK'?'Pengajuan ditolak':`${namaUser(n.oleh)}: ${n.aksi==='UBAH'?'mengubah':n.aksi==='AJUKAN'?'mengajukan':'mengirim'} ${n.jenis.toLowerCase()}`,
  isi:`${toko(n.toko)}${n.tanggal?' · '+tg(n.tanggal):''}`,ke:()=>bukaSales(n)})),...pengingat()]
  .filter(n=>!s.h.includes(n.id)).map(n=>({...n,baru:!s.b.includes(n.id)})).sort((a,b)=>b.waktu-a.waktu)};

const kotak=document.createElement('div');kotak.id='ntf';
kotak.innerHTML=`<button type="button" data-n="buka" class="lonceng" title="Notifikasi" aria-haspopup="dialog" aria-controls="ntf-panel" hidden></button><div class="panel" id="ntf-panel" role="dialog" aria-labelledby="ntf-judul" tabindex="-1" hidden></div><span class="suara" role="status"></span>`;
document.body.append(kotak);
const [lonceng,panel,suara]=kotak.children;
const HP=()=>matchMedia('(max-width:767px)').matches;
/* server hanya mengirim keputusan pengajuan ke sales, jadi Laporan dan Video selalu kosong untuk sales */
const kategori=()=>['Semua',...(admin()?['Laporan','Video']:[]),'Pengajuan','Pengingat'];
const saring=list=>list.filter(n=>kat==='Semua'||n.jenis===kat);
/* isi hanya ditulis ulang bila berubah, supaya fokus dan posisi gulir tidak hilang saat polling */
function tulis(el,html){
  if(el._html===html)return;
  const f=el.contains(document.activeElement)?document.activeElement:null,gulir=el.querySelector('.daftar')?.scrollTop||0,
    urut=f?[...el.querySelectorAll(`[data-n="${f.dataset.n}"]`)].indexOf(f):-1;
  el._html=html;el.innerHTML=html;
  const d=el.querySelector('.daftar');if(d)d.scrollTop=gulir;
  if(!f||el===lonceng)return;
  const sama=[...el.querySelectorAll(`[data-n="${f.dataset.n}"]`)];
  const ke=sama.find(x=>x.dataset.v===f.dataset.v)||sama[Math.min(urut,sama.length-1)];
  (ke&&!ke.disabled?ke:el).focus({preventScroll:true});
}
function keadaan(){
  if(galat)return `<div class="kabar beda"><span>${galat==='offline'?'Tidak ada koneksi.':'Gagal memperbarui.'} ${dimuat?'Daftar terakhir tetap ditampilkan.':'Aktivitas belum termuat.'}</span><button type="button" data-n="ulang" title="Coba lagi">Coba lagi</button></div>`;
  return dimuat?'':'<div class="kabar"><span>Memuat notifikasi…</span></div>';
}
function gambar(){
  if(!token||!D?.user){lonceng.hidden=panel.hidden=true;tulis(panel,'');return}
  const list=semua(),baru=list.filter(n=>n.baru).length,tampil=saring(list),belum=tampil.filter(n=>n.baru).length,
    cakupan=kat==='Semua'?'semua':kat;
  lonceng.hidden=false;panel.hidden=!buka;
  lonceng.setAttribute('aria-expanded',buka);lonceng.setAttribute('aria-label',`Notifikasi, ${baru} belum dibaca`);
  tulis(lonceng,`<i class="fa-solid fa-bell" aria-hidden="true"></i>${baru?`<em>${baru>99?'99+':baru}</em>`:''}`);
  // umumkan hanya saat jumlah baru bertambah, bukan setiap polling
  if(dimuat){if(baruLama!==null&&baru>baruLama)suara.textContent=`${baru} notifikasi belum dibaca`;baruLama=baru}
  if(!buka)return;
  panel.setAttribute('aria-modal',HP());
  tulis(panel,`<div class="kepala"><h2 id="ntf-judul" title="Notifikasi">Notifikasi</h2><small>${baru?baru+' belum dibaca':'Semua sudah dibaca'}</small><button type="button" class="tutup" data-n="tutup" title="Tutup">Tutup</button></div>
  <div class="bar saringan" role="group" aria-label="Kategori">${kategori().map(k=>{const j=list.filter(n=>n.baru&&(k==='Semua'||n.jenis===k)).length;return `<button type="button" data-n="kat" data-v="${k}" title="${k}${j?', '+j+' belum dibaca':''}" aria-pressed="${k===kat}" class="${k===kat?'on':''}">${k}${j?` <b>${j}</b>`:''}</button>`}).join('')}</div>
  <div class="bar massal"><button type="button" data-n="semuaBaca" title="Tandai ${cakupan} dibaca" ${belum?'':'disabled'}>Tandai ${cakupan} dibaca</button><button type="button" data-n="semuaHapus" title="Hapus ${cakupan}" ${tampil.length?'':'disabled'}>Hapus ${cakupan}</button></div>
  ${keadaan()}
  <div class="daftar">${tampil.map(n=>`<div class="item${n.baru?' baru':''}"><button type="button" class="isi" data-n="ke" data-v="${esc(n.id)}" title="Buka: ${esc(n.judul)}">${n.baru?'<span class="tanda">Baru</span>':''}<b>${esc(n.judul)}</b><small>${esc(n.isi)}</small><small>${esc(n.jam)}</small></button>
  ${n.baru?`<button type="button" class="aksi" data-n="baca" data-v="${esc(n.id)}" title="Tandai dibaca" aria-label="Tandai dibaca: ${esc(n.judul)}"><i class="fa-solid fa-check" aria-hidden="true"></i></button>`:''}<button type="button" class="aksi" data-n="hapus" data-v="${esc(n.id)}" title="Hapus" aria-label="Hapus: ${esc(n.judul)}"><i class="fa-solid fa-trash" aria-hidden="true"></i></button></div>`).join('')
  ||(dimuat?`<p class="kosong">${kat==='Semua'?'Belum ada notifikasi.':'Tidak ada notifikasi di kategori '+kat+'.'}</p>`:'')}</div>`);
}
function tutup(fokus){if(!buka)return;buka=false;gambar();if(fokus)lonceng.focus()}
kotak.onclick=e=>{const b=e.target.closest('[data-n]');if(!b||b.disabled)return;e.stopPropagation();const {n,v}=b.dataset;
  if(n==='buka'){if(buka)return tutup();buka=true;gambar();panel.focus();ambil()}
  else if(n==='tutup')tutup(true);
  else if(n==='ulang')ambil();
  else if(n==='kat'){kat=v;gambar()}
  else if(n==='baca')simpan('b',[v]);
  else if(n==='hapus')simpan('h',[v]);
  else if(n==='semuaBaca')simpan('b',saring(semua()).map(x=>x.id));
  else if(n==='semuaHapus'){
    const kena=saring(semua()),ingat=kena.some(x=>x.jenis==='Pengingat');
    // daftar diambil sebelum konfirmasi, jadi notifikasi yang masuk belakangan tidak ikut terhapus
    if(confirm(`Hapus ${kena.length} notifikasi ${kat==='Semua'?'dari semua kategori':'kategori '+kat} di perangkat ini?${ingat?' Pengingat yang dihapus tidak muncul lagi walau datanya belum diisi.':''}`))simpan('h',kena.map(x=>x.id))}
  else{const x=semua().find(y=>y.id===v);if(!x)return;buka=false;simpan('b',[v]);x.ke()}};
document.addEventListener('keydown',e=>{
  if(!buka)return;
  if(e.key==='Escape')return tutup(true);
  if(e.key!=='Tab'||!HP())return;  // lembar bawah di HP: Tab berputar di dalam
  const f=[...panel.querySelectorAll('button:not(:disabled)')].filter(x=>x.getClientRects().length),ujung=e.shiftKey?f[0]:f.at(-1);
  if(document.activeElement===ujung||!panel.contains(document.activeElement)){e.preventDefault();(e.shiftKey?f.at(-1):f[0])?.focus()}
});
/* fetch langsung supaya tidak memunculkan layar "Memproses" */
async function ambil(){
  if(!token||!D?.user||sedang===token)return;
  const punya=token,henti=new AbortController(),jam=setTimeout(()=>henti.abort(),60000);
  sedang=punya;terakhir=Date.now();
  try{
    const r=await(await fetch(api,{method:'POST',body:JSON.stringify({aksi:'notif',token:punya,data:{}}),signal:henti.signal})).json();
    if(punya!==token)return;  // jawaban sesi lama dibuang
    if(!r.ok){if(/Sesi habis/.test(r.pesan))return keluar();throw Error(r.pesan)}
    if(!Array.isArray(r.data))throw Error('Jawaban notif tidak dikenal');
    daftar=r.data;dimuat=true;galat='';gambar();
  }catch(e){if(punya===token){galat=navigator.onLine===false?'offline':'gagal';console.warn('notif:',e.message);gambar()}}
  finally{clearTimeout(jam);if(sedang===punya)sedang=null}
}
const segarkan=()=>{if(!document.hidden&&Date.now()-terakhir>60000)ambil()};
/* klik di luar panel = tertutup. Di HP ketukan pada area gelap tidak diteruskan ke elemen di baliknya */
document.addEventListener('click',e=>{if(!buka||e.target.closest('#ntf'))return;if(HP()){e.stopPropagation();e.preventDefault()}tutup()},true);
const kosongkan=()=>{daftar=[];buka=false;kat='Semua';dimuat=false;galat='';terakhir=0;baruLama=null;suara.textContent=''};
const renderAsli=render;
render=function(){renderAsli();if(!D?.user)return;if(sesi!==token){sesi=token;kosongkan()}gambar();segarkan()};
const keluarAsli=keluar;
keluar=function(){kosongkan();sesi='';lonceng.hidden=panel.hidden=true;tulis(panel,'');keluarAsli()};
setInterval(()=>{if(!document.hidden)ambil()},120000);
document.addEventListener('visibilitychange',segarkan);
addEventListener('online',ambil);
addEventListener('offline',()=>{if(token&&D?.user){galat='offline';gambar()}});
})();
