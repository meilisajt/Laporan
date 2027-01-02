/* Cek link video & flash sale per hari, dan KPI per toko. Minimal: 1 video dan 3 link flash sale berbeda per hari kerja */
const MIN_FS=3;let cek={bln:'',d:null,jns:'fs',r:null,n:0},kpiMode='toko';
const hariKe=t=>new Date(t+'T00:00:00Z').getUTCDay();
const tglBulan=b=>{const n=new Date(Date.UTC(+b.slice(0,4),+b.slice(5),0)).getUTCDate();return [...Array(n)].map((_,i)=>b+'-'+String(i+1).padStart(2,'0'))};
const liburkah=(t,k)=>cek.d.analitik.libur.some(l=>l.tanggal===t&&(l.toko_kode==='SEMUA'||l.toko_kode===k));
function selCek(k,t){
  const toko=cek.d.toko.find(x=>x.toko_kode===k),v=cek.d.video.filter(x=>x.toko_kode===k&&x.tanggal_data===t).map(x=>x.link),l=cek.d.laporan.find(x=>x.toko_kode===k&&x.tanggal_data===t)||{};
  const f=[...new Set([l.link_flash_sale,l.link_flash_sale_2,l.link_flash_sale_3].filter(Boolean))],W=cek.d.analitik.wajib||{video:true,flash:true},T=aturanDi(cek.d.analitik.link?.[k],t.slice(0,7)),ok=(!W.video||v.length>=T.video)&&(!W.flash||f.length>=T.flash);
  const s=ok?'ok':liburkah(t,k)?'libur':t>toko.hari_ini?'nanti':t===toko.hari_ini?'proses':v.length||f.length?'kurang':'kosong';
  return {v,f,s,T,wajib:!liburkah(t,k)&&t<toko.hari_ini};
}
const chip=c=>c.s==='libur'?'<small>Libur</small>':c.s==='nanti'?'':`<span class="cp ${c.v.length?'y':'n'}">Video ${c.v.length||'✗'}</span><span class="cp ${c.f.length>=c.T.flash?'y':'n'}">FS ${c.f.length}/${c.T.flash}</span>`;
function ringkasToko(t){
  const k=t.toko_kode,m=cek.d.analitik.mulai[k]||'',tgl=tglBulan(cek.bln).filter(d=>d>=m),hari=tgl.map(d=>({d,...selCek(k,d)})).filter(x=>x.wajib);
  return {k,nama:t.nama_toko,n:hari.length,total:tgl.filter(d=>!liburkah(d,k)).length,v:hari.filter(x=>x.v.length>=x.T.video).length,f:hari.filter(x=>x.f.length>=x.T.flash).length,
    kurang:hari.filter(x=>x.s!=='ok').map(x=>x.d),salah:cek.d.salah.filter(x=>x.toko_kode===k),sales:cek.d.ringkas.find(r=>r.toko_kode===k)?.sales||[]};
}
const rentangCek=()=>cek.r||{dari:D.analitik.hari.slice(0,7)+'-01',sampai:D.analitik.hari};
async function muatCek(gambar,dari,sampai){
  if(!dari){cek.bln=D.bulan;const h=tglBulan(cek.bln);dari=h[0];sampai=h.at(-1)}
  const n=++cek.n;cek.d=null;
  try{
    const bulan=[...new Set(KPI.hari(dari,sampai).map(t=>t.slice(0,7)))];
    const [d,kinerja]=await Promise.all([call('data',{bulan:sampai.slice(0,7),dari,sampai}),
      admin()?Promise.all(bulan.map(b=>call('kinerja',{bulan:b}))):[]]);
    if(n!==cek.n)return;
    // sales hanya melihat toko yang ditugaskan kepadanya
    if(!admin()){const punya=new Set(D.toko.map(t=>t.toko_kode));
      ['toko','video','laporan','capaian','ringkas'].forEach(x=>d[x]=(d[x]||[]).filter(y=>punya.has(y.toko_kode)))}
    const orang=kinerja.flat(),dalam=x=>x.tanggal>=dari&&x.tanggal<=sampai;
    d.salah=orang.flatMap(p=>p.ditolak.filter(dalam).map(x=>({...x,oleh:p.username})));
    d.ulang=orang.flatMap(p=>p.ulang.filter(dalam).map(x=>({...x,oleh:p.username})));
    Object.assign(d,{dari,sampai});cek.d=d;gambar();
  }catch(e){const x=$('#cek');if(x&&n===cek.n)x.innerHTML=`<il-state nama="error-state"></il-state><p class="kosong">${esc(e.message)}</p><button type="button" onclick="render()">Coba lagi</button>`}
}
const HARI=['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
const ikon=n=>`<i class="fa-solid fa-${n}" aria-hidden="true"></i>`;
const lewatHari=(t,x)=>t<x.hari_ini&&!liburkah(t,x.toko_kode);
const tokoCek=()=>cek.d.toko.some(x=>x.toko_kode===saring.toko)?cek.d.toko.filter(x=>x.toko_kode===saring.toko):cek.d.toko;
/* ringkasan periode: jns 'fs', 'video', atau 'semua' (keduanya) */
function statistikCek(daftar,hari,jns){
  const penuh=c=>jns==='fs'?c.f.length>=c.T.flash:jns==='video'?c.v.length>=c.T.video:c.s==='ok';
  let wajib=0,ok=0,lengkap=0,kini=0;
  daftar.forEach(x=>{const h=hari.filter(t=>lewatHari(t,x)),n=h.filter(t=>penuh(selCek(x.toko_kode,t))).length;
    wajib+=h.length;ok+=n;if(h.length&&n===h.length)lengkap++;
    if(hari.includes(x.hari_ini)&&!liburkah(x.hari_ini,x.toko_kode)&&!penuh(selCek(x.toko_kode,x.hari_ini)))kini++});
  const kartu=(i,label,nilai,ket)=>`<div class="c angka"><small>${ik(i)} ${label}</small><b>${nilai}</b><small>${ket}</small></div>`;
  return `<div class="g ck-angka">${kartu('pie-chart','Kelengkapan',wajib?Math.round(ok/wajib*100)+'%':'-','Sampai kemarin')}${kartu('check-circle','Toko selalu lengkap',`${lengkap}/${daftar.length}`,'Sampai kemarin')}${kartu('alert-circle','Terlewat',wajib-ok,'Kiriman harian per toko')}${kartu('info','Belum lengkap hari ini',daftar.some(x=>hari.includes(x.hari_ini))?kini:'-','Toko')}</div>`;
}
function tabelMinggu(toko,hari){
  const fs=cek.jns==='fs';
  const kotak=(x,t)=>{const k=x.toko_kode,c=selCek(k,t),n=(fs?c.f:c.v).length,min=fs?c.T.flash:c.T.video,libur=liburkah(t,k),nanti=t>x.hari_ini;
    const cls=nanti?'nanti':n>=min?'ok':libur?'libur':t===x.hari_ini?'proses':n?'kurang':'x0';
    const isi=nanti?'·':libur&&!n?'Libur':`${cls==='ok'?ikon('check'):''} ${n}/${min}`;
    return `<td><button type="button" class="ck-pil ${cls}" data-sel="${esc(k)}|${t}">${isi}</button></td>`};
  return `<div class="ck-wrap"><table class="ck-tabel"><tr><th>Toko</th>${hari.map(t=>`<th>${HARI[hariKe(t)]}<b>${+t.slice(8)}</b></th>`).join('')}<th>Lengkap</th></tr>
  ${toko.map(x=>{const h=hari.filter(t=>lewatHari(t,x)),n=h.filter(t=>{const c=selCek(x.toko_kode,t);return (fs?c.f:c.v).length>=(fs?c.T.flash:c.T.video)}).length;
    return `<tr><th>${esc(x.nama_toko)}</th>${hari.map(t=>kotak(x,t)).join('')}<td class="ck-skor">${h.length?`<b>${n}/${h.length}</b><i><u style="width:${n/h.length*100}%"></u></i>`:'-'}</td></tr>`}).join('')}</table></div>`;
}
function kalenderBulan(toko,b){
  const h=tglBulan(b),awal=(hariKe(h[0])+6)%7,satu=toko.length===1?toko[0].toko_kode:'';
  return `<div class="ck-kal">${['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(x=>`<b>${x}</b>`).join('')}${'<i></i>'.repeat(awal)}${h.map(t=>{
    if(t<cek.d.dari||t>cek.d.sampai)return `<span class="ck-hari nanti"><em>${+t.slice(8)}</em></span>`;
    const libur=toko.every(x=>liburkah(t,x.toko_kode)),proses=toko.some(x=>t===x.hari_ini),nanti=toko.every(x=>t>x.hari_ini);
    const wajib=toko.filter(x=>!liburkah(t,x.toko_kode)),ok=wajib.filter(x=>selCek(x.toko_kode,t).s==='ok').length,kurang=wajib.length-ok;
    let isi='';
    if(libur)isi='<small>Libur</small>';
    else if(!nanti)isi=satu?`<span class="ck-chip">${chip(selCek(satu,t))}</span>`
      :`${kurang?`<span class="bdg ${proses?'proses':''}">${kurang}</span><small>belum lengkap</small>`:`<small class="ok">${ikon('circle-check')} Lengkap</small>`}<i class="ck-bar"><u style="width:${ok/(wajib.length||1)*100}%"></u></i>`;
    return `<button type="button" class="ck-hari ${libur?'libur':nanti?'nanti':''} ${proses?'kini':''}" data-hari="${t}"><em>${+t.slice(8)}</em>${isi}</button>`}).join('')}</div>`;
}
function peringatan(){
  if(!admin())return '';
  const toko1=k=>tokoCek().some(x=>x.toko_kode===k),salah=cek.d.salah.filter(x=>toko1(x.toko_kode)),ulang=cek.d.ulang.filter(x=>toko1(x.toko_kode));
  return panel('Link dipakai ulang',salah.length?tbl(['Sales','Dicoba untuk','Sudah dipakai di','Link'],salah.map(x=>[esc(namaUser(x.oleh)),esc(toko(x.toko_kode))+'<br>'+tg(x.tanggal),esc(toko(x.toko_lama))+'<br>'+tg(x.tanggal_lama),link(x.link,x.jenis==='VIDEO'?'Video':'Flash sale')])):'<p><small>Tidak ada percobaan memakai link lama pada periode ini.</small></p>')
    +panel('Unggah ulang',ulang.length?tbl(['Sales','Toko','Tanggal data','Waktu unggah'],ulang.map(x=>[esc(namaUser(x.oleh)),esc(toko(x.toko_kode)),tg(x.tanggal),esc(x.waktu)])):'<p><small>Tidak ada unggah ulang pada periode ini.</small></p>');
}
/* rentang sampai 14 hari = tabel memanjang, lebih panjang = kalender per bulan */
function gambarCek(){
  const el=$('#cek');if(!el||!cek.d)return;
  if(!cek.d.toko.length){el.innerHTML='<il-state nama="empty-reports"></il-state><p class="kosong">Belum ada toko.</p>';return}
  const toko=tokoCek(),hari=KPI.hari(cek.d.dari,cek.d.sampai),tabel=hari.length<=14;
  const ket=tabel?`<span><i class="ok"></i>Lengkap</span><span><i class="kurang"></i>Kurang</span><span><i class="x0"></i>Belum kirim</span><span><i class="proses"></i>Hari ini</span><span><i class="libur"></i>Libur</span>`
    :`<span>Putih = terpenuhi</span><span><i class="libur penuh"></i>Libur</span><span><span class="bdg">n</span> toko belum lengkap (sesuai target toko)</span>`;
  const bawah=`<div class="ck-ket">${ket}<span>Klik ${tabel?'kotak':'tanggal'} untuk melihat link</span></div>`;
  const isi=tabel?panel(cek.jns==='fs'?'Flash sale harian':'Video harian',tabelMinggu(toko,hari)+bawah)
    :[...new Set(hari.map(t=>t.slice(0,7)))].map(b=>panel(namaBulan(b),kalenderBulan(toko,b)+bawah)).join('');
  el.innerHTML=statistikCek(toko,hari,tabel?cek.jns:'semua')+isi+peringatan();
}
/* isi dialog: link yang diunggah satu toko pada satu tanggal */
function kartuLink(k,t){
  const c=selCek(k,t),x=cek.d.toko.find(y=>y.toko_kode===k),salah=cek.d.salah.filter(y=>y.toko_kode===k&&y.tanggal===t);
  const oleh=[...new Set([...cek.d.video,...cek.d.laporan].filter(y=>y.toko_kode===k&&y.tanggal_data===t).map(y=>y.diinput_oleh))];
  const tautan=(u,i,l,ik)=>/^https?:\/\//i.test(u)?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${ikon(ik)}<span><b>${l} ${i+1}</b><small>${esc(u)}</small></span>${ikon('arrow-up-right-from-square')}</a>`:`<p class="kosong-link">${l} ${i+1}: isian bukan link (${esc(u)})</p>`;
  const belum=(l,i)=>`<p class="kosong-link">${l} ${i+1}: belum ada</p>`;
  const video=c.v.length?c.v.map((u,i)=>tautan(u,i,'Video','video')).join(''):belum('Video',0);
  const flash=Array.from({length:Math.max(c.T.flash,c.f.length)},(_,i)=>c.f[i]?tautan(c.f[i],i,'Flash sale','bolt'):belum('Flash sale',i)).join('');
  const status=liburkah(t,k)?['libur','Libur']:c.s==='ok'?['ok','Lengkap']:t>x.hari_ini?['libur','Belum waktunya']:t===x.hari_ini?['proses','Masih berjalan']:['x0','Belum lengkap'];
  return `<section class="ck-link"><header><b>${esc(x.nama_toko)}</b><span class="ck-pil ${status[0]}">${status[1]}</span></header><small>${oleh.length?'Diunggah oleh '+oleh.map(n=>esc(namaUser(n))).join(', '):'Belum ada unggahan'}</small>${video}${flash}${salah.map(y=>`<p class="ditolak">${ikon('triangle-exclamation')} ${esc(namaUser(y.oleh))}: link ${y.jenis==='VIDEO'?'video':'flash sale'} ditolak, sudah dipakai ${tg(y.tanggal_lama)}</p>`).join('')}</section>`;
}
function rinciCek(k,t){dialog(tg(t),kartuLink(k,t))}
function rinciHari(t){
  const daftar=tokoCek().map(x=>({x,ok:selCek(x.toko_kode,t).s==='ok'})).sort((a,b)=>a.ok-b.ok);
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
    const lulus=r.n&&(cek.d.analitik.wajib?.video===false||r.v>=r.total)&&(cek.d.analitik.wajib?.flash===false||r.f>=r.total)&&r.n&&r.prorata&&r.omzet>=r.prorata;
    return [`${esc(r.nama)}<br><small>${r.sales.map(n=>esc(namaUser(n))).join(', ')||'Belum ada sales'}</small>`,cek.d.analitik.wajib?.video!==false?skor(r.v*aturanDi(cek.d.analitik.link?.[r.k],cek.bln).video,r.total*aturanDi(cek.d.analitik.link?.[r.k],cek.bln).video):'-',cek.d.analitik.wajib?.flash!==false?skor(r.f*aturanDi(cek.d.analitik.link?.[r.k],cek.bln).flash,r.total*aturanDi(cek.d.analitik.link?.[r.k],cek.bln).flash):'-',r.salah.length||'-',r.prorata?pc(r.omzet/r.prorata):'-',
      `<span class="cp ${lulus?'y':'n'}">${lulus?'Tercapai':'Belum'}</span>`,r.kurang.length?r.kurang.map(d=>`<button type="button" class="tglk" data-sel="${esc(r.k)}|${d}">${+d.slice(8)}</button>`).join(''):'-']}))
    +'<p><small>Dihitung sampai kemarin, tanpa hari libur dari admin. Omzet = laporan sales (kotor dikurangi batal), dibanding target prorata sampai kemarin.</small></p>';
}
const kepalaBulan=()=>`<div class="bar">${window.pemilihBulan?pemilihBulan():''}</div>`;
function halamanCek(){
  const r=rentangCek();setTimeout(()=>muatCek(gambarCek,r.dari,r.sampai));
  const nama=D.toko.find(t=>t.toko_kode===saring.toko)?.nama_toko||'Semua toko';
  const jenis=(new Date(r.sampai)-new Date(r.dari))/864e5<14?`<select id="ck-jns" aria-label="Jenis link"><option value="fs" ${cek.jns==='fs'?'selected':''}>Flash sale</option><option value="video" ${cek.jns==='video'?'selected':''}>Video</option></select>`:'';
  return `<h1>Video dan Flash Sale</h1><small>${esc(nama)} · ${tg(r.dari)} sampai ${tg(r.sampai)}</small>${window.barisFilterCek?barisFilterCek(jenis):''}<div id="cek">${rangka()}</div>`}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-sel],[data-hari],[data-km]');if(!b)return;const s=b.dataset;
  if(s.km){kpiMode=s.km;render()}else if(!cek.d)return;
  else if(s.sel)rinciCek(...s.sel.split('|'));else if(s.hari)rinciHari(s.hari);
  });
document.addEventListener('change',e=>{
  if(e.target.id==='ck-jns'){cek.jns=e.target.value;gambarCek()}
  if(e.target.id==='cb'&&e.target.value)gantiBulan(e.target.value);
});
halaman['Cek Link']=['list-check',halamanCek];
halaman.Link[1]=halamanCek;
if(halaman.KPI){const perSales=halaman.KPI[1];halaman.KPI[1]=()=>{
  const pilih=`<div class="bar"><button type="button" data-km="toko" class="${kpiMode==='toko'?'p':''}">Per toko</button><button type="button" data-km="sales" class="${kpiMode==='sales'?'p':''}">Per sales</button></div>`;
  if(kpiMode==='sales')return pilih+perSales();
  setTimeout(()=>muatCek(kpiToko));return `<h1>KPI toko</h1>${pilih}${kepalaBulan()}<div id="cek">${rangka()}</div>${selisihKpi()}`}}
