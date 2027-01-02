/* Toko monobrand: pemisahan All Brand / Monobrand di Dashboard, Briefing, dan Rekonsiliasi.
   Angka kedua kelompok tidak pernah dijumlahkan. */
let kelompok='ALL', brandPilih='';
const tokoMono=t=>t?.tipe==='MONO';
const cariToko=k=>D.toko.find(t=>t.toko_kode===k);
const isMono=()=>kelompok==='MONO';
const adaMono=()=>D.toko.some(tokoMono);
const daftarBrand=()=>[...new Set(D.toko.filter(tokoMono).map(t=>t.brand))].sort();
function tokoTampil(){
  // akun yang hanya memegang satu kelompok langsung diarahkan ke kelompoknya
  if(!isMono()&&adaMono()&&D.toko.every(tokoMono))kelompok='MONO';
  if(isMono()&&!adaMono())kelompok='ALL';
  if(brandPilih&&!daftarBrand().includes(brandPilih))brandPilih='';
  return D.toko.filter(t=>isMono()?tokoMono(t)&&(!brandPilih||t.brand===brandPilih):!tokoMono(t));
}
const namaKelompok=()=>isMono()?'Monobrand'+(brandPilih?' '+brandPilih:''):'All Brand';
const labelBrand=t=>tokoMono(t)?t.brand:'All Brand';
function pilihKelompok(){
  tokoTampil();
  if(!adaMono()||D.toko.every(tokoMono)&&daftarBrand().length<2)return '';
  const tombol=(jenis,nilai,label,aktif)=>`<button type="button" data-${jenis}="${esc(nilai)}" class="${aktif?'on':''}" aria-pressed="${aktif}">${esc(label)}</button>`;
  return `<div class="bar kelompok" role="group" aria-label="Kelompok toko">${D.toko.every(tokoMono)?'':tombol('kel','ALL','All Brand',!isMono())+tombol('kel','MONO','Monobrand',isMono())}
  ${isMono()&&daftarBrand().length>1?'<span class="pisah"></span>'+tombol('brand','','Semua brand',!brandPilih)+daftarBrand().map(b=>tombol('brand',b,b,brandPilih===b)).join(''):''}</div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-kel],[data-brand]');if(!b||!D)return;
  if($('#simpan')&&!$('#simpan').disabled&&!confirm('Perubahan belum disimpan. Pindah kelompok?'))return;
  if(b.dataset.kel!==undefined){kelompok=b.dataset.kel;brandPilih=''}else brandPilih=b.dataset.brand;
  saring.toko='';mingguKe=0;render();
});
/* ringkasan per brand di dashboard monobrand */
function tabelBrand(R){
  if(!isMono()||brandPilih)return '';
  const baris=daftarBrand().map(b=>{
    const t=R.toko.filter(x=>cariToko(x.k)?.brand===b),target=jml(t,'target'),omzet=t.some(x=>x.omzet!==null)?t.reduce((a,x)=>a+(x.omzet||0),0):null;
    return {b,n:t.length,target,omzet};
  }).filter(x=>x.n).sort((a,b)=>b.omzet-a.omzet);
  return '<h2 class="seksi">Capaian per brand</h2><div class="c">'+tbl(['Brand','Jumlah toko','Target','Pencapaian','Target (%)','Sisa target'],baris.map(x=>
    [on(()=>{brandPilih=x.b;saring.toko='';render()},esc(x.b),'angka-link'),x.n,x.target?rp(x.target):'Belum diisi',uang(x.omzet),x.target&&x.omzet!==null?persen(x.omzet/x.target):'-',x.target?(x.omzet>=x.target?'<span class="ok">Tercapai</span>':rp(x.target-x.omzet)):'-']))+'</div>';
}
