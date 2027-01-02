/* Lonceng notifikasi: update sales + pengingat H-2. Status baca/hapus disimpan di browser ini. */
(function(){
let daftar=[],buka=false,kat='Semua',terakhir=0,pemilik='';
const kunci=()=>'ntf:'+D.user.username;
const status=()=>{try{return JSON.parse(localStorage.getItem(kunci()))||{b:[],h:[]}}catch(e){return {b:[],h:[]}}};
const simpan=(jenis,ids)=>{const s=status();s[jenis]=[...new Set([...s[jenis],...ids])].slice(-600);try{localStorage.setItem(kunci(),JSON.stringify(s))}catch(e){}gambar()};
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

const kotak=document.createElement('div');kotak.id='ntf';document.body.append(kotak);
function gambar(){
  if(!token||!D?.user){kotak.innerHTML='';return}
  const list=semua(),baru=list.filter(n=>n.baru).length,tampil=list.filter(n=>kat==='Semua'||n.jenis===kat);
  kotak.innerHTML=`<button data-n="buka" class="lonceng" title="Notifikasi" aria-label="Notifikasi, ${baru} belum dibaca"><i class="fa-solid fa-bell"></i>${baru?`<em>${baru>99?'99+':baru}</em>`:''}</button>`+(buka?`<div class="panel">
  <div class="bar">${['Semua','Laporan','Video','Pengajuan','Pengingat'].map(k=>`<button data-n="kat" data-v="${k}" class="${k===kat?'on':''}">${k} ${list.filter(n=>n.baru&&(k==='Semua'||n.jenis===k)).length||''}</button>`).join('')}</div>
  <div class="bar"><button data-n="semuaBaca">Tandai semua dibaca</button><button data-n="semuaHapus">Hapus yang tampil</button></div>
  ${tampil.map(n=>`<div class="item${n.baru?' baru':''}"><button class="isi" data-n="ke" data-v="${esc(n.id)}"><b>${esc(n.judul)}</b><small>${esc(n.isi)}</small><small>${esc(n.jam)}</small></button>
  <button data-n="baca" data-v="${esc(n.id)}" title="Tandai dibaca" aria-label="Tandai dibaca"><i class="fa-solid fa-check"></i></button><button data-n="hapus" data-v="${esc(n.id)}" title="Hapus" aria-label="Hapus"><i class="fa-solid fa-trash"></i></button></div>`).join('')||'<p><small>Tidak ada notifikasi.</small></p>'}</div>`:'');
}
kotak.onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;e.stopPropagation();const {n,v}=b.dataset;
  const tampil=()=>semua().filter(x=>kat==='Semua'||x.jenis===kat).map(x=>x.id);
  if(n==='buka'){buka=!buka;gambar();if(buka)ambil()}
  else if(n==='kat'){kat=v;gambar()}
  else if(n==='baca')simpan('b',[v]);
  else if(n==='hapus')simpan('h',[v]);
  else if(n==='semuaBaca')simpan('b',tampil());
  else if(n==='semuaHapus'){if(confirm('Hapus semua notifikasi yang tampil?'))simpan('h',tampil())}
  else{const x=semua().find(y=>y.id===v);if(!x)return;buka=false;simpan('b',[v]);x.ke()}};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&buka){buka=false;gambar();kotak.querySelector('.lonceng')?.focus()}});
/* fetch langsung supaya tidak memunculkan layar "Memproses" */
async function ambil(){
  if(!token||!D?.user)return;terakhir=Date.now();
  try{const r=await(await fetch(api,{method:'POST',body:JSON.stringify({aksi:'notif',token,data:{}})})).json();if(r.ok){daftar=r.data;gambar()}}catch(e){}
}
/* klik di luar panel = tertutup */
document.addEventListener('click',e=>{if(buka&&!e.target.closest('#ntf')){buka=false;gambar()}},true);
const renderAsli=render;
render=function(){renderAsli();if(!D?.user)return;if(pemilik!==D.user.username){pemilik=D.user.username;daftar=[];terakhir=0}gambar();if(Date.now()-terakhir>60000)ambil()};
const keluarAsli=keluar;
keluar=function(){buka=false;daftar=[];pemilik='';kotak.innerHTML='';keluarAsli()};
setInterval(ambil,120000);
})();
