/* Cek link video & flash sale per hari, dan KPI per toko. Minimal: 1 video dan 3 link flash sale berbeda per hari kerja */
const MIN_FS=3;let cek={bln:'',mode:'minggu',m:null,toko:'',d:null,jns:'fs'},kpiMode='toko';
const hariKe=t=>new Date(t+'T00:00:00Z').getUTCDay();
const tglBulan=b=>{const n=new Date(Date.UTC(+b.slice(0,4),+b.slice(5),0)).getUTCDate();return [...Array(n)].map((_,i)=>b+'-'+String(i+1).padStart(2,'0'))};
const liburkah=(t,k)=>hariKe(t)===0||cek.d.libur.some(l=>l.tanggal===t&&(l.toko_kode==='SEMUA'||l.toko_kode===k));
function selCek(k,t){
  const toko=cek.d.toko.find(x=>x.toko_kode===k),v=cek.d.video.filter(x=>x.toko_kode===k&&x.tanggal_data===t).map(x=>x.link),l=cek.d.laporan.find(x=>x.toko_kode===k&&x.tanggal_data===t)||{};
  const f=[...new Set([l.link_flash_sale,l.link_flash_sale_2,l.link_flash_sale_3].filter(Boolean))],ok=v.length>0&&f.length>=MIN_FS;
  const s=ok?'ok':liburkah(t,k)?'libur':t>toko.hari_ini?'nanti':t===toko.hari_ini?'proses':v.length||f.length?'kurang':'kosong';
  return {v,f,s,wajib:!liburkah(t,k)&&t<toko.hari_ini};
}
const chip=c=>c.s==='libur'?'<small>Libur</small>':c.s==='nanti'?'':`<span class="cp ${c.v.length?'y':'n'}">Video ${c.v.length||'✗'}</span><span class="cp ${c.f.length>=MIN_FS?'y':'n'}">FS ${c.f.length}/${MIN_FS}</span>`;
function ringkasToko(t){
  const k=t.toko_kode,hari=tglBulan(cek.bln).map(d=>({d,...selCek(k,d)})).filter(x=>x.wajib);
  return {k,nama:t.nama_toko,n:hari.length,total:tglBulan(cek.bln).filter(d=>!liburkah(d,k)).length,v:hari.filter(x=>x.v.length).length,f:hari.filter(x=>x.f.length>=MIN_FS).length,
    kurang:hari.filter(x=>x.s!=='ok').map(x=>x.d),salah:cek.d.salah.filter(x=>x.toko_kode===k),sales:cek.d.ringkas.find(r=>r.toko_kode===k)?.sales||[]};
}
async function muatCek(gambar){
  if(cek.bln!==D.bulan){cek.bln=D.bulan;cek.d=null;cek.m=null}
  const b=cek.bln,h=tglBulan(b);
  try{
    const d=await call('data',{bulan:b,dari:h[0],sampai:h.at(-1)});
    d.salah=admin()?(await call('kinerja',{bulan:b})).flatMap(p=>p.ditolak.map(x=>({...x,oleh:p.username}))):[];
    cek.d=d;cek.m=null;gambar();
  }catch(e){const x=$('#cek');if(x)x.innerHTML=`<il-state nama="error-state"></il-state><p class="kosong">${esc(e.message)}</p>`}
}
function minggu(){
  const out=[];tglBulan(cek.bln).forEach(t=>{if(!out.length||hariKe(t)===1)out.push([]);out.at(-1).push(t)});return out;
}
function gambarCek(){
  const el=$('#cek');if(!el||!cek.d)return;const toko=cek.d.toko;
  if(!toko.length){el.innerHTML='<il-state nama="empty-reports"></il-state><p class="kosong">Belum ada toko.</p>';return}
  const tombol=(a,v,l,on)=>`<button type="button" data-${a}="${v}" class="${on?'p':''}">${l}</button>`;
  let isi='',ket='';
  if(cek.mode==='minggu'){
    const W=minggu();if(cek.m===null){const i=W.findIndex(w=>w.at(-1)>=toko[0].hari_ini);cek.m=i<0?W.length-1:i}
    const w=W[cek.m]||W[0],fs=cek.jns==='fs',min=fs?MIN_FS:1;
    const kotak=(k,t)=>{const c=selCek(k,t),n=(fs?c.f:c.v).length,libur=liburkah(t,k),hari=toko.find(x=>x.toko_kode===k).hari_ini;
      const cls=t>hari?'':n>=min?'':libur?'':t===hari?'x-proses':'x-kurang';
      return `<td class="${cls}" data-sel="${esc(k)}|${t}" tabindex="0">${t>hari||(libur&&!n)?'':n}</td>`};
    isi=`<div class="bar">${tombol('jns','fs','Flash sale',fs)}${tombol('jns','video','Video',!fs)}</div>
    <div class="bar">${W.map((x,i)=>tombol('m',i,x.length>1?`${+x[0].slice(8)}–${+x.at(-1).slice(8)}`:+x[0].slice(8),i===cek.m)).join('')}</div>
    <div class="w"><table class="cek grid"><tr><th>Toko</th>${w.map(t=>`<th class="${hariKe(t)?'':'x-minggu'}">${['Min','Sen','Sel','Rab','Kam','Jum','Sab'][hariKe(t)]}<br>${t.slice(8)}/${t.slice(5,7)}</th>`).join('')}</tr>
    ${toko.map(x=>`<tr><th>${esc(x.nama_toko)}</th>${w.map(t=>kotak(x.toko_kode,t)).join('')}</tr>`).join('')}</table></div>`;
    ket=`Angka = jumlah link ${fs?'flash sale berbeda':'video'} (minimal ${min} per hari). Merah muda = belum terpenuhi · Biru = hari ini, masih berjalan · Kosong = libur atau belum waktunya.`;
  }else{
    const h=tglBulan(cek.bln),kosong=(hariKe(h[0])+6)%7;
    isi=`<label>Toko<select id="ct"><option value="">Semua toko</option>${toko.map(x=>`<option value="${esc(x.toko_kode)}" ${x.toko_kode===cek.toko?'selected':''}>${esc(x.nama_toko)}</option>`).join('')}</select></label>
    <div class="kal cekkal">${['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(x=>`<b>${x}</b>`).join('')}${'<i></i>'.repeat(kosong)}${h.map(t=>{
      const pilih=cek.toko?toko.filter(x=>x.toko_kode===cek.toko):toko,libur=pilih.every(x=>liburkah(t,x.toko_kode)),nanti=pilih.every(x=>t>x.hari_ini);
      const kurang=pilih.filter(x=>{const c=selCek(x.toko_kode,t);return !liburkah(t,x.toko_kode)&&t<=x.hari_ini&&c.s!=='ok'}).length;
      const proses=pilih.some(x=>t===x.hari_ini);
      const tanda=libur?'<small>Libur</small>':cek.toko?chip(selCek(cek.toko,t)):kurang?`<span class="bdg ${proses?'proses':''}" aria-label="${kurang} toko belum lengkap">${kurang}</span>`:'';
      return `<div class="${libur?'h-libur':nanti?'h-nanti':''}" ${cek.toko?`data-sel="${esc(cek.toko)}|${t}"`:`data-hari="${t}"`} tabindex="0"><em>${+t.slice(8)}</em>${tanda}</div>`}).join('')}</div>`;
    ket=`Putih = semua terpenuhi · Merah = libur · Angka bulat = jumlah toko yang belum lengkap (biru = hari ini, masih berjalan). Lengkap = 1 video dan ${MIN_FS} link flash sale. Ketuk tanggal untuk rinciannya.`;
  }
  el.innerHTML=`<div class="bar">${tombol('mode','minggu','Per minggu',cek.mode==='minggu')}${tombol('mode','bulan','Per bulan',cek.mode==='bulan')}</div>${isi}<p><small>${ket}</small></p>`;
}
function rinciCek(k,t){
  const c=selCek(k,t),salah=cek.d.salah.filter(x=>x.toko_kode===k&&x.tanggal===t),nama=cek.d.toko.find(x=>x.toko_kode===k).nama_toko;
  const daftar=(j,a)=>`<h3>${j}</h3>${a.length?`<ul>${a.map((u,i)=>/^https?:\/\//i.test(u)?`<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Buka ${j.toLowerCase()} ${i+1}</a></li>`:'').join('')}</ul>`:'<p>Belum ada.</p>'}`;
  dialog(`${esc(nama)} · ${tg(t)}`,daftar('Video',c.v)+daftar('Flash sale',c.f)+(salah.length?`<h3>Link ditolak</h3><ul>${salah.map(x=>`<li>${esc(namaUser(x.oleh))}: ${esc(x.jenis)} sudah dipakai ${tg(x.tanggal_lama)}</li>`).join('')}</ul>`:''));
}
function rinciHari(t){
  const a=cek.d.toko.map(x=>({x,c:selCek(x.toko_kode,t)})).filter(o=>!liburkah(t,o.x.toko_kode)&&t<=o.x.hari_ini&&o.c.s!=='ok');
  dialog(tg(t),a.length?tbl(['Toko','Status'],a.map(o=>[esc(o.x.nama_toko),chip(o.c)])):'<p>Tidak ada yang kurang.</p>');
}
function kpiToko(){
  const el=$('#cek');if(!el||!cek.d)return;
  const baris=cek.d.toko.map(t=>{const r=ringkasToko(t);
    r.omzet=cek.d.laporan.filter(l=>l.toko_kode===r.k&&l.tanggal_data<t.hari_ini).reduce((s,l)=>s+Number(l.omset_kotor)-Number(l.pesanan_batal),0);
    r.target=cek.d.capaian.find(c=>c.toko_kode===r.k)?.target||0;
    r.prorata=r.total?r.target*r.n/r.total:0;return r}).sort((a,b)=>b.kurang.length-a.kurang.length);
  const skor=(x,n)=>n?`<span class="cp ${x>=n?'y':'n'}">${x}/${n}</span>`:'-';
  el.innerHTML=tbl(['Toko','Video','Flash sale','Link ditolak','Omzet / target','Status','Tanggal belum lengkap'],baris.map(r=>{
    const lulus=r.n&&r.v>=r.n&&r.f>=r.n&&r.prorata&&r.omzet>=r.prorata;
    return [`${esc(r.nama)}<br><small>${r.sales.map(n=>esc(namaUser(n))).join(', ')||'Belum ada sales'}</small>`,skor(r.v,r.n),skor(r.f,r.n),r.salah.length||'-',r.prorata?pc(r.omzet/r.prorata):'-',
      `<span class="cp ${lulus?'y':'n'}">${lulus?'Tercapai':'Belum'}</span>`,r.kurang.length?r.kurang.map(d=>`<button type="button" class="tglk" data-sel="${esc(r.k)}|${d}">${+d.slice(8)}</button>`).join(''):'-']}))
    +'<p><small>Dihitung sampai kemarin, tanpa Minggu dan hari libur. Omzet = laporan sales (kotor dikurangi batal), dibanding target prorata sampai kemarin.</small></p>';
}
const kepalaBulan=()=>`<div class="bar">Bulan <input type="month" id="cb" value="${D.bulan}"></div>`;
function halamanCek(){setTimeout(()=>muatCek(gambarCek));return `<h1>Cek link harian</h1>${kepalaBulan()}<div id="cek"><p>Memuat…</p></div>`}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-sel],[data-hari],[data-mode],[data-m],[data-km],[data-jns]');if(!b)return;const s=b.dataset;
  if(s.km){kpiMode=s.km;render()}else if(!cek.d)return;
  else if(s.sel)rinciCek(...s.sel.split('|'));else if(s.hari)rinciHari(s.hari);
  else{if(s.mode)cek.mode=s.mode;else if(s.jns)cek.jns=s.jns;else cek.m=+s.m;gambarCek()}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('td[data-sel],.kal>div'))e.target.click()});
document.addEventListener('change',e=>{
  if(e.target.id==='ct'){cek.toko=e.target.value;gambarCek()}
  if(e.target.id==='cb'&&e.target.value)gantiBulan(e.target.value);
});
halaman['Cek Link']=['list-check',halamanCek];
/* admin: tabel cek harian tampil di menu Link, di atas peringatan dan daftar link */
const linkAsli=halaman.Link[1];
halaman.Link[1]=()=>halamanCek()+linkAsli().replace(/<h1>Video dan flash sale<\/h1><div class="bar">.*?<\/div>/,'<h2 class="seksi">Peringatan link</h2>');
if(halaman.KPI){const perSales=halaman.KPI[1];halaman.KPI[1]=()=>{
  const pilih=`<div class="bar"><button type="button" data-km="toko" class="${kpiMode==='toko'?'p':''}">Per toko</button><button type="button" data-km="sales" class="${kpiMode==='sales'?'p':''}">Per sales</button></div>`;
  if(kpiMode==='sales')return pilih+perSales();
  setTimeout(()=>muatCek(kpiToko));return `<h1>KPI toko</h1>${pilih}${kepalaBulan()}<div id="cek"><p>Memuat…</p></div>`}}
