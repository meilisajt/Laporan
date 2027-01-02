/* Lonceng notifikasi: update sales + pengingat H-2. Status baca/hapus disimpan di browser ini. */
(function(){
let daftar=[],buka=false,alat=false,kat='Semua',terakhir=0,sesi='',dimuat=false,galat='',sedang=null,baruLama=null;
const cadangan={};  // dipakai bila localStorage ditolak/penuh
const kunci=()=>'ntf:'+D.user.username;
const status=()=>{let s=cadangan[kunci()];if(!s)try{s=JSON.parse(localStorage.getItem(kunci()))}catch(e){}return {b:s?.b||[],h:s?.h||[]}};
const simpan=(jenis,ids)=>{const s=status();s[jenis]=[...new Set([...s[jenis],...ids])].slice(-600);try{localStorage.setItem(kunci(),JSON.stringify(s));delete cadangan[kunci()]}catch(e){cadangan[kunci()]=s}gambar()};
const waktu=t=>new Date(t+'T00:00:00+07:00').getTime();

/* Dua pengingat sejenis atau lebih jadi satu, rinciannya di dialog. Yang cuma satu tampil seperti biasa.
   ID ringkasan memuat tanggal terbaru: muncul lagi sebagai baru hanya bila ada yang baru belum diisi. */
function ringkas(r,daftar,kunciGrup,buat){
  const grup={};
  daftar.forEach(x=>(grup[kunciGrup(x)]=grup[kunciGrup(x)]||[]).push(x));
  Object.entries(grup).forEach(([g,isi])=>{
    if(isi.length<2)return r.push(isi[0].satu);
    isi.sort((a,b)=>a.urut.localeCompare(b.urut));
    const baru=isi[isi.length-1];
    r.push({...baru.satu,id:`R|ringkas|${g}|${baru.urut}`,jam:'Pengingat',ringkasan:true,...buat(isi)});
  });
}
/* rincian sebuah ringkasan: tiap baris punya tombol menuju tujuannya */
const rincian=(judul,kolom,baris)=>dialog(esc(judul),tbl([...kolom,''],baris.map(([sel,ke,label])=>[...sel.map(esc),on(()=>{$('#d').close();ke()},label)])));
/* pengingat muncul mulai H-2 dari batas, dan tetap ada sampai datanya terisi */
function pengingat(){
  const A=D.analitik,hari=A.hari,ym=hari.slice(0,7),r=[];
  const tambah=(id,sejak,judul,isi,ke)=>r.push({id:'R|'+id,waktu:waktu(sejak),jam:'Pengingat '+tg(sejak),jenis:'Pengingat',judul,isi,ke});
  if(admin()){
    const lalu=KPI.geser(ym+'-01',-1).slice(0,7),rekon=[];
    [lalu,ym].forEach(b=>KPI.minggu(b).forEach(m=>{
      const sejak=KPI.geser(m.sampai,-2);if(hari<sejak)return;
      [['All Brand',A.admin,t=>!tokoMono(t)],['JETE',A.jeteMinggu||[],t=>!tokoMono(t)],['Monobrand',A.admin,tokoMono]].forEach(([nama,sumber,masuk])=>{
        const kosong=D.toko.filter(masuk).filter(t=>!sumber.some(x=>x.k===t.toko_kode&&x.bulan===b&&x.periode==='M'+m.w));
        if(!kosong.length)return;
        const ke=()=>{periodeR='M'+m.w;kelompok=nama==='Monobrand'?'MONO':'ALL';brandPilih='';tab='Rekonsiliasi';bulan===b?render():gantiBulan(b)};
        tambah(`rk|${b}|${m.w}|${nama}`,sejak,`${nama} minggu ${m.w} ${namaBulan(b)} belum diisi`,`${kosong.length} toko, batas ${tg(m.sampai)}`,ke);
        rekon.push({nama,urut:`${b}|${m.w}`,minggu:`Minggu ${m.w} ${namaBulan(b)}`,toko:kosong.length,batas:m.sampai,ke,satu:r.pop()})});
    }));
    ringkas(r,rekon,x=>x.nama,isi=>{const nama=isi[0].nama,judul=`Rekonsiliasi ${nama}: ${isi.length} minggu belum diisi`;
      return {judul,isi:`${isi[0].minggu} sampai ${isi[isi.length-1].minggu}`,ke:()=>rincian(judul,['Minggu','Toko','Batas'],isi.map(x=>[[x.minggu,x.toko,tg(x.batas)],x.ke,'Isi']))}});
    const depan=KPI.geser(KPI.akhirBulan(ym),1).slice(0,7);
    [ym,depan].forEach(b=>{
      const sejak=KPI.geser(b+'-01',-2);if(hari<sejak)return;
      const kosong=D.toko.filter(t=>!A.target.some(x=>x.k===t.toko_kode&&x.bulan===b&&x.all&&(x.jete||tokoMono(t))));
      if(kosong.length)tambah('tg|'+b,sejak,`Target ${namaBulan(b)} belum lengkap`,`${kosong.length} toko`,()=>{tab='Kelola';sub='Target';bulan===b?render():gantiBulan(b)});
    });
  }
  const lapor=[];
  (D.belum_lapor||[]).filter(x=>!x.hariIni).forEach(x=>{
    const k=x.toko_kode,n=t=>KPI.kerja(A,k,t,KPI.geser(hari,-1)).length,sisa=n(D.batas[k])-n(x.tanggal);
    if(!x.perluPengajuan&&sisa>2)return;
    const keadaan=x.perluPengajuan?'lewat batas, perlu pengajuan':'sisa '+Math.max(0,sisa)+' hari kerja';
    const ke=()=>{if(!admin())return susulan(x);saring.toko=k;kelompok=tokoMono(cariToko(k))?'MONO':'ALL';brandPilih='';tab='Dashboard';bulan===x.tanggal.slice(0,7)?render():gantiBulan(x.tanggal.slice(0,7))};
    // tanggal data sudah ada di judul, jadi baris waktu tidak mengulangnya
    tambah(`lp|${k}|${x.tanggal}|${x.perluPengajuan?'lewat':'h2'}`,x.tanggal,`Laporan ${tg(x.tanggal)} belum diisi`,`${toko(k)} · ${keadaan}`,ke);
    r.at(-1).jam='Pengingat';
    lapor.push({k,urut:x.tanggal,lewat:x.perluPengajuan,keadaan,ke,satu:r.pop()});
  });
  const rentang=isi=>isi[0].urut===isi[isi.length-1].urut?tg(isi[0].urut):`${tg(isi[0].urut)} sampai ${tg(isi[isi.length-1].urut)}`;
  const batasnya=lewat=>lewat?'lewat batas, perlu pengajuan':'hampir lewat batas';
  // admin memantau semua toko: satu ringkasan per status. Sales mengisi sendiri: satu per toko per status
  ringkas(r,lapor,x=>(admin()?'semua':x.k)+'|'+(x.lewat?'lewat':'h2'),isi=>{
    const {k,lewat}=isi[0],perToko=[...new Set(isi.map(x=>x.k))].map(t=>isi.filter(x=>x.k===t));
    if(admin()){
      const judul=`${isi.length} laporan belum diisi, ${batasnya(lewat)}`;
      return {judul,isi:`${perToko.length} toko · ${rentang(isi)}`,ke:()=>rincian(judul,['Toko','Jumlah','Tanggal'],
        // dibuka di dashboard pada tanggal terlama toko itu
        perToko.map(a=>[[toko(a[0].k),a.length,rentang(a)],a[0].ke,'Buka']))};
    }
    const judul=`${toko(k)}: ${isi.length} laporan belum diisi`;
    return {judul,isi:`${rentang(isi)} · ${batasnya(lewat)}`,ke:()=>rincian(judul,['Tanggal','Keterangan'],isi.map(x=>[[tg(x.urut),x.keadaan],x.ke,x.lewat?'Buka':'Isi']))};
  });
  return r;
}
function bukaSales(n){
  // pengajuan yang dibatalkan sudah tidak ada di daftar, jadi rinciannya ditampilkan di sini
  if(n.aksi==='BATAL_AJUAN')return dialog(`Pengajuan dibatalkan · ${esc(toko(n.toko))}`,`<p><small>Data ${n.tanggal?tg(n.tanggal):'-'} · dibatalkan ${esc(n.jam)} oleh ${esc(namaUser(n.oleh))}</small></p>`+tbl(['Isian','Nilai'],[['Alasan',esc(n.data.alasan||'-')]]));
  if(n.jenis==='Pengajuan'){tab='Pengajuan';return render()}
  const d=n.data,uang=v=>v===undefined?'-':rp(v);
  const isi=n.jenis==='Video'?[['Video',link(d.link,'Buka video')]]
    :[['Omset kotor',uang(d.omset_kotor)],['Pesanan batal',uang(d.pesanan_batal)],['Order',rb(d.jumlah_order)],['Pengunjung',rb(d.pengunjung)],['Biaya iklan',uang(d.biaya_iklan)],['Kendala',esc(d.kendala||'-')],['Butuh bantuan',esc(d.butuh_bantuan||'-')],['Produk habis',esc(d.produk_habis||'-')]];
  dialog(`${n.jenis} ${esc(namaUser(n.oleh))} · ${esc(toko(n.toko))}`,`<p><small>Data ${n.tanggal?tg(n.tanggal):'-'} · dikirim ${esc(n.jam)}</small></p>`+tbl(['Isian','Nilai'],isi));
}
const semua=()=>{const s=status();return [...daftar.map(n=>({...n,judul:n.aksi==='SETUJUI'?'Pengajuan disetujui':n.aksi==='TOLAK'?'Pengajuan ditolak':`${namaUser(n.oleh)}: ${n.aksi==='BATAL_AJUAN'?'membatalkan pengajuan':n.aksi==='AJUKAN'?'mengajukan isian susulan':`${n.aksi==='UBAH'?'mengubah':'mengirim'} ${n.jenis.toLowerCase()}`}`,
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
    urut=f?[...el.querySelectorAll(`[data-n="${f.dataset.n}"]`)].indexOf(f):-1,
    lama=el.querySelector('.daftar'),atas=gulir?[...lama.querySelectorAll('.isi')].find(x=>x.getBoundingClientRect().bottom>lama.getBoundingClientRect().top):null,
    jangkar=atas&&{v:atas.dataset.v,y:atas.getBoundingClientRect().top-lama.getBoundingClientRect().top};
  el._html=html;el.innerHTML=html;
  const d=el.querySelector('.daftar');
  if(d){d.scrollTop=gulir;
    const x=jangkar&&[...d.querySelectorAll('.isi')].find(y=>y.dataset.v===jangkar.v);
    if(x)d.scrollTop+=x.getBoundingClientRect().top-d.getBoundingClientRect().top-jangkar.y}
  if(!f||el===lonceng)return;
  const sama=[...el.querySelectorAll(`[data-n="${f.dataset.n}"]`)];
  const ke=sama.find(x=>x.dataset.v===f.dataset.v)||sama[Math.min(urut,sama.length-1)];
  (ke&&!ke.disabled?ke:el).focus({preventScroll:true});
}
function keadaan(){
  if(galat)return `<div class="kabar beda"><span>${galat==='offline'?'Tidak ada koneksi.':'Gagal memperbarui.'} ${dimuat?'Daftar terakhir tetap ditampilkan.':'Aktivitas belum termuat.'}</span><button type="button" data-n="ulang" title="Coba lagi">Coba lagi</button></div>`;
  return dimuat?'':'<div class="kabar muat"><span>Memuat notifikasi…</span></div>';
}
function gambar(){
  if(!token||!D?.user){lonceng.hidden=panel.hidden=true;tulis(panel,'');return}
  const list=semua(),baru=list.filter(n=>n.baru).length,tampil=saring(list),belum=tampil.filter(n=>n.baru).length,
    cakupan=kat==='Semua'?'semua':kat,hapusLabel=kat==='Semua'?'Hapus semua':'Hapus notifikasi '+kat;
  lonceng.hidden=false;panel.hidden=!buka;
  lonceng.setAttribute('aria-expanded',buka);lonceng.setAttribute('aria-label',`Notifikasi, ${baru} belum dibaca`);
  tulis(lonceng,`<i class="fa-solid fa-bell" aria-hidden="true"></i>${baru?`<em>${baru>99?'99+':baru}</em>`:''}`);
  // umumkan hanya saat jumlah baru bertambah, bukan setiap polling
  if(dimuat){if(baruLama!==null&&baru>baruLama)suara.textContent=`${baru} notifikasi belum dibaca`;baruLama=baru}
  if(!buka)return;
  panel.setAttribute('aria-modal',HP());
  tulis(panel,`<div class="kepala"><h2 id="ntf-judul" title="Notifikasi">Notifikasi</h2><small>${baru?baru+' belum dibaca':'Semua sudah dibaca'}</small><button type="button" class="lipatan" data-n="alat" title="Filter dan aksi" aria-label="Filter dan aksi, kategori ${kat}" aria-expanded="${alat}" aria-controls="ntf-alat">${kat==='Semua'?'Filter':kat} <i class="fa-solid fa-chevron-down" aria-hidden="true"></i></button><button type="button" class="tutup" data-n="tutup" title="Tutup">Tutup</button></div>
  <div class="alat" id="ntf-alat" ${alat?'':'hidden'}><div class="bar saringan" role="group" aria-label="Kategori">${kategori().map(k=>{const j=list.filter(n=>n.baru&&(k==='Semua'||n.jenis===k)).length;return `<button type="button" data-n="kat" data-v="${k}" title="${k}${j?', '+j+' belum dibaca':''}" aria-pressed="${k===kat}" class="${k===kat?'on':''}">${k}${j?` <b>${j}</b>`:''}</button>`}).join('')}</div>
  <div class="bar massal"><button type="button" data-n="semuaBaca" title="Tandai ${cakupan} dibaca" ${belum?'':'disabled'}>Tandai ${cakupan} dibaca</button><button type="button" data-n="semuaHapus" title="${hapusLabel}" ${tampil.length?'':'disabled'}>${hapusLabel}</button></div></div>
  ${keadaan()}
  <div class="daftar"${tampil.length?' role="list"':''}>${tampil.map(n=>`<div role="listitem" class="item${n.baru?' baru':''}"><button type="button" class="isi" data-n="ke" data-v="${esc(n.id)}" title="Buka: ${esc(n.judul)}"><b>${esc(n.judul)}</b><small>${esc(n.isi)}</small><small class="kapan">${n.baru?'<span class="tanda">Baru</span> ':''}${esc(n.jam)}</small></button>
  ${n.baru?`<button type="button" class="aksi" data-n="baca" data-v="${esc(n.id)}" title="Tandai dibaca" aria-label="Tandai dibaca: ${esc(n.judul)}"><i class="fa-solid fa-check" aria-hidden="true"></i></button>`:''}<button type="button" class="aksi" data-n="hapus" data-v="${esc(n.id)}" title="Hapus" aria-label="Hapus: ${esc(n.judul)}"><i class="fa-solid fa-trash" aria-hidden="true"></i></button></div>`).join('')
  ||(dimuat?`<p class="kosong">${kat==='Semua'?'Belum ada notifikasi.':'Tidak ada notifikasi di kategori '+kat+'.'}</p>`:'')}</div>`);
}
function tutup(fokus){if(!buka)return;buka=false;gambar();if(fokus)lonceng.focus()}
kotak.onclick=e=>{const b=e.target.closest('[data-n]');if(!b||b.disabled)return;e.stopPropagation();const {n,v}=b.dataset;
  if(n==='buka'){if(buka)return tutup();buka=true;gambar();panel.focus();ambil()}
  else if(n==='tutup')tutup(true);
  else if(n==='ulang')ambil();
  else if(n==='alat'){alat=!alat;gambar()}
  else if(n==='kat'){kat=v;gambar()}
  else if(n==='baca')simpan('b',[v]);
  else if(n==='hapus'){
    const x=semua().find(y=>y.id===v);
    if(x?.jenis==='Pengingat'&&!confirm(`Hapus "${x.judul}"? ${x.ringkasan?'Ringkasan ini baru muncul lagi bila ada tambahan yang belum diisi.':'Pengingat yang dihapus tidak muncul lagi walau datanya belum diisi.'}`))return;
    simpan('h',[v])}
  else if(n==='semuaBaca')simpan('b',saring(semua()).map(x=>x.id));
  else if(n==='semuaHapus'){
    const kena=saring(semua()),ingat=kena.some(x=>x.jenis==='Pengingat');
    // daftar diambil sebelum konfirmasi, jadi notifikasi yang masuk belakangan tidak ikut terhapus
    if(confirm(`Hapus ${kena.length} notifikasi ${kat==='Semua'?'dari semua kategori':'kategori '+kat} di perangkat ini?${ingat?' Pengingat yang dihapus tidak muncul lagi walau datanya belum diisi.':''}`))simpan('h',kena.map(x=>x.id))}
  else{const x=semua().find(y=>y.id===v);if(!x)return;buka=false;simpan('b',[v]);lonceng.focus({preventScroll:true});x.ke()}};
document.addEventListener('keydown',e=>{
  if(!buka)return;
  if(e.key==='Escape')return tutup(true);
  if(e.key!=='Tab'||!HP())return;  // lembar bawah di HP: Tab berputar di dalam
  const f=[...panel.querySelectorAll('button:not(:disabled)')].filter(x=>x.getClientRects().length),ujung=e.shiftKey?f[0]:f.at(-1);
  if(document.activeElement===ujung||!panel.contains(document.activeElement)){e.preventDefault();(e.shiftKey?f.at(-1):f[0])?.focus()}
});
/* di layar lebar panel bukan modal: Tab yang keluar dari notifikasi menutupnya */
kotak.addEventListener('focusout',e=>{if(buka&&!HP()&&e.relatedTarget&&!kotak.contains(e.relatedTarget))tutup()});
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
const kosongkan=()=>{daftar=[];buka=false;alat=false;kat='Semua';dimuat=false;galat='';terakhir=0;baruLama=null;suara.textContent=''};
const renderAsli=render;
render=function(){renderAsli();if(!D?.user)return;if(sesi!==token){sesi=token;kosongkan()}gambar();segarkan()};
const keluarAsli=keluar;
keluar=function(){kosongkan();sesi='';lonceng.hidden=panel.hidden=true;tulis(panel,'');keluarAsli()};
setInterval(()=>{if(!document.hidden)ambil()},120000);
document.addEventListener('visibilitychange',segarkan);
addEventListener('online',ambil);
/* dibaca atau dihapus di tab lain: badge dan daftar di tab ini ikut */
addEventListener('storage',e=>{if(token&&D?.user&&e.key===kunci())gambar()});
addEventListener('offline',()=>{if(token&&D?.user){galat='offline';gambar()}});
})();
