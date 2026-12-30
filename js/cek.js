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
const HARI=['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
const ikon=n=>`<i class="fa-solid fa-${n}" aria-hidden="true"></i>`;
const seg=(a,pilih,opsi)=>`<div class="ck-seg">${opsi.map(([v,l])=>`<button type="button" data-${a}="${v}" class="${v===pilih?'aktif':''}" aria-pressed="${v===pilih}">${l}</button>`).join('')}</div>`;
const lewatHari=(t,x)=>t<x.hari_ini&&!liburkah(t,x.toko_kode);
/* ringkasan periode: jns 'fs', 'video', atau 'semua' (keduanya) */
function statistikCek(daftar,hari,jns){
  const penuh=c=>jns==='fs'?c.f.length>=MIN_FS:jns==='video'?c.v.length>0:c.s==='ok';
  let wajib=0,ok=0,lengkap=0,kini=0;
  daftar.forEach(x=>{const h=hari.filter(t=>lewatHari(t,x)),n=h.filter(t=>penuh(selCek(x.toko_kode,t))).length;
    wajib+=h.length;ok+=n;if(h.length&&n===h.length)lengkap++;
    if(hari.includes(x.hari_ini)&&!liburkah(x.hari_ini,x.toko_kode)&&!penuh(selCek(x.toko_kode,x.hari_ini)))kini++});
  const kartu=(i,w,nilai,label)=>`<div class="ck-stat ${w}"><span>${ikon(i)}</span><div><b>${nilai}</b><small>${label}</small></div></div>`;
  return `<div class="ck-stats">${kartu('chart-simple','biru',wajib?Math.round(ok/wajib*100)+'%':'-','Kelengkapan sampai kemarin')}${kartu('circle-check','hijau',`${lengkap}/${daftar.length}`,'Toko selalu lengkap')}${kartu('triangle-exclamation','merah',wajib-ok,'Kiriman harian terlewat')}${kartu('clock','kuning',daftar.some(x=>hari.includes(x.hari_ini))?kini:'-','Toko belum lengkap hari ini')}</div>`;
}
function tabelMinggu(toko,w){
  const fs=cek.jns==='fs',min=fs?MIN_FS:1;
  const kotak=(x,t)=>{const k=x.toko_kode,c=selCek(k,t),n=(fs?c.f:c.v).length,libur=liburkah(t,k),nanti=t>x.hari_ini;
    const cls=nanti?'nanti':n>=min?'ok':libur?'libur':t===x.hari_ini?'proses':n?'kurang':'x0';
    const isi=nanti?'·':libur&&!n?'Libur':`${cls==='ok'?ikon('check'):''} ${n}/${min}`;
    return `<td><button type="button" class="ck-pil ${cls}" data-sel="${esc(k)}|${t}" title="${esc(x.nama_toko)}, ${tg(t)}: lihat link">${isi}</button></td>`};
  return `<div class="ck-wrap"><table class="ck-tabel"><tr><th>Toko</th>${w.map(t=>`<th class="${hariKe(t)?'':'minggu'}">${HARI[hariKe(t)]}<b>${+t.slice(8)}</b></th>`).join('')}<th>Lengkap</th></tr>
  ${toko.map(x=>{const h=w.filter(t=>lewatHari(t,x)),n=h.filter(t=>(fs?selCek(x.toko_kode,t).f:selCek(x.toko_kode,t).v).length>=min).length;
    return `<tr data-nama="${esc(x.nama_toko.toLowerCase())}"><th>${esc(x.nama_toko)}</th>${w.map(t=>kotak(x,t)).join('')}<td class="ck-skor">${h.length?`<b>${n}/${h.length}</b><i><u style="width:${n/h.length*100}%"></u></i>`:'-'}</td></tr>`}).join('')}</table></div>`;
}
function kalenderBulan(toko){
  const h=tglBulan(cek.bln),awal=(hariKe(h[0])+6)%7,pilih=cek.toko?toko.filter(x=>x.toko_kode===cek.toko):toko;
  return `<div class="ck-kal">${['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(x=>`<b>${x}</b>`).join('')}${'<i></i>'.repeat(awal)}${h.map(t=>{
    const libur=pilih.every(x=>liburkah(t,x.toko_kode)),nanti=pilih.every(x=>t>x.hari_ini),proses=pilih.some(x=>t===x.hari_ini);
    const wajib=pilih.filter(x=>!liburkah(t,x.toko_kode)),ok=wajib.filter(x=>selCek(x.toko_kode,t).s==='ok').length,kurang=wajib.length-ok;
    let isi='';
    if(libur)isi='<small>Libur</small>';
    else if(!nanti)isi=cek.toko?`<span class="ck-chip">${chip(selCek(cek.toko,t))}</span>`
      :`${kurang?`<span class="bdg ${proses?'proses':''}">${kurang}</span><small>belum lengkap</small>`:`<small class="ok">${ikon('circle-check')} Lengkap</small>`}<i class="ck-bar"><u style="width:${ok/(wajib.length||1)*100}%"></u></i>`;
    return `<button type="button" class="ck-hari ${libur?'libur':nanti?'nanti':''} ${proses?'kini':''}" data-hari="${t}" title="${tg(t)}: lihat link"><em>${+t.slice(8)}</em>${isi}</button>`}).join('')}</div>`;
}
function gambarCek(){
  const el=$('#cek');if(!el||!cek.d)return;const toko=cek.d.toko;
  if(!toko.length){el.innerHTML='<il-state nama="empty-reports"></il-state><p class="kosong">Belum ada toko.</p>';return}
  const mingguan=cek.mode==='minggu';let alat,isi,stat,ket;
  if(mingguan){
    const W=minggu();if(cek.m===null){const i=W.findIndex(w=>w.at(-1)>=toko[0].hari_ini);cek.m=i<0?W.length-1:i}
    const w=W[cek.m]||W[0];
    alat=seg('jns',cek.jns,[['fs',ikon('bolt')+' Flash sale'],['video',ikon('video')+' Video']])
      +seg('m',String(cek.m),W.map((x,i)=>[String(i),x.length>1?`${+x[0].slice(8)}–${+x.at(-1).slice(8)}`:+x[0].slice(8)]))
      +`<input type="search" id="ck-cari" placeholder="Cari toko" aria-label="Cari toko">`;
    stat=statistikCek(toko,w,cek.jns);isi=tabelMinggu(toko,w);
    ket=`<span><i class="ok"></i>Lengkap</span><span><i class="kurang"></i>Kurang</span><span><i class="x0"></i>Belum kirim</span><span><i class="proses"></i>Hari ini</span><span><i class="libur"></i>Libur</span>`;
  }else{
    alat=`<select id="ct" aria-label="Toko"><option value="">Semua toko</option>${toko.map(x=>`<option value="${esc(x.toko_kode)}" ${x.toko_kode===cek.toko?'selected':''}>${esc(x.nama_toko)}</option>`).join('')}</select>`;
    stat=statistikCek(cek.toko?toko.filter(x=>x.toko_kode===cek.toko):toko,tglBulan(cek.bln),'semua');isi=kalenderBulan(toko);
    ket=`<span>Putih = terpenuhi</span><span><i class="libur penuh"></i>Libur</span><span><span class="bdg">n</span> toko belum lengkap (1 video + ${MIN_FS} flash sale)</span>`;
  }
  el.innerHTML=`${stat}<div class="c ck-kartu"><div class="ck-alat">${seg('mode',cek.mode,[['minggu','Per minggu'],['bulan','Per bulan']])}${alat}</div>${isi}<div class="ck-ket">${ket}<span>${ikon('hand-pointer')} Klik ${mingguan?'kotak':'tanggal'} untuk melihat link</span></div></div>`;
}
/* isi dialog: link yang diunggah satu toko pada satu tanggal */
function kartuLink(k,t){
  const c=selCek(k,t),x=cek.d.toko.find(y=>y.toko_kode===k),salah=cek.d.salah.filter(y=>y.toko_kode===k&&y.tanggal===t);
  const oleh=[...new Set([...cek.d.video,...cek.d.laporan].filter(y=>y.toko_kode===k&&y.tanggal_data===t).map(y=>y.diinput_oleh))];
  const tautan=(u,i,l,ik)=>/^https?:\/\//i.test(u)?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${ikon(ik)}<span><b>${l} ${i+1}</b><small>${esc(u)}</small></span>${ikon('arrow-up-right-from-square')}</a>`:`<p class="kosong-link">${l} ${i+1}: isian bukan link (${esc(u)})</p>`;
  const belum=(l,i)=>`<p class="kosong-link">${l} ${i+1}: belum ada</p>`;
  const video=c.v.length?c.v.map((u,i)=>tautan(u,i,'Video','video')).join(''):belum('Video',0);
  const flash=Array.from({length:MIN_FS},(_,i)=>c.f[i]?tautan(c.f[i],i,'Flash sale','bolt'):belum('Flash sale',i)).join('');
  const status=liburkah(t,k)?['libur','Libur']:c.s==='ok'?['ok','Lengkap']:t>x.hari_ini?['libur','Belum waktunya']:t===x.hari_ini?['proses','Masih berjalan']:['x0','Belum lengkap'];
  return `<section class="ck-link"><header><b>${esc(x.nama_toko)}</b><span class="ck-pil ${status[0]}">${status[1]}</span></header><small>${oleh.length?'Diunggah oleh '+oleh.map(n=>esc(namaUser(n))).join(', '):'Belum ada unggahan'}</small>${video}${flash}${salah.map(y=>`<p class="ditolak">${ikon('triangle-exclamation')} ${esc(namaUser(y.oleh))}: link ${y.jenis==='VIDEO'?'video':'flash sale'} ditolak, sudah dipakai ${tg(y.tanggal_lama)}</p>`).join('')}</section>`;
}
function rinciCek(k,t){dialog(tg(t),kartuLink(k,t))}
function rinciHari(t){
  const daftar=(cek.toko?cek.d.toko.filter(x=>x.toko_kode===cek.toko):cek.d.toko).map(x=>({x,ok:selCek(x.toko_kode,t).s==='ok'})).sort((a,b)=>a.ok-b.ok);
  dialog(tg(t),daftar.map(o=>kartuLink(o.x.toko_kode,t)).join(''));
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
document.addEventListener('input',e=>{if(e.target.id!=='ck-cari')return;const q=e.target.value.toLowerCase();document.querySelectorAll('.ck-tabel tr[data-nama]').forEach(r=>r.hidden=!r.dataset.nama.includes(q))});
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
