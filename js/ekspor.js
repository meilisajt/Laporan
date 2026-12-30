/* Presentasi dan export. Semua membaca satu snapshot; rumus hanya dari js/kpi.js */
function seriTren(A,pilih,sales,dari,sampai,R){
  const semua=KPI.hari(dari,sampai),bulanan=semua.length>62,kunci=bulanan?[...new Set(semua.map(x=>x.slice(0,7)))]:semua;
  const jumlah=(a,b)=>A.laporan.filter(l=>pilih.includes(l.k)&&(!sales||l.oleh===sales)&&l.t>=a&&l.t<=b).reduce((s,l)=>s+l.kotor-l.batal,0);
  return {kunci,label:kunci.map(k=>bulanan?BL[k.slice(5)-1]+' '+k.slice(0,4):tg(k)),
    kini:kunci.map(k=>bulanan?jumlah(k+'-01'<dari?dari:k+'-01',k+'-31'>sampai?sampai:k+'-31'):jumlah(k,k)),
    lalu:bulanan?null:kunci.map((k,i)=>i<R.n?jumlah(KPI.geser(R.pd,i),KPI.geser(R.pd,i)):null)};
}
function snapshot(){
  const A=D.analitik,{dari,sampai}=D.rentang,semua=D.toko.map(t=>t.toko_kode);
  const pilih=semua.includes(saring.toko)?[saring.toko]:semua,sales=saring.sales;
  const R=KPI.ringkas(A,{dari,sampai,toko:pilih,sales}),T=R.total,m=KPI.turunan(T),ym=sampai.slice(0,7);
  const filter=`Toko: ${saring.toko?toko(saring.toko):'semua'}. Sales: ${sales?namaUser(sales):'semua'}.`;
  const kpi=[['Omzet bersih',T.net,'rp'],['Pertumbuhan',m.tumbuh,'%'],['Capaian target prorata',m.capaian,'%'],['Order',T.order,'n'],
    ['Belum lapor',sales?null:T.belum.length,'n'],['Kepatuhan lapor',sales?null:m.patuh,'%'],['Gross AOV',m.aov,'rp'],['Biaya iklan',T.iklan,'rp'],
    ['Omzet kotor / iklan',m.rasioIklan,'x'],['Iklan per order',m.biayaOrder,'rp'],['Konversi',m.konversi,'%'],['Rasio batal',m.rasioBatal,'%']];
  const perToko=R.toko.map(x=>{const t=KPI.turunan(x);return [toko(x.k),x.net,t.tumbuh,t.capaian,x.order,t.aov,x.iklan]}).sort((a,b)=>b[1]-a[1]);
  const target=sales?[]:pilih.map(k=>{const b=KPI.bulan(A,k,ym);return [toko(k),b.target||null,b.aktual,b.capaian,b.sisa,b.perHari,b.proyeksi,b.status]});
  const mentah=D.laporan.filter(l=>pilih.includes(l.toko_kode)&&(!sales||l.diinput_oleh===sales))
    .sort((a,b)=>a.tanggal_data.localeCompare(b.tanggal_data))
    .map(l=>[l.tanggal_data,toko(l.toko_kode),namaUser(l.diinput_oleh),...['omset_kotor','pesanan_batal'].map(f=>Number(l[f])),Number(l.omset_kotor)-Number(l.pesanan_batal),
      ...['jumlah_order','pengunjung','biaya_iklan'].map(f=>Number(l[f])),l.kendala||'',l.butuh_bantuan||'',l.produk_habis||'']);
  const catatan=[];
  if(!sales&&T.belum.length)catatan.push(`${T.belum.length} laporan belum masuk.`);
  const tunggu=D.pengajuan.filter(p=>p.status==='MENUNGGU'&&pilih.includes(p.toko_kode)).length;
  if(tunggu)catatan.push(`${tunggu} pengajuan menunggu keputusan.`);
  target.filter(t=>t[7]==='Berisiko'||t[7]==='Waspada').forEach(t=>catatan.push(`${t[0]}: status target ${t[7]}.`));
  return {dari,sampai,ym,filter,R,kpi,perToko,target,mentah,catatan,tren:seriTren(A,pilih,sales,dari,sampai,R),
    dibuat:new Date().toLocaleString('id-ID'),diambil:new Date(D.diambil).toLocaleString('id-ID'),
    basis:`Pembanding: ${R.n?tg(R.pd)+' sampai '+tg(R.ps):'belum tersedia'}. Omzet bersih memakai angka admin untuk minggu yang sudah direkonsiliasi, sehingga bisa berbeda dari jumlah baris laporan. Rasio iklan bersifat gabungan, bukan ROAS kampanye.`};
}
const HK=['Toko','Omzet bersih','Pertumbuhan','Capaian','Order','Gross AOV','Biaya iklan'],FK=['','rp','%','%','n','rp','rp'];
const HT=['Toko','Target','Aktual s.d. kemarin','Capaian','Sisa','Perlu per hari','Proyeksi (estimasi)','Status'],FT=['','rp','rp','%','rp','rp','rp',''];
const HM=['Tanggal','Toko','Sales','Omzet kotor','Pesanan batal (Rp)','Omzet bersih','Order','Pengunjung','Biaya iklan','Kendala','Butuh bantuan','Produk habis'],FM=['','','','rp','rp','rp','n','n','rp','','',''];
const tulisF=(v,f)=>v===null?'Belum tersedia':f==='rp'?rp(Math.round(v)):f==='%'?pc(v):f==='x'?v.toFixed(1)+'x':f==='n'?rb(v):esc(v);
const tabelF=(h,f,r)=>tbl(h,r.map(x=>x.map((v,i)=>tulisF(v,f[i]))));
const namaFile=(S,x)=>`doran-sales_${S.dari}_to_${S.sampai}.${x}`;
function unduh(blob,nama){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nama;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);pesan('Diunduh: '+nama)}
function eksporCSV(){
  const S=snapshot();if(!S.mentah.length)return pesan('Tidak ada laporan untuk filter ini',1);
  const sel=v=>{let s=String(v);if(typeof v==='string'&&/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
  unduh(new Blob(['\ufeff'+[HM,...S.mentah].map(r=>r.map(sel).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),namaFile(S,'csv'));
}
const muatSkrip=src=>new Promise((ok,gagal)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();gagal(Error('Gagal memuat pustaka Excel. Periksa koneksi.'))};document.head.append(s)});
let sibukXlsx=false;
async function eksporExcel(){
  if(sibukXlsx)return;sibukXlsx=true;const S=snapshot();$('#load').hidden=false;
  try{
    if(!window.ExcelJS)await muatSkrip('https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js');
    const wb=new ExcelJS.Workbook(),fmt={rp:'"Rp" #,##0',n:'#,##0','%':'0.0%',x:'0.0"x"'};
    const isi=(ws,h,f,rows)=>{
      const awal=ws.addRow(h);awal.font={bold:true,color:{argb:'FFFFFFFF'}};awal.eachCell(c=>c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFD40000'}});
      rows.forEach(r=>{const b=ws.addRow(r.map(v=>v===null?'Belum tersedia':v));r.forEach((v,i)=>{const x=Array.isArray(f)?f[i]:f;if(fmt[x])b.getCell(i+1).numFmt=fmt[x]})});
      h.forEach((_,i)=>ws.getColumn(i+1).width=i?20:28);
    };
    const tabel=(nama,h,f,rows)=>{if(!rows.length)return;const ws=wb.addWorksheet(nama,{views:[{state:'frozen',ySplit:1}]});isi(ws,h,f,rows);ws.autoFilter={from:{row:1,column:1},to:{row:1,column:h.length}}};
    const r=wb.addWorksheet('Ringkasan');
    [['Laporan Sales Doran'],[`Periode: ${tg(S.dari)} sampai ${tg(S.sampai)}`],[S.filter],[`Data diambil: ${S.diambil}`],[S.basis],[]].forEach(x=>r.addRow(x));
    isi(r,['KPI','Nilai'],[],[]);
    S.kpi.forEach(([l,v,f])=>{const b=r.addRow([l,v===null?'Belum tersedia':v]);b.getCell(2).numFmt=fmt[f]});
    tabel('Tren',['Periode','Omzet bersih (laporan sales)','Periode sebelumnya'],['','rp','rp'],S.tren.label.map((l,i)=>[l,S.tren.kini[i],S.tren.lalu?S.tren.lalu[i]:null]));
    tabel('Performa Toko',HK,FK,S.perToko);
    tabel('Target '+S.ym,HT,FT,S.target);
    tabel('Data Laporan',HM,FM,S.mentah.map(x=>[new Date(x[0]+'T00:00:00Z'),...x.slice(1)]));
    const d=wb.getWorksheet('Data Laporan');if(d)d.getColumn(1).numFmt='d mmm yyyy';
    unduh(new Blob([await wb.xlsx.writeBuffer()]),namaFile(S,'xlsx'));
  }catch(e){pesan(e.message,1)}finally{sibukXlsx=false;$('#load').hidden=true}
}
/* Presentasi. PDF = cetak slide yang sama, jadi isinya tidak bisa berbeda */
let tutupPres=null;
async function presentasi(cetak){
  if(tutupPres)return;
  const S=snapshot(),kartuP=a=>`<div class="pk">${a.map(([l,v,f])=>`<div><small>${l}</small><b>${tulisF(v,f)}</b></div>`).join('')}</div>`;
  const ambil=n=>n.map(x=>S.kpi.find(k=>k[0]===x));
  const slide=[['Ringkasan',kartuP(ambil(['Omzet bersih','Capaian target prorata','Order','Pertumbuhan']))+`<p>${esc(S.basis)}</p>`]];
  if(S.tren.kini.some(v=>v))slide.push(['Tren omzet bersih','<div class="pch"><canvas id="ptren"></canvas></div><p>Dari laporan sales. Merah: periode ini. Abu-abu: sebelumnya.</p>']);
  if(S.target.length)slide.push(['Target '+BL[S.ym.slice(5)-1]+' '+S.ym.slice(0,4),tabelF(HT,FT,S.target)+'<p>Proyeksi adalah estimasi berdasarkan hari tidak libur.</p>']);
  if(S.perToko.length)slide.push(['Performa toko',tabelF(HK,FK,S.perToko)]);
  slide.push(['Iklan',kartuP(ambil(['Biaya iklan','Omzet kotor / iklan','Iklan per order','Konversi']))+'<p>Gabungan seluruh order, bukan ROAS kampanye.</p>']);
  if(admin())try{
    const k=await call('kinerja',{bulan:S.ym});
    const baris=k.filter(p=>!saring.sales||p.username===saring.sales).map(p=>[namaUser(p.username),p.target,p.realisasi,p.telat.length,p.pengajuan.length,p.ulang.length]);
    if(baris.length)slide.push(['Produktivitas sales',tabelF(['Sales','Target','Realisasi','Hari telat','Pengajuan','Unggah ulang'],['','rp','rp','n','n','n'],baris)+`<p>Bulan ${S.ym}, semua toko (tidak mengikuti filter toko dan rentang tanggal).</p>`]);
  }catch(e){pesan('Data sales tidak dimuat: '+e.message,1)}
  slide.push(['Perlu ditindaklanjuti',S.catatan.length?`<ul>${S.catatan.map(c=>`<li>${esc(c)}</li>`).join('')}</ul>`:'<p>Tidak ada temuan dari aturan yang diperiksa.</p>']);
  const el=document.createElement('div');el.id='pres';el.setAttribute('role','dialog');el.setAttribute('aria-label','Presentasi');
  el.innerHTML=slide.map(([j,isi],i)=>`<section><header><h2>${j}</h2><small>${tg(S.dari)} sampai ${tg(S.sampai)}. ${esc(S.filter)} Data diambil ${S.diambil}.</small></header>${isi}<footer>Laporan Sales Doran, halaman ${i+1} dari ${slide.length}</footer></section>`).join('')
    +'<nav><button data-p="-1">Sebelumnya</button><span></span><button data-p="1">Berikutnya</button><button data-p="f">Layar penuh</button><button data-p="c">Cetak / PDF</button><button data-p="x">Keluar</button></nav>';
  document.body.append(el);document.body.classList.add('presentasi');
  const hal=[...el.querySelectorAll('section')];let n=0,g;
  const buka=i=>{n=Math.max(0,Math.min(hal.length-1,i));hal.forEach((s,k)=>s.classList.toggle('aktif',k===n));el.querySelector('nav span').textContent=`${n+1} / ${hal.length}`};
  if(el.querySelector('#ptren'))g=new Chart(el.querySelector('#ptren'),{type:'line',data:{labels:S.tren.label,datasets:[{label:'Periode ini',data:S.tren.kini,borderColor:'#bf2025',tension:.3},...(S.tren.lalu?[{label:'Sebelumnya',data:S.tren.lalu,borderColor:'#9aa0ab',borderDash:[5,4],tension:.3}]:[])]},
    options:{animation:false,responsive:false,devicePixelRatio:2,scales:{y:{title:{display:true,text:'Rupiah'},ticks:{callback:v=>rb(v)}}}}});
  if(g)g.resize(960,400);
  const tombol=e=>{if(e.key==='Escape')tutupPres();if(e.key==='ArrowRight')buka(n+1);if(e.key==='ArrowLeft')buka(n-1)};
  const cetakKini=()=>{const judul=document.title;document.title=namaFile(S,'pdf').slice(0,-4);print();document.title=judul};
  tutupPres=()=>{g?.destroy();el.remove();document.body.classList.remove('presentasi');removeEventListener('keydown',tombol);if(document.fullscreenElement)document.exitFullscreen();tutupPres=null};
  el.querySelector('nav').onclick=e=>{const p=e.target.dataset.p;if(p==='x')tutupPres();else if(p==='c')cetakKini();else if(p==='f')el.requestFullscreen?.();else if(p)buka(n+Number(p))};
  addEventListener('keydown',tombol);buka(0);
  if(cetak)setTimeout(cetakKini,300);
}
function menuEkspor(){
  const S=snapshot(),jalan=f=>()=>{$('#d').close();f()};
  dialog('Ekspor',`<p>${tg(S.dari)} sampai ${tg(S.sampai)}.<br>${esc(S.filter)}</p><p>${on(jalan(()=>presentasi(true)),'PDF (laporan visual)','p')} ${on(jalan(eksporExcel),ik('download')+' Excel')} ${on(jalan(eksporCSV),'CSV (data saja)')}</p>`);
}
