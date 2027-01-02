/* Dashboard (dipakai juga oleh tautan tanpa login) dan Briefing Pagi */
let mode='bulan', mingguKe=0;
const BLP='Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'.split(' ');
const namaBulan=ym=>BLP[ym.slice(5)-1]+' '+ym.slice(0,4);
const jt=n=>Math.abs(n)>=1e6?'Rp '+(n/1e6).toLocaleString('id-ID',{maximumFractionDigits:1})+' jt':rp(Math.round(n));
const tunggu='<span class="tag abu">Menunggu rekonsiliasi</span>';
const uang=v=>v===null?'-':rp(Math.round(v));
const sisaTeks=t=>t.sisa===null?'-':t.sisa?rp(t.sisa):`<span class="ok">Tercapai${t.lebih?' · lebih '+rp(t.lebih):''}</span>`;
const sumber=m=>m.admin!==null?'Admin':m.capai!==null?'Input sales':'-';
/* dipakai menu KPI: satu-satunya tempat selisih admin − input sales ditampilkan */
const selisihKpi=()=>{const ym=D.bulan;return `<h2 class="seksi">Selisih admin − input sales (${namaBulan(ym)})</h2><div class="c">${tbl(['Toko','Minggu 1','Minggu 2','Minggu 3','Minggu 4','Total'],D.toko.map(x=>{const t=KPI.toko(D.analitik,x.toko_kode,ym),s=v=>v===null?'-':`<span class="${v<0?'beda':''}">${rp(v)}</span>`;
  return [esc(x.nama_toko),...t.minggu.map(m=>m.admin===null?'<small>Menunggu</small>':s(m.selisih)),s(t.selisih)]}))}</div>`};
/* satu desimal, dibulatkan ke bawah supaya 99,96% tidak tampil sebagai 100% */
const persen=v=>v===null?'-':(Math.floor(v*1000+1e-6)/10).toLocaleString('id-ID')+'%';
const ymAktif=()=>bulan||D.analitik.hari.slice(0,7);
const tokoPilih=()=>tokoTampil().some(t=>t.toko_kode===saring.toko)?[saring.toko]:tokoTampil().map(t=>t.toko_kode);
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
  const nilai=t=>w?t.minggu[w-1].capai:t.omzet;
  R.toko.sort((a,b)=>(nilai(b)??-1)-(nilai(a)??-1));
  return {ym,ids,w,R,nilai,judul:(w?'Laporan Mingguan Toko Online':'Laporan Bulanan Toko Online')+(adaMono()?' · '+namaKelompok():''),
    periode:w?tg(R.dari)+' sampai '+tg(R.sampai):namaBulan(ym),
    tertutup:R.toko.filter(t=>w?t.minggu[w-1].admin!==null:t.tutup.length).length};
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
  if(typeof Chart!=='undefined')Chart.getChart(c)?.destroy();
  const p=typeof Chart==='undefined'?'Grafik tidak bisa dimuat. Periksa koneksi lalu muat ulang halaman.':ada?'':'Belum ada data untuk periode ini.';
  if(p)c.outerHTML=`<div class="kosong"><il-state nama="${typeof Chart==='undefined'?'error-state':'no-data'}"></il-state><p>${p}</p></div>`;else Chart.defaults.font.family='Inter,system-ui,sans-serif';
  return !!p;
}
/* isi grafik sebagai teks, untuk pembaca layar */
function ringkasanGrafik(id,baris){const c=$('#'+id);c.setAttribute('role','img');c.setAttribute('aria-label','Grafik. '+baris.join('; '))}
const warnaTema=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const dataGrafik={};
function gerakGrafik(id,isi){
  const baru=JSON.stringify(isi),sama=dataGrafik[id]===baru;dataGrafik[id]=baru;
  return sama||matchMedia('(prefers-reduced-motion:reduce)').matches?false:{duration:parseInt(warnaTema('--motion-data'))||400};
}
function batang(id,labels,data,format,datar,klik){
  if(tanpaGrafik(id,data.some(v=>v!==null)))return;
  ringkasanGrafik(id,labels.map((l,i)=>l+': '+(data[i]===null?'belum ada data':format(data[i]))));
  const g=new Chart($('#'+id),{type:'bar',plugins:[labelBatang],data:{labels,datasets:[{data,backgroundColor:'#bf2025',borderRadius:4,maxBarThickness:datar?22:140}]},
    options:{indexAxis:datar?'y':'x',animation:gerakGrafik(id,[labels,data]),maintainAspectRatio:false,layout:{padding:datar?{right:60}:{top:22}},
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
  const isi=(judul,s)=>judul+': '+(s.filter(x=>x.ada).map(x=>tg(x.t)+' '+rp(x.omzet||0)).join(', ')||'belum ada data');
  ringkasanGrafik('g2',[isi('Periode ini',T.a),isi('Periode sebelumnya',T.b)]);
  const n=Math.max(T.a.length,T.b.length),i=Array.from({length:n},(_,k)=>k);
  grafik.push(new Chart($('#g2'),{type:'line',data:{labels:i.map(k=>T.a[k]?tgPendek(T.a[k].t):'+'+(k+1-T.a.length)),datasets:[
      {label:'Periode ini',data:i.map(k=>T.a[k]?.ada?T.a[k].omzet:null),borderColor:'#bf2025',backgroundColor:'#bf202522',fill:true,spanGaps:true},
      {label:'Periode sebelumnya',data:i.map(k=>T.b[k]?.ada?T.b[k].omzet:null),borderColor:'#9aa0ab',borderDash:[5,4],spanGaps:true}]},
    options:{animation:gerakGrafik('g2',[T.a,T.b]),maintainAspectRatio:false,...klikGrafik(klik),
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
  dialog(`${esc(toko(k))} · ${namaBulan(ym)}`,statistik([['Target',t.target?rp(t.target):'Belum diisi'],['Pencapaian',uang(t.omzet)],['Target (%)',persen(t.persen)],['Sisa target',sisaTeks(t)]])
    +'<h3>Per minggu</h3>'+(tokoMono(cariToko(k))
      ?tbl(['Minggu','Angka admin','Input sales','Dipakai'],t.minggu.map(m=>[`${m.w} (${+m.dari.slice(8)}-${+m.sampai.slice(8)})`,uang(m.admin),m.lapor?rp(m.sales):'-',sumber(m)]))
      :tbl(['Minggu','All Brand','JETE','Non-JETE','Input sales','Dipakai'],t.minggu.map(m=>[`${m.w} (${+m.dari.slice(8)}-${+m.sampai.slice(8)})`,uang(m.admin),uang(m.jete),uang(m.admin===null||m.jete===null?null:m.admin-m.jete),m.lapor?rp(m.sales):'-',sumber(m)])))
    +'<h3>Input sales per hari</h3>'+tabelHarian([k],ym+'-01',KPI.akhirBulan(ym)));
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
  dialog(judul,tbl(['Toko',...(penuh.length?['Angka admin']:[]),'Input sales','Order','Pengunjung','Biaya iklan'],ids.map(k=>{const r=inputSales([k],dari,sampai),a=penuh.length?admin(k):null;
    const isi=(f,format)=>r.length?format(total(r,f)):'-';
    return [on(()=>detailToko(k),esc(toko(k)),'angka-link'),...(penuh.length?[uang(a)]:[]),isi(omzetNet,rp),isi(l=>l.order,rb),isi(l=>l.pengunjung,rb),isi(l=>l.iklan,rp)]})));
}
function detailRoas(M){
  dialog('ROAS per toko · '+M.periode,tbl(['Toko','Pencapaian','Biaya iklan','ROAS'],M.R.toko.map(t=>{const m=t.minggu.filter(x=>(!M.w||x.w===M.w)&&x.capai!==null),o=total(m,x=>x.capai),i=total(m,x=>x.iklan);
    return [on(()=>detailToko(t.k),esc(toko(t.k)),'angka-link'),m.length?rp(o):'-',m.length?rp(i):'-',i?(o/i).toLocaleString('id-ID',{maximumFractionDigits:1}):'-']})));
}
function detailJete(M){
  dialog('All Brand dan JETE · '+M.periode,tbl(['Toko','All Brand (minggu lengkap)','JETE','Non-JETE','Porsi JETE','Minggu lengkap'],M.R.toko.map(t=>{
    const x=t.minggu.filter(m=>(!M.w||m.w===M.w)&&m.admin!==null&&m.jete!==null),a=total(x,m=>m.admin),j=total(x,m=>m.jete);
    return [on(()=>detailToko(t.k),esc(toko(t.k)),'angka-link'),...(x.length?[rp(a),rp(j),rp(a-j),a?pc(j/a):'-',x.map(m=>m.w).join(', ')]:[tunggu,'-','-','-','-'])]})));
}
function detailHari(ids,a,b){
  const bagian=(judul,x)=>x?`<h3>${judul}: ${tg(x.t)} (${inputSales(ids,x.t,x.t).length?rp(x.omzet):'belum ada laporan'})</h3>`+tabelHarian(ids,x.t,x.t):'';
  dialog('Rincian harian',bagian('Periode ini',a)+bagian('Sebelumnya',b));
}
const kpiSel=(t,jenis)=>{const x=t[jenis];return x.persen===null?sel(()=>detailKpi(t.k,jenis),'-')
  :sel(()=>detailKpi(t.k,jenis),`${x.n*x.per}/${x.dari*x.per} ${x.capai?'Achieved':'Belum'}`,x.capai?'capai':'belum')};
const namaToko=k=>sel(()=>detailToko(k),`<b class="garisbawah">${esc(toko(k))}</b>`);
const tabel=(kepala,isi)=>`<div class="c w"><table><tr>${kepala.map(k=>`<th>${k}</th>`).join('')}</tr>${isi.join('')}</table></div>`;
/* Aturan sederhana, satu baris per toko. Ambang turun 10% boleh diubah di sini */
const AMBANG_TURUN=0.1;
function daftarPerhatian(A,R,ym,belum){
  const bulanIni=A.hari.startsWith(ym);
  if(ym>A.hari.slice(0,7))return [];
  return R.toko.map(t=>{
    const alasan=[],kosong=belum.filter(b=>b.toko_kode===t.k).length;
    if(kosong)alasan.push(`${kosong} hari belum lapor. Lengkapi dulu.`);
    let kurang=0;
    if(t.target&&bulanIni){
      // prorata hari kerja sampai kemarin, sama dengan cara hitung KPI di server
      const semua=KPI.kerja(A,t.k,ym+'-01',KPI.akhirBulan(ym)),lewat=semua.filter(d=>d<A.hari).length;
      kurang=lewat?Math.round(t.target*lewat/semua.length-(t.omzet||0)):0;
      if(kurang>0)alasan.push(`Di bawah laju target ${rp(kurang)} (${lewat} dari ${semua.length} hari kerja).`);
    }else if(t.target&&t.sisa){kurang=t.sisa;alasan.push(`Target tidak tercapai, kurang ${rp(t.sisa)}.`)}
    // hari yang belum dilaporkan bukan penjualan nol, jadi tren tidak dinilai
    const T=KPI.tren(A,[t.k],ym,0);
    if(!kosong&&T.tumbuh!==null&&T.tumbuh<=-AMBANG_TURUN)alasan.push(`Input sales turun ${pc(-T.tumbuh)} (${rp(T.totalLalu)} ke ${rp(T.total)}, ${T.n} hari pertama vs bulan lalu).`);
    return {k:t.k,alasan,kosong,kurang};
  }).filter(x=>x.alasan.length).sort((a,b)=>b.kosong-a.kosong||b.kurang-a.kurang);
}
function panelPerhatian(list,daftarBelum,jumlahBelum){
  const baris=x=>`<p>${on(()=>detailToko(x.k),esc(toko(x.k)),'angka-link')}<br><small>${x.alasan.join(' ')}</small></p>`;
  return `<div class="c" style="margin-bottom:14px"><h2>Perlu perhatian <small>(${list.length} toko)</small></h2>
  ${list.length?list.slice(0,5).map(baris).join(''):'<p><small>Tidak ada toko yang kena aturan ini: belum lapor, di bawah target, atau turun 10% lebih.</small></p>'}
  ${list.length>5?on(()=>dialog('Perlu perhatian',list.map(baris).join('')),`Lihat semua ${list.length} toko`):''}
  ${jumlahBelum?on(daftarBelum,jumlahBelum+' hari belum lapor'):''}</div>`;
}
function dashboard(){
  const M=model(),{R,w,ym,ids}=M,A=D.analitik,n=R.toko.length;
  const kartuD=(label,nilai,ket,f)=>angka(label,nilai,ket?`<small>${ket}</small>`:'',f);
  const rinciKartu=judul=>()=>detailRentang(esc(judul)+' · '+M.periode,ids,R.dari,R.sampai);
  const T=KPI.tren(A,ids,ym,w);
  const belum=D.user?D.belum_lapor.filter(b=>ids.includes(b.toko_kode)&&b.tanggal.startsWith(ym)&&!b.hariIni):[];
  const daftarBelum=()=>dialog('Belum lapor',tbl(['Tanggal','Toko',''],belum.map(b=>[tg(b.tanggal),esc(toko(b.toko_kode)),admin()?'':on(()=>{$('#d').close();susulan(b)},'Isi / ajukan','p')])));
  const grand=R.toko.reduce((a,t)=>a+(M.nilai(t)||0),0);
  const utama=w
    ?tabel(['#','Toko','Omzet bersih minggu ini','Kontribusi'],R.toko.map((t,i)=>{const v=M.nilai(t),d=()=>detailToko(t.k);
        return `<tr>${sel(d,i+1)}${namaToko(t.k)}${sel(d,v===null?'-':rp(v))}${sel(d,v===null||!grand?'-':(v/grand*100).toLocaleString('id-ID',{maximumFractionDigits:1})+'%')}</tr>`}))
    :tabel(['#','Toko','Target','Pencapaian','Target (%)','Sisa target','Video','Flash sale'],R.toko.map((t,i)=>{const d=()=>detailToko(t.k);
        return `<tr>${sel(d,i+1)}${namaToko(t.k)}${sel(d,t.target?rp(t.target):'Belum diisi')}${sel(d,uang(t.omzet))}${sel(d,persen(t.persen))}${sel(d,sisaTeks(t))}${kpiSel(t,'video')}${kpiSel(t,'flash')}</tr>`}));
  let mingguan='';
  if(w){
    const baris=R.toko.map(t=>({t,m:t.minggu[w-1],s:KPI.setelahMinggu(A,t,ym,w)}));
    mingguan=`<h2 class="seksi">Capaian target bulan sampai minggu ${w}</h2><div class="c"><div style="position:relative;height:${60+baris.length*30}px"><canvas id="gc"></canvas></div></div>
    <h2 class="seksi">Toko sampai minggu ${w}</h2>`+tabel(['Toko','Minggu ini','Dipakai','Capaian bulan','Sisa target',w<4?'Target kejar minggu depan':''],baris.map(({t,m,s})=>{const d=()=>detailToko(t.k);
      return `<tr>${namaToko(t.k)}${sel(d,m.capai===null?'-':rp(m.capai))}${sel(d,sumber(m))}${sel(d,persen(s.persen))}${sel(d,sisaTeks(s))}${w<4?sel(d,uang(s.depan)):'<td></td>'}</tr>`}));
    setTimeout(()=>batang('gc',baris.map(x=>toko(x.t.k)),baris.map(x=>x.s.persen===null?null:x.s.persen*100),v=>Math.round(v)+'%',true,i=>detailToko(baris[i].t.k)));
  }
  setTimeout(()=>{
    if(w)batang('g1',R.perHari.map(h=>tgPendek(h.t)),R.perHari.map(h=>inputSales(ids,h.t,h.t).length?h.omzet:null),jt,false,i=>detailHari(ids,R.perHari[i]));
    else batang('g1',R.perMinggu.map(m=>'Minggu '+m.w+(m.omzet===null?' (menunggu)':m.toko<n?` (${m.toko}/${n} toko)`:'')),R.perMinggu.map(m=>m.omzet),jt,false,
      i=>{const m=KPI.minggu(ym)[i];detailRentang(`Minggu ${m.w} · ${namaBulan(ym)}`,ids,m.dari,m.sampai)});
    garis(T,i=>detailHari(ids,T.a[i],T.b[i]));
  });
  const rentangTeks=x=>T.n?tgPendek(x[0].t)+' - '+tg(x[T.n-1].t):'-';
  const tren=`<h2 class="seksi">Tren laporan sales harian</h2>
  <div class="g">${angka('Periode ini',T.total===null?'-':jt(T.total),`<small>${T.n} hari pertama, ${rentangTeks(T.a)}</small>`,()=>dialog('Input sales periode ini',tabelHarian(ids,T.kini.dari,T.kini.sampai)))}
  ${angka('Periode sebelumnya',T.totalLalu===null?'-':jt(T.totalLalu),`<small>${T.totalLalu===null?'Pembanding belum tersedia':T.n+' hari pertama, '+rentangTeks(T.b)}</small>`,()=>dialog('Input sales periode sebelumnya',tabelHarian(ids,T.dulu.dari,T.dulu.sampai)))}
  ${angka('Perubahan',T.tumbuh===null?'-':`<span class="${T.tumbuh<0?'beda':'ok'}">${T.tumbuh<0?ik('trending-down'):ik('trending-up')} ${pc(Math.abs(T.tumbuh))}</span>`,`<small>${T.tumbuh===null?'':(T.total<T.totalLalu?'Turun ':'Naik ')+rp(Math.abs(T.total-T.totalLalu))+'. '}Dibanding sama panjang, sampai kemarin</small>`,()=>dialog('Perbandingan per hari',tbl(['Tanggal','Omzet','Pembanding','Omzet lalu','Selisih'],T.a.slice(0,T.n).map((x,i)=>[tg(x.t),uang(x.omzet),tg(T.b[i].t),uang(T.b[i].omzet),uang(x.omzet===null||T.b[i].omzet===null?null:x.omzet-T.b[i].omzet)]))))}</div>
  <div class="c"><h2>Periode ini (merah) dan sebelumnya (abu-abu) <small>dari input sales</small></h2><div class="ch"><canvas id="g2"></canvas></div></div>`;
  const tombol=(v,l)=>on(()=>{mode=v;render()},l,mode===v?'on':'');
  const perBrand=w?'':tabelBrand(R);
  return `<h1>${esc(M.judul)}</h1><small>${esc(saring.toko&&ids.length===1?toko(ids[0]):'Semua toko')} · ${M.periode}${D.user?'':' · hanya lihat'}</small>
  ${D.user&&perluTindakan()?`<div class="c ingat">${perluTindakan()} pengajuan ${admin()?'menunggu keputusan':'disetujui dan belum diisi'}. ${on(()=>{tab='Pengajuan';render()},'Buka','p')}</div>`:''}
  ${pilihKelompok()}
  <div class="bar saring">${tombol('bulan','Bulanan')}${tombol('minggu','Mingguan')}<input type="month" id="bl" value="${ym}" aria-label="Bulan">
  <select data-saring="toko" aria-label="Nama toko"><option value="">Semua toko</option>${tokoTampil().map(t=>`<option value="${esc(t.toko_kode)}" ${t.toko_kode===saring.toko?'selected':''}>${esc(t.nama_toko)}</option>`).join('')}</select>
  ${w?KPI.minggu(ym).map(m=>on(()=>{mingguKe=m.w;render()},'Minggu '+m.w,m.w===w?'on':'')).join(''):''}</div>
  ${tombolLaporan()}
  <div class="g" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">${[
    [isMono()?'Omzet '+esc(brandPilih||'Monobrand'):'Omzet All Brand',R.omzet===null?'-':jt(R.omzet),(M.tertutup?`Admin ${M.tertutup} dari ${n} toko, sisanya input sales`:'Dari input sales')+(!w&&R.target?`<br>Target sebulan ${jt(R.target)}`:''),'Angka admin; minggu yang belum diisi memakai input sales',rinciKartu('Omzet '+namaKelompok())],
    ['Omzet JETE',R.jete===null?'-':jt(R.jete),`${R.mingguJete} dari ${R.mingguTutup} isian minggu-toko lengkap`,'Jumlah isian JETE per minggu per toko',()=>detailJete(M)],
    ['Omzet non-JETE',R.nonJete===null?'-':jt(R.nonJete),R.nonJete===null?'All Brand − JETE':'Dari '+jt(R.jete+R.nonJete)+' All Brand yang JETE-nya terisi','All Brand − JETE, dari minggu yang keduanya terisi',()=>detailJete(M)],
    ['Porsi JETE',R.porsiJete===null?'-':pc(R.porsiJete),'JETE ÷ All Brand','JETE ÷ All Brand, dari minggu yang keduanya terisi',()=>detailJete(M)],
    ['Total order',rb(R.order),'Input sales','Jumlah order semua laporan sales pada periode ini',rinciKartu('Total order')],
    ['Pengunjung',rb(R.pengunjung),'Input sales','Jumlah pengunjung semua laporan sales pada periode ini',rinciKartu('Pengunjung')],
    ['Biaya iklan',R.iklan===null?'-':jt(R.iklan),'Input sales','Jumlah biaya iklan semua laporan sales pada periode ini',rinciKartu('Biaya iklan')],
    ['ROAS',R.roas===null?'-':R.roas.toLocaleString('id-ID',{maximumFractionDigits:1}),R.roas===null?'Belum bisa dihitung':jt(R.omzet)+' ÷ iklan '+jt(R.iklanTutup),'Pencapaian ÷ biaya iklan',()=>detailRoas(M)]
  ].filter((x,i)=>!isMono()||i<1||i>3).map(([l,v,k,h,f])=>kartuD(l,v,k,f).replace('<button ',`<button title="${h}" `)).join('')}</div>
  ${D.user&&!w?panelPerhatian(daftarPerhatian(A,R,ym,belum),daftarBelum,belum.length):belum.length?`<p>${on(daftarBelum,belum.length+' hari belum lapor','angka-link')}</p>`:''}
  <p class="catatan">Klik kartu, grafik, atau isi tabel untuk melihat rincian.</p>
  <div class="c"><h2>${w?'Omzet bersih harian <small>(dari input sales, bukan rekonsiliasi)</small>':'Omzet bersih per minggu <small>(admin, atau input sales)</small>'}</h2><div class="ch"><canvas id="g1"></canvas></div></div>
  ${perBrand}
  <h2 class="seksi">${w?'Toko minggu ini':'Capaian per toko'}</h2>${utama}
  ${w?'':'<p class="catatan">Video: hari kerja yang ada setoran video ÷ hari kerja. Flash sale: hari kerja dengan 3 link lengkap ÷ hari kerja. Hari kerja = tanpa libur yang diatur admin, dihitung sampai kemarin. Achieved hanya bila 100%.</p>'}
  ${tren}${mingguan}
  ${isMono()?'':`<h2 class="seksi">Target JETE dan non-JETE (${namaBulan(ym)}, sebulan)</h2><div class="c">${tbl(['Toko','Target JETE','Omzet JETE','Capaian JETE','Target non-JETE','Omzet non-JETE','Capaian non-JETE','Porsi JETE'],R.toko.map(t=>{
    const c=(v,g)=>v===null||!g?'-':persen(v/g);
    return [on(()=>detailToko(t.k),esc(toko(t.k)),'angka-link'),rp(t.targetJete),uang(t.jete),c(t.jete,t.targetJete),rp(t.targetNon),uang(t.nonJete),c(t.nonJete,t.targetNon),t.porsiJete===null?'-':pc(t.porsiJete)]}))}
  <p class="catatan">Target non-JETE = Target All Brand − Target JETE. Capaian = omzet ÷ targetnya.</p></div>`}
  <details class="info"><summary title="Klik untuk membuka rumus"><b>Angka ini dihitung dari mana?</b></summary><ul>
  <li><b>${esc(namaKelompok())}</b> = pencapaian ${uang(R.omzet)}: angka admin per minggu, input sales bila admin belum mengisi.</li>
  ${isMono()?'':`<li><b>JETE</b> ${R.jete===null?'belum ada minggu yang lengkap':`= ${rp(R.jete)}; <b>non-JETE</b> = ${rp(R.jete+R.nonJete)} − ${rp(R.jete)} = ${rp(R.nonJete)}; <b>porsi</b> = ${pc(R.porsiJete)}`}. Hanya minggu yang All Brand dan JETE-nya terisi.</li>`}
  <li><b>Target sebulan</b>: ${isMono()?rp(R.target):`All Brand ${rp(R.target)} = JETE ${rp(R.targetJete)} + non-JETE ${rp(R.targetNon)}`}.</li>
  <li><b>Order, pengunjung, biaya iklan</b> = jumlah laporan sales pada periode ini.</li>
  <li><b>ROAS</b> = Pencapaian ÷ biaya iklan (${rp(R.iklanTutup)}).</li>
  <li><b>Capaian toko</b>: Target (%) = omzet ÷ target. Sisa target = target − pencapaian; bila terlampaui tampil Tercapai dan lebihnya.</li>
  <li><b>Tren</b> = (periode ini − sebelumnya) ÷ sebelumnya, dari input sales, sama panjang sampai kemarin.</li>
</ul></details>`;
}
/* ---------- Briefing pagi: selalu bulan berjalan ---------- */
function targetHarian(t,hari){
  const n=KPI.kerja(D.analitik,t.k,hari,KPI.akhirBulan(hari.slice(0,7))).length;
  return n?`Target harian: ${rp(Math.ceil(t.sisa/n))} (sisa ${n} hari kerja)`:'Tidak ada sisa hari kerja.';
}
function pesanSales(t,hari){
  const ym=hari.slice(0,7),b=[`Pagi! Briefing ${toko(t.k)}, ${tg(hari)}`];
  if(!t.target)return b.concat('Target bulan ini belum diisi.').join('\n');
  return b.concat(`Target ${namaBulan(ym)}: ${rp(t.target)}`,`Pencapaian: ${uang(t.omzet)}${t.persen===null?'':` (${persen(t.persen)})`}`,
    t.sisa?`Sisa target: ${rp(t.sisa)}\n${targetHarian(t,hari)}`:`Target tercapai${t.lebih?', lebih '+rp(t.lebih):''}.`).join('\n');
}
async function salin(teks){
  try{await navigator.clipboard.writeText(teks);pesan('Pesan disalin')}
  catch(e){dialog('Salin pesan',`<textarea rows="10" style="width:100%" readonly>${esc(teks)}</textarea>`)}
}
function briefing(){
  const hari=D.analitik.hari,ym=hari.slice(0,7),list=tokoTampil().map(t=>KPI.toko(D.analitik,t.toko_kode,ym)).sort((a,b)=>(b.sisa||0)-(a.sisa||0));
  const baris=(l,v,c='')=>`<div class="baris ${c}"><span>${l}</span><b>${v}</b></div>`;
  const cta=t=>{if(admin())return on(()=>salin(pesanSales(t,hari)),'<i class="fa-solid fa-copy"></i> Salin Pesan untuk Sales');
    const tgl=D.toko.find(x=>x.toko_kode===t.k).hari_ini;
    return on(()=>{tab='Laporan';render();lapor(t.k,tgl)},ik('edit')+(sudahLapor(t.k,tgl)?' Ubah Laporan':' Isi Laporan'),'p')};
  return `<h1>Briefing Pagi</h1><small>${tg(hari)} · angka admin, input sales bila admin belum mengisi</small>${pilihKelompok()}
  ${admin()?`<p>${on(()=>salin(list.map(t=>pesanSales(t,hari)).join('\n\n')),'Salin semua pesan','p')}</p>`:''}
  <div class="g">${list.map(t=>`<div class="c brief"><h2>${esc(toko(t.k))}</h2>
    <p>${t.tutup.length?`<span class="tag">Data admin: minggu ${t.tutup.join(', ')}</span>`:'<span class="tag abu">Data input sales</span>'}</p>
    ${baris('Target bulan ini',t.target?rp(t.target):'Belum diisi','target')}
    <div class="pg"><i style="width:${Math.min(100,(t.persen||0)*100)}%"></i></div><small>${persen(t.persen)}</small>
    ${baris('Pencapaian',uang(t.omzet))}${baris('Sisa target',sisaTeks(t),'sisa')}
    ${t.target&&t.sisa?baris('Target harian',t.sisaHari?rp(t.perHari):'Tidak ada sisa hari kerja'):''}
    <p>${cta(t)}</p></div>`).join('')}</div>`;
}
