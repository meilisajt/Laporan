/* Snapshot tunggal untuk presentasi, export, dan tautan lihat */
function snapshot(f){
  const R=KPI.ringkas(D.analitik,{...D.rentang,toko:f.toko,sales:f.sales}),T=R.total,m=KPI.turunan(T),ym=D.rentang.sampai.slice(0,7);
  const t=(judul,kolom,tipe,baris)=>({judul,kolom,tipe,baris});
  const harian=KPI.hari(D.rentang.dari,D.rentang.sampai).map(h=>[h,D.analitik.laporan.filter(l=>f.toko.includes(l.k)&&(!f.sales||l.oleh===f.sales)&&l.t===h).reduce((a,l)=>a+l.kotor-l.batal,0)]);
  const tabel=[
    t('Ringkasan',['KPI','Nilai'],['s','x'],[['Omzet bersih (gabungan)',T.net,'rp'],['Capaian target prorata',m.capaian,'pc'],['Pertumbuhan',m.tumbuh,'pc'],['Order (termasuk batal)',T.order,'n'],['Gross AOV',m.aov,'rp'],['Biaya iklan',T.iklan,'rp'],['Omzet kotor / iklan',m.rasioIklan,'x1'],['Konversi',m.konversi,'pc'],['Rasio batal',m.rasioBatal,'pc'],['Belum lapor',f.sales?null:T.belum.length,'n']]),
    ...(f.sales?[]:[t('Target bulan '+ym,['Toko','Target','Aktual','Capaian','Sisa','Perlu per hari','Proyeksi','Status'],['s','rp','rp','pc','rp','rp','rp','s'],f.toko.map(k=>{const b=KPI.bulan(D.analitik,k,ym);return [toko(k),b.target||null,b.aktual,b.capaian,b.sisa,b.perHari,b.proyeksi,b.status]}))]),
    t('Performa toko',['Toko','Omzet bersih','Pertumbuhan','Capaian','Order','Gross AOV'],['s','rp','pc','pc','n','rp'],[...R.toko].sort((a,b)=>b.net-a.net).map(x=>{const u=KPI.turunan(x);return [toko(x.k),x.net,u.tumbuh,u.capaian,x.order,u.aov]})),
    t('Harian (laporan sales)',['Tanggal','Omzet bersih'],['s','rp'],harian)];
  return {periode:tg(D.rentang.dari)+' sampai '+tg(D.rentang.sampai),pembanding:R.n?tg(R.pd)+' sampai '+tg(R.ps):'belum tersedia',
    filter:'Toko: '+(f.toko.length===1?toko(f.toko[0]):'semua')+(f.sales?', Sales: '+namaUser(f.sales):''),dibuat:new Date().toLocaleString('id-ID'),
    nama:'Laporan_'+D.rentang.dari+'_'+D.rentang.sampai,tabel,harian};
}
const tampilNilai=(v,tipe)=>v===null||v===undefined?'Data belum tersedia':tipe==='rp'?rp(Math.round(v)):tipe==='pc'?pc(v):tipe==='x1'?v.toFixed(1)+'x':tipe==='n'?rb(v):String(v);
const sel_=(tb,r,i)=>tampilNilai(r[i],tb.tipe[i]==='x'?r[2]:tb.tipe[i]);
const isiTabel=(tb,dari=0,n=999)=>tbl(tb.kolom,tb.baris.slice(dari,dari+n).map(r=>tb.kolom.map((_,i)=>esc(sel_(tb,r,i)))));
const filterKini=()=>({toko:D.toko.some(t=>t.toko_kode===saring.toko)?[saring.toko]:D.toko.map(t=>t.toko_kode),sales:saring.sales});
function unduh(blob,nama){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nama;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
const muatSkrip=src=>new Promise((ok,gagal)=>{if(document.querySelector(`script[src="${src}"]`))return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();gagal(Error('Gagal memuat library. Periksa koneksi.'))};document.head.append(s)});
const CDN='https://cdn.jsdelivr.net/npm/';
function csv(S){
  const q=v=>{let s=String(v??'');if(typeof v==='string'&&/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
  return [['Periode',S.periode],['Filter',S.filter],['Dibuat',S.dibuat],...S.tabel.flatMap(t=>[[],[t.judul],t.kolom,...t.baris.map(r=>t.kolom.map((_,i)=>r[i]))])].map(r=>r.map(q).join(';')).join('\r\n');
}
async function excel(S){
  await muatSkrip(CDN+'exceljs@4.4.0/dist/exceljs.min.js');
  const wb=new ExcelJS.Workbook(),fmt={rp:'"Rp" #,##0',pc:'0.0%',n:'#,##0',x1:'0.0"x"'};
  S.tabel.forEach(t=>{const ws=wb.addWorksheet(t.judul.slice(0,31),{views:[{state:'frozen',ySplit:4}]});
    ws.addRow([S.periode]);ws.addRow([S.filter+' | Dibuat '+S.dibuat]);ws.addRow([]);
    const h=ws.addRow(t.kolom);h.font={bold:true,color:{argb:'FFFFFFFF'}};h.eachCell(c=>c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFD40000'}});
    t.baris.forEach(r=>{const row=ws.addRow(t.kolom.map((_,i)=>r[i]??'Data belum tersedia'));t.tipe.forEach((p,i)=>{const f=fmt[p==='x'?r[2]:p];if(f)row.getCell(i+1).numFmt=f})});
    ws.columns.forEach((c,i)=>c.width=i?18:42)});
  unduh(new Blob([await wb.xlsx.writeBuffer()]),S.nama+'.xlsx');
}
async function pdf(S){
  await muatSkrip(CDN+'jspdf@4.2.1/dist/jspdf.umd.min.js');await muatSkrip(CDN+'jspdf-autotable@5.0.9/dist/jspdf.plugin.autotable.min.js');
  const doc=new jspdf.jsPDF({orientation:'landscape'});
  doc.setFontSize(16);doc.text('Laporan Sales Doran',14,15);doc.setFontSize(10);doc.text([S.periode+' | Pembanding: '+S.pembanding,S.filter+' | Dibuat: '+S.dibuat],14,22);
  let y=32;
  S.tabel.forEach(t=>{if(y>180){doc.addPage();y=15}doc.setFontSize(12);doc.text(t.judul,14,y);
    const opsi={startY:y+3,head:[t.kolom],body:t.baris.map(r=>t.kolom.map((_,i)=>sel_(t,r,i))),headStyles:{fillColor:[212,0,0]},styles:{fontSize:8}};
    doc.autoTable?doc.autoTable(opsi):window.autoTable(doc,opsi);y=doc.lastAutoTable.finalY+10});
  const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(8);doc.text(i+' / '+n,283,204,{align:'right'})}
  unduh(doc.output('blob'),S.nama+'.pdf');
}
async function ekspor(jenis){
  try{const S=snapshot(filterKini());pesan('Menyiapkan '+jenis+'…');
    if(jenis==='CSV')unduh(new Blob(['\ufeff'+csv(S)],{type:'text/csv'}),S.nama+'.csv');else await (jenis==='Excel'?excel:pdf)(S);
  }catch(e){pesan(e.message,1)}
}
function presentasi(){
  const S=snapshot(filterKini()),slide=[`<h1>Laporan Sales Doran</h1><p>${esc(S.periode)}</p><p>${esc(S.filter)}</p><small>Pembanding: ${esc(S.pembanding)} · Dibuat ${esc(S.dibuat)}</small>`];
  S.tabel.slice(0,-1).forEach(t=>{if(t.judul==='Ringkasan')slide.push(`<h1>Ringkasan</h1><div class="g">${t.baris.map(r=>`<div class="c"><small>${esc(r[0])}</small><h1>${esc(sel_(t,r,1))}</h1></div>`).join('')}</div>`);
    else for(let i=0;i<t.baris.length;i+=7)slide.push(`<h1>${esc(t.judul)}</h1>${isiTabel(t,i,7)}`)});
  slide.push('<h1>Tren penjualan harian</h1><div class="ch"><canvas id="pc"></canvas></div>');
  const el=document.createElement('div');el.id='pres';document.body.append(el);let k=0,g;
  const tutup=()=>{g?.destroy();el.remove();removeEventListener('keydown',tombol);if(document.fullscreenElement)document.exitFullscreen()};
  const gambar=()=>{g?.destroy();g=null;el.innerHTML=`<div class="isi">${slide[k]}</div><div class="nav"><button data-p="-1">‹ Sebelumnya</button><span>${k+1} / ${slide.length}</span><button data-p="1">Berikutnya ›</button><button data-p="0">Keluar</button></div>`;
    if($('#pc'))g=new Chart($('#pc'),{type:'line',data:{labels:S.harian.map(h=>tg(h[0])),datasets:[{data:S.harian.map(h=>h[1]),borderColor:'#d40000',backgroundColor:'#d4000022',fill:true}]},options:{maintainAspectRatio:false,plugins:{legend:{display:false}}}})};
  const geserS=n=>{k=Math.min(slide.length-1,Math.max(0,k+n));gambar()};
  const tombol=e=>{if(e.key==='Escape')tutup();else if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();geserS(1)}else if(['ArrowLeft','PageUp'].includes(e.key))geserS(-1)};
  addEventListener('keydown',tombol);el.onclick=e=>{const p=e.target.dataset.p;if(p!==undefined)p==='0'?tutup():geserS(+p)};
  gambar();el.requestFullscreen?.().catch(()=>{});
}
/* tautan lihat tanpa login (dikelola admin) */
async function bagikan(){
  try{const r=await call('tautan',{});
    dialog('Tautan lihat tanpa login',`<p>Siapa pun yang punya tautan bisa melihat omzet dan target semua toko, tanpa bisa mengubah.</p>
    <label>Keterangan<input id="tl" maxlength="60" placeholder="Untuk manajer"></label><label>Berlaku (hari, maks 90)<input id="th" type="number" value="30" min="1" max="90"></label>
    <p>${on(async()=>{try{const x=await call('tautan',{buat:{label:$('#tl').value,hari:$('#th').value}});const u=location.origin+location.pathname+'#lihat='+x.kunci;
      $('#hasil').innerHTML=`<label>Salin sekarang, hanya ditampilkan sekali<input readonly value="${esc(u)}" onfocus="this.select()"></label>`}catch(e){pesan(e.message,1)}},'Buat tautan','p')}</p><div id="hasil"></div>
    ${tbl(['Keterangan','Berlaku sampai',''],r.daftar.map(x=>[esc(x.label),tg(x.sampai),on(async()=>{await call('tautan',{cabut:x.id});$('#d').close();bagikan()},'Cabut')]))}`);
  }catch(e){pesan(e.message,1)}
}
const tombolLaporan=()=>`<div class="bar">${on(presentasi,'<i class="fa-solid fa-display"></i> Presentasi','p')}${['PDF','Excel','CSV'].map(j=>on(()=>ekspor(j),'Export '+j)).join('')}${D.user&&admin()?on(bagikan,'<i class="fa-solid fa-link"></i> Bagikan'):''}</div>`;
/* halaman publik: hanya membaca */
async function publik(){
  const kunci=location.hash.slice(7);
  try{const r=await call('publik',{kunci,...rentang});D={...r,user:null};aksi=[];saring={toko:saring.toko,sales:''};
    const S=snapshot(filterKini());
    $('#m').innerHTML=`<h1>Dashboard Sales Doran</h1><small>${esc(S.periode)} · hanya lihat</small>${filter()}<div class="bar"><select id="pt"><option value="">Semua toko</option>${D.toko.map(t=>`<option value="${t.toko_kode}" ${t.toko_kode===saring.toko?'selected':''}>${esc(t.nama_toko)}</option>`).join('')}</select></div>${tombolLaporan()}
    <div class="g">${S.tabel[0].baris.slice(0,4).map(x=>`<div class="c"><small>${esc(x[0])}</small><h1>${esc(sel_(S.tabel[0],x,1))}</h1></div>`).join('')}</div>${S.tabel.slice(0,-1).map(t=>`<h2 class="seksi">${esc(t.judul)}</h2><div class="c">${isiTabel(t)}</div>`).join('')}`;
    $('#pt').onchange=e=>{saring.toko=e.target.value;publik()};
  }catch(e){$('#m').innerHTML=`<p>${esc(e.message)}</p>`}
}
if(location.hash.startsWith('#lihat=')){token=null;muat=publik;render=publik;publik()}
addEventListener('hashchange',()=>location.reload());
