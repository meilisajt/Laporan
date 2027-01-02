/* Presentasi, export, dan tautan lihat. Semua angka dari model() di dashboard.js */
function snapshot(){
  const M=model(),{R,w,ym,ids}=M,T=KPI.tren(D.analitik,ids,ym,w),t=(judul,kolom,tipe,baris)=>({judul,kolom,tipe,baris});
  const tabel=[
    t('Ringkasan',['Angka','Nilai'],['s','x'],[['Omzet All Brand',R.omzet,'rp'],['Omzet JETE',R.jete,'rp'],['Omzet non-JETE',R.nonJete,'rp'],['Porsi JETE',R.porsiJete,'pc'],['Total order',R.order,'n'],['Pengunjung',R.pengunjung,'n'],['Biaya iklan',R.iklan,'rp'],['ROAS',R.roas,'x1']]),
    w?t('Toko minggu '+w,['Toko','Minggu ini','Capaian bulan','Sisa target','Lebih','Target minggu depan'],['s','rp','pc','rp','rp','rp'],R.toko.map(x=>{const s=KPI.setelahMinggu(D.analitik,x,ym,w);return [toko(x.k),x.minggu[w-1].capai,s.persen,s.sisa,s.lebih,s.depan]}))
     :t('Capaian per toko',['Toko','Target','Pencapaian','Target (%)','Sisa target','Lebih','Video','Flash sale'],['s','rp','rp','pc','rp','rp','pc','pc'],R.toko.map(x=>[toko(x.k),x.target||null,x.omzet,x.persen,x.sisa,x.lebih,x.video.persen,x.flash.persen])),
    t('Tren harian (input sales)',['Tanggal','Omzet','Tanggal pembanding','Omzet pembanding'],['s','rp','s','rp'],T.a.map((x,i)=>[x.t,x.omzet,T.b[i]?.t??'',T.b[i]?.omzet??null])),
    ...(w?[]:[t('Omzet per minggu',['Minggu','Omzet bersih'],['s','rp'],R.perMinggu.map(m=>['Minggu '+m.w,m.omzet]))])];
  const grafik=[w?{judul:'Omzet bersih harian',jenis:'bar',label:R.perHari.map(h=>tgPendek(h.t)),seri:[['Omzet',R.perHari.map(h=>inputSales(ids,h.t,h.t).length?h.omzet:null)]]}
      :{judul:'Omzet bersih per minggu',jenis:'bar',label:R.perMinggu.map(m=>'Minggu '+m.w),seri:[['Omzet',R.perMinggu.map(m=>m.omzet)]]},
    {judul:'Tren input sales: periode ini dan sebelumnya',jenis:'line',label:T.a.map(x=>tgPendek(x.t)),seri:[['Periode ini',T.a.map(x=>x.ada?x.omzet:null)],['Sebelumnya',T.a.map((_,i)=>T.b[i]?.ada?T.b[i].omzet:null)]]},
    ...(w?[{judul:'Capaian target bulan sampai minggu '+w+' (%)',jenis:'bar',datar:true,label:R.toko.map(x=>toko(x.k)),seri:[['Capaian',R.toko.map(x=>{const p=KPI.setelahMinggu(D.analitik,x,ym,w).persen;return p===null?null:Math.floor(p*100+1e-6)})]]}]:[])];
  return tanpaJete({grafik,judul:M.judul,periode:M.periode,filter:(adaMono()?namaKelompok()+' | ':'')+'Toko: '+(M.ids.length===1?toko(M.ids[0]):'semua'),dibuat:new Date().toLocaleString('id-ID'),
    nama:(w?'Laporan_Mingguan_'+ym+'_M'+w:'Laporan_Bulanan_'+ym),tabel});
}
/* ekspor monobrand: tanpa baris dan kolom JETE */
function tanpaJete(S){
  if(!isMono())return S;
  S.nama+='_Monobrand'+(brandPilih?'_'+brandPilih.replace(/\W+/g,'-'):'');
  S.tabel.forEach(t=>{
    if(t.judul==='Ringkasan'){t.baris=t.baris.filter(r=>!/JETE/.test(r[0]));t.baris[0][0]='Omzet '+(brandPilih||'Monobrand')}
    const buang=t.kolom.indexOf('JETE');
    if(buang>=0){[t.kolom,t.tipe,...t.baris].forEach(a=>a.splice(buang,1));t.kolom[1]='Omzet'}
  });
  return S;
}
const tampilNilai=(v,tipe)=>v===null||v===undefined?'-':tipe==='rp'?rp(Math.round(v)):tipe==='porsi'?pc(v):tipe==='pc'?persen(v):tipe==='x1'?v.toLocaleString('id-ID',{maximumFractionDigits:1}):tipe==='n'?rb(v):/^\d{4}-\d\d-\d\d$/.test(v)?tg(v):String(v);
const sel_=(tb,r,i)=>tampilNilai(r[i],tb.tipe[i]==='x'?(r[2]==='pc'?'porsi':r[2]):tb.tipe[i]);
function unduh(blob,nama){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nama;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
const muatSkrip=src=>new Promise((ok,gagal)=>{if(document.querySelector(`script[src="${src}"]`))return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();gagal(Error('Gagal memuat library. Periksa koneksi.'))};document.head.append(s)});
const CDN='https://cdn.jsdelivr.net/npm/';
/* grafik digambar ulang di kanvas tersembunyi lalu dijadikan gambar PNG */
function gambarGrafik(g){
  const c=document.createElement('canvas');c.width=1100;c.height=420;
  const chart=new Chart(c,{type:g.jenis,data:{labels:g.label,datasets:g.seri.map(([label,data],i)=>({label,data,spanGaps:true,backgroundColor:i?'#9aa0ab':'#bf2025',borderColor:i?'#9aa0ab':'#bf2025',borderDash:i?[6,4]:[]}))},
    options:{responsive:false,animation:false,devicePixelRatio:1.5,indexAxis:g.datar?'y':'x',scales:{[g.datar?'x':'y']:{beginAtZero:true,ticks:{callback:v=>Number(v).toLocaleString('id-ID')}}}},
    plugins:[{id:'putih',beforeDraw:k=>{const x=k.ctx;x.save();x.fillStyle='#fff';x.fillRect(0,0,k.width,k.height);x.restore()}}]});
  const url=c.toDataURL('image/png');chart.destroy();return url;
}
function csv(S){
  const q=v=>{let s=String(v??'');if(typeof v==='string'&&/^[=+\-@\t\r]/.test(s))s="'"+s;if(typeof v==='number'&&!Number.isInteger(v))s=String(Math.round(v*1e4)/1e4).replace('.',',');return '"'+s.replace(/"/g,'""')+'"'};
  return [['Periode',S.periode],['Filter',S.filter],['Dibuat',S.dibuat],...S.tabel.flatMap(t=>[[],[t.judul],t.kolom,...t.baris.map(r=>t.kolom.map((_,i)=>r[i]))])].map(r=>r.map(q).join(';')).join('\r\n');
}
async function excel(S){
  await muatSkrip(CDN+'exceljs@4.4.0/dist/exceljs.min.js');
  const wb=new ExcelJS.Workbook(),fmt={rp:'"Rp" #,##0',pc:'0.0%',n:'#,##0',x1:'0.0'};
  const wg=wb.addWorksheet('Grafik');
  S.grafik.forEach((g,i)=>{wg.getCell('A'+(i*24+1)).value=g.judul;wg.getCell('A'+(i*24+1)).font={bold:true};
    wg.addImage(wb.addImage({base64:gambarGrafik(g),extension:'png'}),{tl:{col:0,row:i*24+1},ext:{width:880,height:336}})});
  S.tabel.forEach(t=>{const ws=wb.addWorksheet(t.judul.slice(0,31),{views:[{state:'frozen',ySplit:4}]});
    ws.addRow([S.periode]);ws.addRow([S.filter+' | Dibuat '+S.dibuat]);ws.addRow([]);
    const h=ws.addRow(t.kolom);h.font={bold:true,color:{argb:'FFFFFFFF'}};h.eachCell(c=>c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFBF2025'}});
    t.baris.forEach(r=>{const row=ws.addRow(t.kolom.map((_,i)=>r[i]??'-'));t.tipe.forEach((p,i)=>{const f=fmt[p==='x'?r[2]:p];if(f)row.getCell(i+1).numFmt=f});
      /* tanggal disimpan sebagai tanggal Excel, bukan teks */
      r.forEach((v,i)=>{if(i<t.kolom.length&&/^\d{4}-\d\d-\d\d$/.test(v)){const c=row.getCell(i+1);c.value=new Date(v+'T00:00:00Z');c.numFmt='dd/mm/yyyy'}})});
    ws.columns.forEach((c,i)=>c.width=i?18:42)});
  unduh(new Blob([await wb.xlsx.writeBuffer()]),S.nama+'.xlsx');
}
async function pdf(S){
  await muatSkrip(CDN+'jspdf@4.2.1/dist/jspdf.umd.min.js');await muatSkrip(CDN+'jspdf-autotable@5.0.9/dist/jspdf.plugin.autotable.min.js');
  const doc=new jspdf.jsPDF({orientation:'landscape'});
  doc.setFontSize(16);doc.text(S.judul,14,15);doc.setFontSize(10);doc.text([S.periode,S.filter+' | Dibuat: '+S.dibuat],14,22);
  let y=32;
  S.grafik.forEach(g=>{if(y+100>200){doc.addPage();y=15}doc.setFontSize(12);doc.text(g.judul,14,y);doc.addImage(gambarGrafik(g),'PNG',14,y+3,240,91.6);y+=104});
  if(S.tabel.length){doc.addPage();y=15}
  S.tabel.forEach(t=>{/* judul tabel tidak boleh tertinggal sendirian di akhir halaman */
    if(y+Math.min(t.baris.length+1,8)*8>190){doc.addPage();y=15}doc.setFontSize(12);doc.text(t.judul,14,y);
    const opsi={startY:y+3,head:[t.kolom],body:t.baris.map(r=>t.kolom.map((_,i)=>sel_(t,r,i).replace('−','-'))),headStyles:{fillColor:[191,32,37]},styles:{fontSize:8}};
    doc.autoTable?doc.autoTable(opsi):window.autoTable(doc,opsi);y=doc.lastAutoTable.finalY+10});
  const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(8);doc.text(i+' / '+n,283,204,{align:'right'})}
  unduh(doc.output('blob'),S.nama+'.pdf');
}
async function ekspor(jenis){
  try{const S=snapshot();pesan('Menyiapkan '+jenis+'…');
    if(jenis==='CSV')unduh(new Blob(['\ufeff'+csv(S)],{type:'text/csv'}),S.nama+'.csv');else await (jenis==='Excel'?excel:pdf)(S);
  }catch(e){pesan(e.message,1)}
}
/* presentasi = dashboard yang sama dalam layar penuh */
function akhiriPresentasi(){document.body.classList.remove('pres');$('#keluarPres')?.remove();if(document.fullscreenElement)document.exitFullscreen()}
function presentasi(){
  document.body.classList.add('pres');
  const b=document.createElement('button');b.id='keluarPres';b.textContent='Keluar presentasi';b.onclick=akhiriPresentasi;document.body.append(b);
  document.documentElement.requestFullscreen?.().catch(()=>{});
}
addEventListener('keydown',e=>{if(e.key==='Escape')akhiriPresentasi()});
/* Esc saat layar penuh ditangani browser, jadi mode presentasi ikut ditutup dari sini */
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('pres'))akhiriPresentasi()});
/* tautan lihat tanpa login (dikelola admin) */
async function bagikan(){
  try{const r=await call('tautan',{});
    dialog('Tautan lihat tanpa login',`<p>Isinya sama dengan dashboard. Siapa pun yang punya tautan bisa melihat omzet, target, pencapaian, dan sisa target <b>semua toko</b>, tanpa bisa mengubah. Link video/flash sale, nama sales, dan kendala tidak ikut.</p>
    <label>Keterangan<input id="tl" maxlength="60" placeholder="Untuk manajer"></label><label>Berlaku (hari, maks 90)<input id="th" type="number" value="30" min="1" max="90"></label>
    <p>${on(async()=>{try{const x=await call('tautan',{buat:{label:$('#tl').value,hari:$('#th').value}});const u=location.origin+location.pathname+'#lihat='+x.kunci;
      $('#hasil').innerHTML=`<label>Salin sekarang, hanya ditampilkan sekali<input readonly value="${esc(u)}" onfocus="this.select()"></label>`}catch(e){pesan(e.message,1)}},'Buat tautan','p')}</p><div id="hasil"></div>
    ${tbl(['Keterangan','Berlaku sampai',''],r.daftar.map(x=>[esc(x.label),tg(x.sampai),on(async()=>{if(!confirm(`Cabut tautan "${x.label}"? Yang memegang tautan itu tidak bisa membukanya lagi.`))return;try{await call('tautan',{cabut:x.id});$('#d').close();bagikan()}catch(e){pesan(e.message,1)}},'Cabut')]))}`);
  }catch(e){pesan(e.message,1)}
}
const tombolLaporan=()=>lipat('ekspor','Ekspor & bagikan',ik('download'),`${ik('filter')}${on(presentasi,'<i class="fa-solid fa-display"></i> Presentasi')}${on(()=>print(),'<i class="fa-solid fa-print"></i> Cetak')}${['PDF','Excel','CSV'].map(j=>on(()=>ekspor(j),ik('download')+' Export '+j)).join('')}${D.user&&admin()?on(bagikan,'<i class="fa-solid fa-link"></i> Bagikan'):''}`);
/* halaman publik: hanya membaca. Memakai dashboard() yang sama dengan halaman login */
function gambarPublik(){
  aksi=[];grafik.forEach(g=>g.destroy());grafik=[];
  $('#m').innerHTML=halaman.Dashboard[1]();
}
async function publik(){
  try{const r=await call('publik',{kunci:location.hash.slice(7),...rentang});D={...r,user:null};gambarPublik()}
  catch(e){$('#m').innerHTML=`<p>${esc(e.message)}</p>`}
}
if(location.hash.startsWith('#lihat=')){token=null;muat=publik;render=gambarPublik;publik()}
addEventListener('hashchange',()=>location.reload());
