/* Dashboard (dipakai juga oleh tautan tanpa login) dan Briefing Pagi */
let mode='bulan', mingguKe=0;
const BLP='Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'.split(' ');
const namaBulan=ym=>BLP[ym.slice(5)-1]+' '+ym.slice(0,4);
const jt=n=>Math.abs(n)>=1e6?'Rp '+(n/1e6).toLocaleString('id-ID',{maximumFractionDigits:1})+' jt':rp(Math.round(n));
const tunggu='<span class="tag abu">Menunggu rekonsiliasi</span>';
const uang=v=>v===null?'-':rp(Math.round(v));
const persen=v=>v===null?'-':Math.round(v*100)+'%';
const ymAktif=()=>bulan||D.analitik.hari.slice(0,7);
const tokoPilih=()=>D.toko.some(t=>t.toko_kode===saring.toko)?[saring.toko]:D.toko.map(t=>t.toko_kode);
function gantiBulan(v){if(!v)return;bulan=v;rentang={dari:v+'-01',sampai:KPI.akhirBulan(v)};mingguKe=0;muat()}
const mingguAwal=(ids,ym)=>{
  const ada=D.analitik.admin.filter(a=>a.bulan===ym&&ids.includes(a.k)).map(a=>+a.periode[1]);
  if(ada.length)return Math.max(...ada);
  return D.analitik.hari.startsWith(ym)?Math.min(4,Math.ceil(+D.analitik.hari.slice(8)/7)):1;
};
/* satu sumber untuk layar, presentasi, PDF, Excel, dan CSV */
function model(){
  const ym=ymAktif(),ids=tokoPilih(),w=mode==='minggu'?(mingguKe||mingguAwal(ids,ym)):0;
  const R=KPI.ringkas(D.analitik,ids,ym,w);
  const nilai=t=>w?t.minggu[w-1].admin:t.omzet;
  R.toko.sort((a,b)=>(nilai(b)??-1)-(nilai(a)??-1));
  return {ym,ids,w,R,nilai,judul:w?'Laporan Mingguan Toko Online':'Laporan Bulanan Toko Online',
    periode:w?tg(R.dari)+' sampai '+tg(R.sampai):namaBulan(ym),
    tertutup:R.toko.filter(t=>nilai(t)!==null).length};
}
/* angka di atas batang, seperti contoh */
const labelBatang={id:'label',afterDatasetsDraw(c){
  if(!c.$format)return;
  const x=c.ctx,datar=c.options.indexAxis==='y';x.save();x.font='12px Inter,sans-serif';x.fillStyle=warnaTema('--ink');
  c.getDatasetMeta(0).data.forEach((b,i)=>{const v=c.data.datasets[0].data[i];if(v===null||(c.width<520&&c.data.labels.length>5&&!datar))return;
    x.textAlign=datar?'left':'center';x.textBaseline=datar?'middle':'bottom';
    x.fillText(c.$format(v),datar?b.x+6:b.x,datar?b.y:b.y-4)});x.restore();
}};
/* status kosong/gagal: true bila grafik tidak bisa digambar */
function tanpaGrafik(id,ada){
  const c=$('#'+id);if(!c)return true;
  const p=typeof Chart==='undefined'?'Grafik tidak bisa dimuat. Periksa koneksi lalu muat ulang halaman.':ada?'':'Belum ada data untuk periode ini.';
  if(p)c.outerHTML=`<div class="kosong"><il-state nama="${typeof Chart==='undefined'?'error-state':'no-data'}"></il-state><p>${p}</p></div>`;else Chart.defaults.font.family='Inter,system-ui,sans-serif';
  return !!p;
}
const warnaTema=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function batang(id,labels,data,format,datar,klik){
  if(tanpaGrafik(id,data.length))return;
  const g=new Chart($('#'+id),{type:'bar',plugins:[labelBatang],data:{labels,datasets:[{data,backgroundColor:'#bf2025',borderRadius:4,maxBarThickness:datar?22:140}]},
    options:{indexAxis:datar?'y':'x',animation:false,maintainAspectRatio:false,layout:{padding:datar?{right:60}:{top:22}},
      ...klikGrafik(klik,datar),
      color:warnaTema('--mut'),plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>format(c.raw)}}},
      scales:{[datar?'x':'y']:{beginAtZero:true,display:false},[datar?'y':'x']:{grid:{display:false},ticks:{color:warnaTema('--mut')}}}}});
  g.$format=format;g.draw();grafik.push(g);
}
/* klik di mana saja pada kolom/baris grafik */
const klikGrafik=(klik,datar)=>({interaction:{mode:'index',intersect:false,axis:datar?'y':'x'},
  onHover:(e,x)=>e.native.target.style.cursor=x.length?'pointer':'default',onClick:(e,x)=>{if(x.length&&klik)klik(x[0].index)}});
function garis(T,klik){
  if(tanpaGrafik('g2',[...T.a,...T.b].some(x=>x.ada)))return;
  const n=Math.max(T.a.length,T.b.length),i=Array.from({length:n},(_,k)=>k);
  grafik.push(new Chart($('#g2'),{type:'line',data:{labels:i.map(k=>T.a[k]?tgPendek(T.a[k].t):'+'+(k+1-T.a.length)),datasets:[
      {label:'Periode ini',data:i.map(k=>T.a[k]?.ada?T.a[k].omzet:null),borderColor:'#bf2025',backgroundColor:'#bf202522',fill:true,spanGaps:true},
      {label:'Periode sebelumnya',data:i.map(k=>T.b[k]?.ada?T.b[k].omzet:null),borderColor:'#9aa0ab',borderDash:[5,4],spanGaps:true}]},
    options:{animation:false,maintainAspectRatio:false,...klikGrafik(klik),
      plugins:{legend:{labels:{color:warnaTema('--mut')}},tooltip:{callbacks:{label:c=>(c.datasetIndex?T.b:T.a)[c.dataIndex]?`${tg((c.datasetIndex?T.b:T.a)[c.dataIndex].t)}: ${rp(c.raw)}`:''}}},
      scales:{y:{beginAtZero:true,grid:{color:warnaTema('--line')},ticks:{color:warnaTema('--mut'),callback:v=>jt(v)}},x:{grid:{display:false},ticks:{color:warnaTema('--mut')}}}}}));
}
const tgPendek=t=>+t.slice(8)+' '+BL[t.slice(5,7)-1];
/* ---------- rincian yang muncul saat data diklik ---------- */
const sel=(f,isi,cls='')=>`<td class="bisa ${cls}" tabindex="0" data-a="${aksi.push(f)-1}">${isi}</td>`;
const inputSales=(ids,dari,sampai)=>D.analitik.laporan.filter(l=>ids.includes(l.k)&&l.t>=dari&&l.t<=sampai);
const total=(r,f)=>r.reduce((a,l)=>a+f(l),0), omzetNet=l=>l.kotor-l.batal;
const statistik=(l,v)=>`<div class="rinci">${l.map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>${v||''}`;
function tabelHarian(ids,dari,sampai){
  const r=inputSales(ids,dari,sampai).sort((a,b)=>a.t.localeCompare(b.t)||toko(a.k).localeCompare(toko(b.k)));
  return tbl(['Tanggal','Toko','Omzet bersih','Batal','Order','Pengunjung','Iklan',...(D.user?['Penginput']:[])],
    r.map(l=>[tg(l.t),esc(toko(l.k)),rp(omzetNet(l)),rp(l.batal),rb(l.order),rb(l.pengunjung),rp(l.iklan),...(D.user?[esc(namaUser(l.oleh))]:[])]));
}
/* rincian satu toko: angka bulan, per minggu, lalu input per hari */
function detailToko(k){
  const ym=ymAktif(),t=KPI.toko(D.analitik,k,ym);
  dialog(`${esc(toko(k))} · ${namaBulan(ym)}`,statistik([['Target',t.target?rp(t.target):'Belum diisi'],['Omzet (admin)',t.omzet===null?'Menunggu':rp(t.omzet)],['Target (%)',persen(t.persen)],['Sisa',uang(t.sisa)],['Kebutuhan per hari',uang(t.perHari)],['PR kekurangan',uang(t.kurang)]])
    +'<h3>Per minggu</h3>'+tbl(['Minggu','All Brand','JETE','Non-JETE','Input sales','Selisih','Status'],t.minggu.map(m=>[`${m.w} (${+m.dari.slice(8)}-${+m.sampai.slice(8)})`,uang(m.admin),uang(m.jete),uang(m.admin===null||m.jete===null?null:m.admin-m.jete),rp(m.sales),uang(m.selisih),m.admin===null?tunggu:'Sudah direkonsiliasi']))
    +'<h3>Input sales per hari</h3>'+tabelHarian([k],ym+'-01',KPI.akhirBulan(ym)));
}
function detailPR(k){
  const ym=ymAktif(),t=KPI.toko(D.analitik,k,ym),hb=KPI.kerja(D.analitik,k,ym+'-01',KPI.akhirBulan(ym)).length;
  const tutup=t.minggu.filter(m=>m.admin!==null),h=total(tutup,m=>m.hariKerja);
  dialog('Hitungan PR · '+esc(toko(k)),!t.target||!tutup.length?'<p>Belum bisa dihitung: target belum diisi atau belum ada minggu yang direkonsiliasi.</p>'
    :statistik([['Target bulan',rp(t.target)],['Hari kerja sebulan',hb],['Target harian rata',rp(Math.round(t.target/hb))],['Hari kerja direkonsiliasi',h],['Seharusnya tercapai',rp(Math.round(t.target/hb*h))],['Angka admin',rp(t.omzet)],['PR kekurangan',rp(t.kurang)]])
    +'<p><small>PR = seharusnya tercapai − angka admin, paling kecil 0.</small></p>');
}
function detailKpi(k,jenis){
  const ym=ymAktif(),A=D.analitik,kemarin=KPI.geser(A.hari,-1),akhir=KPI.akhirBulan(ym)<kemarin?KPI.akhirBulan(ym):kemarin;
  const ada=new Set(A[jenis].filter(x=>x.k===k).map(x=>x.t)),hari=KPI.kerja(A,k,ym+'-01',akhir),x=KPI.toko(A,k,ym)[jenis];
  dialog(`${jenis==='video'?'Video':'Flash sale (3 link)'} · ${esc(toko(k))}`,statistik([['Terpenuhi',x.n+' dari '+x.dari+' hari kerja'],['Belum terpenuhi',(x.dari-x.n)+' hari']])
    +tbl(['Tanggal','Status'],hari.map(t=>[tg(t),ada.has(t)?'<span class="ok">✓ Ada</span>':'<span class="beda">✗ Belum ada</span>'])));
}
/* rincian per toko untuk satu rentang tanggal; nama toko bisa diklik lagi */
function detailRentang(judul,ids,dari,sampai){
  const ym=ymAktif(),penuh=KPI.minggu(ym).filter(m=>m.dari>=dari&&m.sampai<=sampai).map(m=>m.w);
  const admin=k=>{const a=D.analitik.admin.filter(x=>x.k===k&&x.bulan===ym&&penuh.includes(+x.periode[1]));return a.length?total(a,x=>x.angka):null};
  dialog(judul,tbl(['Toko',...(penuh.length?['Angka admin','Selisih']:[]),'Input sales','Order','Pengunjung','Biaya iklan'],ids.map(k=>{const r=inputSales([k],dari,sampai),a=penuh.length?admin(k):null;
    const tutup=KPI.minggu(ym).filter(m=>penuh.includes(m.w)&&D.analitik.admin.some(x=>x.k===k&&x.bulan===ym&&+x.periode[1]===m.w));
    const s=total(tutup.flatMap(m=>inputSales([k],m.dari,m.sampai)),omzetNet);
    return [on(()=>detailToko(k),esc(toko(k)),'angka-link'),...(penuh.length?[uang(a),uang(a===null?null:a-s)]:[]),rp(total(r,omzetNet)),rb(total(r,l=>l.order)),rb(total(r,l=>l.pengunjung)),rp(total(r,l=>l.iklan))]})));
}
function detailRoas(M){
  dialog('ROAS per toko · '+M.periode,tbl(['Toko','Omzet admin','Iklan minggu tertutup','ROAS'],M.R.toko.map(t=>{const m=t.minggu.filter(x=>(!M.w||x.w===M.w)&&x.admin!==null),o=total(m,x=>x.admin),i=total(m,x=>x.iklan);
    return [on(()=>detailToko(t.k),esc(toko(t.k)),'angka-link'),m.length?rp(o):tunggu,m.length?rp(i):'-',i?(o/i).toLocaleString('id-ID',{maximumFractionDigits:1}):'-']})));
}
function detailJete(M){
  dialog('All Brand dan JETE · '+M.periode,tbl(['Toko','All Brand (minggu lengkap)','JETE','Non-JETE','Porsi JETE','Minggu lengkap'],M.R.toko.map(t=>{
    const x=t.minggu.filter(m=>(!M.w||m.w===M.w)&&m.admin!==null&&m.jete!==null),a=total(x,m=>m.admin),j=total(x,m=>m.jete);
    return [on(()=>detailToko(t.k),esc(toko(t.k)),'angka-link'),...(x.length?[rp(a),rp(j),rp(a-j),a?pc(j/a):'-',x.map(m=>m.w).join(', ')]:[tunggu,'-','-','-','-'])]})));
}
function detailHari(ids,a,b){
  const bagian=(judul,x)=>x?`<h3>${judul}: ${tg(x.t)} (${rp(x.omzet||0)})</h3>`+tabelHarian(ids,x.t,x.t):'';
  dialog('Rincian harian',bagian('Periode ini',a)+bagian('Sebelumnya',b));
}
const kpiSel=(t,jenis)=>{const x=t[jenis];return x.persen===null?sel(()=>detailKpi(t.k,jenis),'-')
  :sel(()=>detailKpi(t.k,jenis),`${x.capai?100:Math.floor(x.persen*100)}% ${x.capai?'Achieved':'Belum'}`,x.capai?'capai':'belum')};
const namaToko=k=>sel(()=>detailToko(k),`<b class="garisbawah">${esc(toko(k))}</b>`);
const tabel=(kepala,isi)=>`<div class="c w"><table><tr>${kepala.map(k=>`<th>${k}</th>`).join('')}</tr>${isi.join('')}</table></div>`;
function dashboard(){
  const M=model(),{R,w,ym,ids}=M,A=D.analitik,n=R.toko.length;
  const kartuD=(label,nilai,ket,f)=>angka(label,nilai,ket?`<small>${ket}</small>`:'',f);
  const rinciKartu=judul=>()=>detailRentang(judul+' · '+M.periode,ids,R.dari,R.sampai);
  const T=KPI.tren(A,ids,ym,w);
  const belum=D.user?D.belum_lapor.filter(b=>ids.includes(b.toko_kode)&&b.tanggal.startsWith(ym)&&!b.hariIni):[];
  const daftarBelum=()=>dialog('Belum lapor',tbl(['Tanggal','Toko',''],belum.map(b=>[tg(b.tanggal),esc(toko(b.toko_kode)),admin()?'':on(()=>{$('#d').close();susulan(b)},'Isi / ajukan','p')])));
  const grand=R.toko.reduce((a,t)=>a+(M.nilai(t)||0),0);
  const utama=w
    ?tabel(['#','Toko','Omzet bersih minggu ini','Kontribusi'],R.toko.map((t,i)=>{const v=M.nilai(t),d=()=>detailToko(t.k);
        return `<tr>${sel(d,i+1)}${namaToko(t.k)}${sel(d,v===null?tunggu:rp(v))}${sel(d,v===null||!grand?'-':(v/grand*100).toLocaleString('id-ID',{maximumFractionDigits:1})+'%')}</tr>`}))
    :tabel(['#','Toko','Target','Omzet','Target (%)','Sisa','Video','Flash sale'],R.toko.map((t,i)=>{const d=()=>detailToko(t.k);
        return `<tr>${sel(d,i+1)}${namaToko(t.k)}${sel(d,t.target?rp(t.target):'Belum diisi')}${sel(d,t.omzet===null?tunggu:rp(t.omzet))}${sel(d,persen(t.persen))}${sel(d,uang(t.sisa))}${kpiSel(t,'video')}${kpiSel(t,'flash')}</tr>`}));
  let mingguan='';
  if(w){
    const baris=R.toko.map(t=>({t,m:t.minggu[w-1],s:KPI.setelahMinggu(A,t,ym,w)}));
    mingguan=`<h2 class="seksi">Capaian target bulan sampai minggu ${w}</h2><div class="c"><div style="position:relative;height:${60+baris.length*30}px"><canvas id="gc"></canvas></div></div>
    <h2 class="seksi">Admin dibanding input sales</h2>`+tabel(['Toko','Angka admin','Input sales','Selisih','Capaian bulan','Sisa target',w<4?'Target kejar minggu depan':''],baris.map(({t,m,s})=>{const d=()=>detailToko(t.k),h=()=>detailRentang(`Minggu ${w} · ${esc(toko(t.k))}`,[t.k],m.dari,m.sampai);
      return `<tr>${namaToko(t.k)}${sel(h,m.admin===null?tunggu:rp(m.admin))}${sel(()=>dialog(`Input sales minggu ${w} · ${esc(toko(t.k))}`,tabelHarian([t.k],m.dari,m.sampai)),rp(m.sales))}${sel(h,uang(m.selisih),m.selisih<0?'beda':'')}${sel(d,persen(s.persen)+(s.sisa!==null&&!s.lengkap?'<br><small>ada minggu sebelumnya yang belum direkonsiliasi</small>':''))}${sel(d,uang(s.sisa))}${w<4?sel(d,uang(s.depan)):'<td></td>'}</tr>`}));
    setTimeout(()=>batang('gc',baris.map(x=>toko(x.t.k)),baris.map(x=>x.s.persen===null?null:x.s.persen*100),v=>Math.round(v)+'%',true,i=>detailToko(baris[i].t.k)));
  }
  const pr=`<h2 class="seksi">${D.user&&!admin()?'PR toko saya':'Selisih input dan kekurangan target'} (${namaBulan(ym)})</h2>`
    +tabel(['Toko','Selisih input (admin − sales)','Kekurangan target (PR)','Status rekonsiliasi'],R.toko.map(t=>{const d=()=>detailToko(t.k);
      return `<tr>${namaToko(t.k)}${sel(d,uang(t.selisih),t.selisih<0?'beda':'')}${sel(()=>detailPR(t.k),uang(t.kurang),t.kurang>0?'beda':'')}${sel(d,t.tutup.length?'Minggu '+t.tutup.join(', '):tunggu)}</tr>`}));
  setTimeout(()=>{
    if(w)batang('g1',R.perHari.map(h=>tgPendek(h.t)),R.perHari.map(h=>h.omzet||null),jt,false,i=>detailHari(ids,R.perHari[i]));
    else batang('g1',R.perMinggu.map(m=>'Minggu '+m.w+(m.omzet===null?' (menunggu)':m.toko<n?` (${m.toko}/${n} toko)`:'')),R.perMinggu.map(m=>m.omzet),jt,false,
      i=>{const m=KPI.minggu(ym)[i];detailRentang(`Minggu ${m.w} · ${namaBulan(ym)}`,ids,m.dari,m.sampai)});
    garis(T,i=>detailHari(ids,T.a[i],T.b[i]));
  });
  const rentangTeks=x=>T.n?tgPendek(x[0].t)+' - '+tg(x[T.n-1].t):'-';
  const tren=`<h2 class="seksi">Tren laporan sales harian</h2>
  <div class="g">${angka('Periode ini',jt(T.total),`<small>${T.n} hari pertama, ${rentangTeks(T.a)}</small>`,()=>dialog('Input sales periode ini',tabelHarian(ids,T.kini.dari,T.kini.sampai)))}
  ${angka('Periode sebelumnya',T.totalLalu===null?'-':jt(T.totalLalu),`<small>${T.totalLalu===null?'Pembanding belum tersedia':T.n+' hari pertama, '+rentangTeks(T.b)}</small>`,()=>dialog('Input sales periode sebelumnya',tabelHarian(ids,T.dulu.dari,T.dulu.sampai)))}
  ${angka('Perubahan',T.tumbuh===null?'-':`<span class="${T.tumbuh<0?'beda':'ok'}">${T.tumbuh<0?ik('trending-down'):ik('trending-up')} ${pc(Math.abs(T.tumbuh))}</span>`,'<small>Dibanding sama panjang, sampai kemarin</small>',()=>dialog('Perbandingan per hari',tbl(['Tanggal','Omzet','Pembanding','Omzet lalu','Selisih'],T.a.slice(0,T.n).map((x,i)=>[tg(x.t),rp(x.omzet),tg(T.b[i].t),rp(T.b[i].omzet),rp(x.omzet-T.b[i].omzet)]))))}</div>
  <div class="c"><h2>Periode ini (merah) dan sebelumnya (abu-abu) <small>dari input sales</small></h2><div class="ch"><canvas id="g2"></canvas></div></div>`;
  const tombol=(v,l)=>on(()=>{mode=v;render()},l,mode===v?'on':'');
  return `<h1>${M.judul}</h1><small>${esc(saring.toko&&ids.length===1?toko(ids[0]):'Semua toko')} · ${M.periode}${D.user?'':' · hanya lihat'}</small>
  ${D.user&&perluTindakan()?`<div class="c ingat">${perluTindakan()} pengajuan ${admin()?'menunggu keputusan':'disetujui dan belum diisi'}. ${on(()=>{tab='Pengajuan';render()},'Buka','p')}</div>`:''}
  <div class="bar saring">${tombol('bulan','Bulanan')}${tombol('minggu','Mingguan')}<input type="month" id="bl" value="${ym}" aria-label="Bulan">
  <select data-saring="toko" aria-label="Nama toko"><option value="">Semua toko</option>${D.toko.map(t=>`<option value="${esc(t.toko_kode)}" ${t.toko_kode===saring.toko?'selected':''}>${esc(t.nama_toko)}</option>`).join('')}</select>
  ${w?KPI.minggu(ym).map(m=>on(()=>{mingguKe=m.w;render()},'Minggu '+m.w,m.w===w?'on':'')).join(''):''}</div>
  ${tombolLaporan()}
  <div class="g" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">${[
    ['Omzet All Brand',M.tertutup?jt(R.omzet):'-',M.tertutup?`Rekonsiliasi admin, ${M.tertutup} dari ${n} toko`:'Menunggu rekonsiliasi','Jumlah angka All Brand hasil rekonsiliasi admin',rinciKartu('Omzet All Brand')],
    ['Omzet JETE',R.jete===null?'-':jt(R.jete),`${R.mingguJete} dari ${R.mingguTutup} isian minggu-toko lengkap`,'Jumlah isian JETE per minggu per toko',()=>detailJete(M)],
    ['Omzet non-JETE',R.nonJete===null?'-':jt(R.nonJete),'All Brand − JETE','All Brand − JETE, dari minggu yang keduanya terisi',()=>detailJete(M)],
    ['Porsi JETE',R.porsiJete===null?'-':pc(R.porsiJete),'JETE ÷ All Brand','JETE ÷ All Brand, dari minggu yang keduanya terisi',()=>detailJete(M)],
    ['Total order',rb(R.order),'Input sales','Jumlah order semua laporan sales pada periode ini',rinciKartu('Total order')],
    ['Pengunjung',rb(R.pengunjung),'Input sales','Jumlah pengunjung semua laporan sales pada periode ini',rinciKartu('Pengunjung')],
    ['Biaya iklan',jt(R.iklan),'Input sales','Jumlah biaya iklan semua laporan sales pada periode ini',rinciKartu('Biaya iklan')],
    ['ROAS',R.roas===null?'-':R.roas.toLocaleString('id-ID',{maximumFractionDigits:1}),R.roas===null?'Belum bisa dihitung':jt(R.omzet)+' ÷ iklan '+jt(R.iklanTutup),'All Brand ÷ biaya iklan pada minggu yang sudah direkonsiliasi',()=>detailRoas(M)]
  ].map(([l,v,k,h,f])=>kartuD(l,v,k,f).replace('<button ',`<button title="${h}" `)).join('')}</div>
  <details class="info"><summary title="Klik untuk membuka rumus"><b>Angka ini dihitung dari mana?</b></summary><ul>
  <li><b>All Brand</b> = total rekonsiliasi admin ${M.tertutup?'= '+rp(R.omzet):'(belum ada)'}.</li>
  <li><b>JETE</b> ${R.jete===null?'belum ada minggu yang lengkap':`= ${rp(R.jete)}; <b>non-JETE</b> = ${rp(R.jete+R.nonJete)} − ${rp(R.jete)} = ${rp(R.nonJete)}; <b>porsi</b> = ${pc(R.porsiJete)}`}. Hanya minggu yang All Brand dan JETE-nya terisi.</li>
  <li><b>Target sebulan</b>: All Brand ${rp(R.target)} = JETE ${rp(R.targetJete)} + non-JETE ${rp(R.targetNon)}.</li>
  <li><b>Order, pengunjung, biaya iklan</b> = jumlah laporan sales pada periode ini.</li>
  <li><b>ROAS</b> = All Brand ÷ iklan minggu yang sudah direkonsiliasi (${rp(R.iklanTutup)}).</li>
  <li><b>Capaian toko</b>: Target (%) = omzet ÷ target. Sisa = target − omzet, minimal 0.</li>
  <li><b>Tren</b> = (periode ini − sebelumnya) ÷ sebelumnya, dari input sales, sama panjang sampai kemarin.</li>
  <li><b>Selisih</b> = angka admin − input sales. <b>Kekurangan target (PR)</b> = target ÷ hari kerja sebulan × hari kerja direkonsiliasi − omzet, minimal 0.</li></ul></details>
  <p class="catatan">Klik kartu, grafik, atau isi tabel untuk melihat rincian.</p>
  <p class="catatan"><b>Catatan ROAS:</b> omzet bersih rekonsiliasi admin ÷ biaya iklan <b>pada minggu yang sudah direkonsiliasi saja</b>. Iklan minggu yang belum ditutup tidak ikut, jadi angkanya bisa lebih kecil dari kartu Biaya iklan.</p>
  ${belum.length?`<p>${on(daftarBelum,belum.length+' hari belum lapor','angka-link')}</p>`:''}
  <div class="c"><h2>${w?'Omzet bersih harian <small>(dari input sales, bukan rekonsiliasi)</small>':'Omzet bersih per minggu <small>(rekonsiliasi admin)</small>'}</h2><div class="ch"><canvas id="g1"></canvas></div></div>
  <h2 class="seksi">${w?'Toko minggu ini':'Capaian per toko'}</h2>${utama}
  ${w?'':'<p class="catatan">Video: hari kerja yang ada setoran video ÷ hari kerja. Flash sale: hari kerja dengan 3 link lengkap ÷ hari kerja. Hari kerja = tanpa Minggu dan libur dari admin, dihitung sampai kemarin. Achieved hanya bila 100%.</p>'}
  ${tren}${mingguan}${pr}
  <h2 class="seksi">Target JETE dan non-JETE (${namaBulan(ym)}, sebulan)</h2><div class="c">${tbl(['Toko','Target JETE','Omzet JETE','Capaian JETE','Target non-JETE','Omzet non-JETE','Capaian non-JETE','Porsi JETE'],R.toko.map(t=>{
    const c=(v,g)=>v===null||!g?'-':pc(v/g);
    return [on(()=>detailToko(t.k),esc(toko(t.k)),'angka-link'),rp(t.targetJete),uang(t.jete),c(t.jete,t.targetJete),rp(t.targetNon),uang(t.nonJete),c(t.nonJete,t.targetNon),t.porsiJete===null?'-':pc(t.porsiJete)]}))}
  <p class="catatan">Target non-JETE = Target All Brand − Target JETE. Capaian = omzet ÷ targetnya.</p></div>`;
}
/* ---------- Briefing pagi: selalu bulan berjalan ---------- */
function pesanSales(t,hari){
  const ym=hari.slice(0,7),b=[`Pagi! Briefing ${toko(t.k)}, ${tg(hari)}`];
  if(!t.target)return b.concat('Target bulan ini belum diisi.').join('\n');
  b.push(`Target ${namaBulan(ym)}: ${rp(t.target)}`,t.tutup.length?`Omzet (rekonsiliasi minggu ${t.tutup.join(', ')}): ${rp(t.omzet)}`:'Omzet: menunggu rekonsiliasi',`Sisa target: ${rp(t.sisa)}`,
    t.sisa===0?'Target bulan ini sudah tercapai.':t.perHari===null?'Tidak ada hari kerja tersisa.':`Kejar per hari: ${rp(t.perHari)} (${t.sisaHari} hari kerja lagi)`);
  if(t.kurang)b.push(`PR kekurangan: ${rp(t.kurang)}`);
  return b.join('\n');
}
async function salin(teks){
  try{await navigator.clipboard.writeText(teks);pesan('Pesan disalin')}
  catch(e){dialog('Salin pesan',`<textarea rows="10" style="width:100%" readonly>${esc(teks)}</textarea>`)}
}
function briefing(){
  const hari=D.analitik.hari,ym=hari.slice(0,7),list=D.toko.map(t=>KPI.toko(D.analitik,t.toko_kode,ym)).sort((a,b)=>(b.perHari||0)-(a.perHari||0));
  const baris=(l,v)=>`<div class="baris"><span>${l}</span><b>${v}</b></div>`;
  return `<h1>Briefing Pagi</h1><small>${tg(hari)} · angka dari rekonsiliasi admin</small>
  <p>${on(()=>salin(list.map(t=>pesanSales(t,hari)).join('\n\n')),'Salin semua pesan','p')}</p>
  <div class="g">${list.map(t=>`<div class="c"><h2>${esc(toko(t.k))}</h2>
    <p>${t.tutup.length?`<span class="tag">Direkonsiliasi: minggu ${t.tutup.join(', ')}</span>`:tunggu}</p>
    ${baris('Sisa target',uang(t.sisa))}${baris('Kebutuhan per hari',uang(t.perHari))}${baris('PR kekurangan',uang(t.kurang))}
    <p>${on(()=>salin(pesanSales(t,hari)),'<i class="fa-solid fa-copy"></i> Salin Pesan untuk Sales')}</p></div>`).join('')}</div>`;
}
