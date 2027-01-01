/* Kelola > Toko > Daftar toko: tambah dan ubah toko (All Brand atau Monobrand) */
const PLATFORM=['Shopee','Tiktok','Tokopedia','Lainnya'];
function isianToko(t={}){
  const brand=[...new Set((D.semua_toko||[]).map(x=>x.brand).filter(Boolean))].sort();
  const isian=[
    ['zona_waktu','Zona waktu','select',t.zona_waktu||'WIB',[['WIB','WIB'],['WITA','WITA'],['WIT','WIT']]]];
  // toko yang sudah punya data: identitasnya dikunci
  if(!t.terpakai)isian.unshift(
    ['nama_toko','Nama toko','text',t.nama_toko||''],
    ['tipe','Jenis toko','select',t.tipe||'MONO',[['MONO','Monobrand (1 brand)'],['ALL','All Brand']]],
    ['brand',`Brand<small class="hint">Khusus monobrand. Sudah ada: ${esc(brand.join(', ')||'-')}</small>`,'text',t.brand||'',null,1],
    ['platform','Platform','select',t.platform||'Shopee',PLATFORM.map(p=>[p,p])]);
  if(t.toko_kode)isian.push(['aktif','Aktif','select',t.aktif||'YA',YT]);
  return isian;
}
const tambahToko=()=>form('Tambah toko',isianToko(),'tambahToko');
const ubahToko=t=>form('Ubah toko '+esc(t.toko_kode)+(t.terpakai?`<small class="hint">${esc(t.nama_toko)}. Nama, jenis, dan brand dikunci karena sudah ada data.</small>`:''),isianToko(t),'ubahToko',{toko_kode:t.toko_kode});
function kelolaToko(){
  if(!D.semua_toko)return BELUM_SIAP;
  const urut=[...D.semua_toko].sort((a,b)=>a.toko_kode.localeCompare(b.toko_kode,'id',{numeric:true}));
  return panel('Daftar toko',`<p>${on(tambahToko,'Tambah toko','p')}</p><p><small>Kode toko dibuat otomatis. Toko nonaktif tidak muncul di laporan dan dashboard.</small></p>`
    +tbl(['Nama toko','Kode','Jenis / brand','Platform','Zona','Aktif',''],urut.map(t=>[esc(t.nama_toko),esc(t.toko_kode),`<span class="tag${tokoMono(t)?'':' abu'}">${esc(labelBrand(t))}</span>`,esc(t.platform||'-'),esc(t.zona_waktu),t.aktif==='YA'?'Ya':'Tidak',on(()=>ubahToko(t),'Ubah')])))
    +panel('Batas toko per sales',`<p>Satu sales maksimal memegang <b>${D.maks_toko}</b> toko (All Brand dan monobrand digabung).</p><div class="bar">${on(()=>form('Batas toko per sales',[['nilai','Maksimal toko','number',D.maks_toko]],'pengaturan',{kunci:'maks_toko_per_sales'}),'Ubah')}</div>`);
}
