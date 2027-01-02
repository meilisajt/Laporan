/* Kelola: aturan laporan dan hari kerja */
const BELUM_SIAP='<div class="c"><h2>Server belum diperbarui</h2><p>Pasang Aturan.gs, ganti fungsi aksiData_ dan daftarAksi_, lalu deploy versi baru di Apps Script.</p></div>';
const kirimAturan=(a,d)=>call(a,d).then(()=>{render();pesan('Tersimpan')}).catch(e=>pesan(e.message,1));
const YT=[['YA','Ya'],['TIDAK','Tidak']],yt=v=>v?'Ya':'Tidak';
const bukaAturan=new Set();
function kelolaLink(){
  if(!D.aturanLink?.pola||!D.analitik.link)return BELUM_SIAP;
  const p=D.aturanLink,v=x=>x?'YA':'TIDAK';
  const umum=panel('Link wajib (semua toko)',tbl(['Aturan','Nilai'],[['Link video wajib',yt(p.wajib.video)],['Link flash sale wajib',yt(p.wajib.flash)]])+`<div class="bar">${on(()=>form('Link wajib',[['video','Link video wajib','select',v(p.wajib.video),YT],['flash','Link flash sale wajib','select',v(p.wajib.flash),YT]],'aturLink',{bagian:'umum'}),'Ubah','p')}</div>`);
  const ulang=n=>n>1?n+' hari':'Tidak boleh';
  const ini=D.analitik.hari.slice(0,7),depan=KPI.geser(KPI.akhirBulan(ini),1).slice(0,7);
  const isian=x=>[['video','Video per hari kerja','number',x.video],['flash','Flash sale per hari kerja (0–3)','number',x.flash],['masaVideo','Link video boleh diulang (hari, 1 = tidak boleh)','number',x.masaVideo],['masa','Link flash sale boleh diulang (hari, 1 = tidak boleh)','number',x.masa],['sama','Video dan flash sale boleh sama','select',x.sama,YT]];
  const jadwal=(t,x)=>form('Jadwal baru '+esc(t.nama_toko),[['mulai','Berlaku mulai bulan','month',depan],...isian(x)],'aturLink',{bagian:'toko',toko_kode:t.toko_kode});
  const ubah=(t,m,x)=>form('Ubah aturan '+esc(t.nama_toko)+', '+namaBulan(m),isian(x),'aturLink',{bagian:'toko',toko_kode:t.toko_kode,mulai:m});
  const hapus=(t,m)=>{if(confirm(`Hapus aturan ${namaBulan(m)} untuk ${t.nama_toko}?`))kirimAturan('aturLink',{bagian:'toko',toko_kode:t.toko_kode,mulai:m,hapus:true})};
  const pakai=x=>x.masaVideo>1||x.masa>1||x.sama==='YA'?`Video: ${ulang(x.masaVideo)}, flash sale: ${ulang(x.masa)}, boleh sama: ${yt(x.sama==='YA')}`:'Tidak boleh';
  const toko_=panel('Aturan per toko','<p><small>Ketuk nama toko untuk melihat jadwal dan riwayat.</small></p>'+D.toko.map(t=>{
    const v=D.analitik.link[t.toko_kode],bulan=Object.keys(v).sort(),aktif=bulan.filter(m=>m<=ini).pop(),x=aturanDi(v,ini),nanti=bulan.filter(m=>m>ini).length;
    const baris=bulan.map(m=>{const y=aturanDi(v,m);return [(m?namaBulan(m):'Awal')+' '+(m===aktif?'<span class="tag">Berlaku</span>':m>ini?'<span class="tag">Terjadwal</span>':'<span class="tag abu">Lama</span>'),y.video,y.flash,pakai(y),m?on(()=>ubah(t,m,y),'Ubah')+' '+on(()=>hapus(t,m),'Hapus'):'']});
    return `<details class="info" ${bukaAturan.has(t.toko_kode)?'open':''} ontoggle="bukaAturan[this.open?'add':'delete']('${esc(t.toko_kode)}')"><summary><b>${esc(t.nama_toko)}</b><br><small>Video ${x.video}/hari, flash sale ${x.flash}/hari${nanti?`, ${nanti} jadwal mendatang`:''}</small></summary>${tbl(['Mulai','Video per hari','Flash per hari','Pakai ulang link',''],baris)}<div class="bar">${on(()=>jadwal(t,x),'Tambah jadwal','p')}</div></details>`}).join(''));
  const daftar=['video','flash'].flatMap(j=>p.pola[j].map(x=>[j==='video'?'Video':'Flash sale',esc(x),on(()=>{if(confirm(`Hapus pola ${x}?`))kirimAturan('aturLink',{bagian:'pola',jenis:j,pola:x,hapus:true})},'Hapus')]));
  const pola=panel('Pola link yang diterima',`<p><small>Link harus diawali salah satu pola; * mewakili teks tanpa "/". Jenis tanpa pola menerima semua link.</small></p>`+(daftar.length?tbl(['Jenis','Pola',''],daftar):'')+`<div class="bar">${on(()=>form('Tambah pola link',[['jenis','Jenis','select','video',[['video','Video'],['flash','Flash sale']]],['pola','Pola, contoh shopee.co.id/*/video']],'aturLink',{bagian:'pola'}),'Tambah pola','p')}</div>`);
  return umum+toko_+pola;
}
function kelolaHariKerja(){
  if(!D.aturanLink?.hari)return BELUM_SIAP;
  const b=D.bulan,s=D.aturanLink.hari[b],[y,m]=b.split('-').map(Number),n=new Date(y,m,0).getDate(),awal=(new Date(y,m-1,1).getDay()+6)%7;
  const kotak=Array.from({length:n},(_,i)=>{const d=i+1,c=s?s.includes(d):new Date(y,m-1,d).getDay()!==0;return `<button type="button" class="hk${c?' p':''}" data-h="${d}" aria-pressed="${c}" onclick="this.setAttribute('aria-pressed',this.classList.toggle('p'))">${d}</button>`}).join('');
  return `<div class="bar">${window.pemilihBulan?pemilihBulan(1):''}</div>`+panel('Hari kerja',`<p><small>${s?'Memakai pengaturan tersimpan.':'Otomatis: semua hari selain Minggu.'} Tanggal berwarna = hari kerja. Ketuk untuk mengubah.</small></p><div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;max-width:420px">${'Sen Sel Rab Kam Jum Sab Min'.split(' ').map(x=>`<small>${x}</small>`).join('')}${'<span></span>'.repeat(awal)}${kotak}</div><div class="bar">${on(()=>kirimAturan('aturHari',{bulan:b,hari:[...document.querySelectorAll('.hk.p')].map(i=>+i.dataset.h)}),'Simpan','p')}${on(()=>kirimAturan('aturHari',{bulan:b,hari:null}),'Kembali ke otomatis')}</div>`);
}
function aturanSales(){
  if(!D.aturanLink?.batas)return BELUM_SIAP;
  const b=D.aturanLink.batas;
  return panel('Batas pelaporan sales',`<p>Laporan susulan bisa diisi langsung sampai <b>${b} hari kerja</b>. Lewat dari itu perlu pengajuan.</p><div class="bar">${on(()=>form('Batas pelaporan',[['batas','Batas (hari kerja)','number',b]],'aturLink',{bagian:'umum'}),'Ubah','p')}</div>`);
}
