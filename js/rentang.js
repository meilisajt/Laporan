/* Kalender rentang tanggal di dashboard, tab terakhir diingat, peringatan bulan tanpa data */
(function(){
const gaya=document.createElement('style');
gaya.textContent=`#fp{position:relative;display:inline-block}#fpb{min-width:min(400px,80vw);text-align:left}#fpb b{margin-right:14px}
.fsp{position:absolute;top:calc(100% + 4px);left:0;z-index:50;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:8px;box-shadow:0 12px 32px #0003;width:max-content;max-width:92vw}
.fsp .badan{display:flex}.fsp button{border:0;background:none;border-radius:4px}.fsp .kaki{display:flex;gap:10px;align-items:center;justify-content:flex-end;border-top:1px solid var(--line);padding:10px 14px}.fsp .kaki small{margin-right:auto}.fsp .kaki .p{background:var(--red);color:#fff;padding:8px 16px}
.fsp .menu-f{display:flex;flex-direction:column;border-right:1px solid var(--line);padding:12px 0;width:210px}.fsp .menu-f button{text-align:left;padding:10px 16px}.fsp .menu-f button.on{background:none;color:var(--red);font-weight:700}
.fsp .bl{padding:10px 14px;width:300px}.fsp .kpl{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;text-align:center}.fsp .petak{display:grid;grid-template-columns:repeat(7,1fr);row-gap:6px;text-align:center;margin-top:8px}.fsp .petak button{padding:6px 0;border-radius:0}
.fsp .petak button.di{background:var(--soft);color:var(--ink)}.fsp .petak button.ujung{background:var(--red);color:#fff;border-radius:4px}.fsp button:disabled{opacity:.3}
@media(max-width:760px){.fsp{width:min(300px,92vw);max-height:70vh;overflow:auto}.fsp .badan{flex-direction:column}.fsp .menu-f{display:grid;grid-template-columns:1fr 1fr;border:0;width:auto;padding:4px 0}.fsp .menu-f small{display:none}.fsp .bl{width:auto}.fsp .kaki{flex-wrap:wrap;position:sticky;bottom:0;background:var(--card)}}`;
document.head.append(gaya);

/* Satu pemilih tanggal untuk semua menu. F = aturan filter di halaman yang sedang tampil,
   p = pilihan sementara di popup. Data baru berubah setelah "Terapkan filter". */
let p={},terbuka=false,F=null;
const hariIni=()=>D.analitik.hari,bulanIni=()=>hariIni().slice(0,7),geserBulan=(ym,n)=>{const d=new Date(ym+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,7)};
const dmy=t=>t.split('-').reverse().join('/');
const min=(a,b)=>a<b?a:b;
const diCek=()=>tab==='Link'||tab==='Cek Link';
const mingguDari=t=>KPI.minggu(t.slice(0,7)).find(m=>m.dari<=t&&t<=m.sampai);
const sebulan=ym=>[ym+'-01',KPI.akhirBulan(ym)];
const NAMA={m:'Minggu ini',b:'Dalam bulan ini',3:'Dalam 3 bulan terakhir',p:'Pilih tanggal',s:'Semua tanggal'};
/* pilihan untuk menu yang datanya per tanggal */
const menuTanggal=()=>[['m',NAMA.m,()=>[mingguDari(hariIni()).dari,hariIni()]],['b',NAMA.b,()=>[bulanIni()+'-01',hariIni()]],
  [3,NAMA[3],()=>[geserBulan(bulanIni(),-2)+'-01',hariIni()]],['p',NAMA.p]];
const kunciDari=(a,b)=>{const x=menuTanggal().find(([,,f])=>f&&f().join()===[a,b].join());return x?String(x[0]):'p'};

/* Dashboard dan Cek Link */
function aktif(){
  if(diCek()){const x=rentangCek(),k=x.kunci||kunciDari(x.dari,x.sampai);return {dari:x.dari,sampai:x.sampai,kunci:k,nama:NAMA[k]}}
  if(mode==='rentang'){const {dari,sampai}=D.rentang,k=kunciDari(dari,sampai);return {dari,sampai,kunci:k,nama:NAMA[k]}}
  const ym=ymAktif(),h=hariIni();
  if(mode==='minggu'){const w=mingguKe||mingguAwal(tokoPilih(),ym),m=KPI.minggu(ym)[w-1],kini=m.dari<=h&&h<=m.sampai;
    return {dari:m.dari,sampai:min(m.sampai,h),kunci:kini?'m':'p',nama:kini?NAMA.m:'Minggu '+w}}
  return {dari:ym+'-01',sampai:ym>bulanIni()?KPI.akhirBulan(ym):min(KPI.akhirBulan(ym),h),kunci:ym===bulanIni()?'b':'p',nama:ym===bulanIni()?NAMA.b:namaBulan(ym)};
}
/* satu bulan penuh atau satu minggu memakai dashboard lengkap, selain itu laporan rentang */
function pakai(a,b,k){
  if(diCek()){if((new Date(b)-new Date(a))/864e5>92)return pesan('Rentang maksimal 3 bulan di menu ini',1);cek.r={dari:a,sampai:b,kunci:k};return render()}
  const ym=a.slice(0,7),h=hariIni(),m=KPI.minggu(ym).find(m=>m.dari===a&&b===min(m.sampai,h));
  if(k!=='m'&&a===ym+'-01'&&b===min(KPI.akhirBulan(ym),h)){mode='bulan';gantiBulan(ym);return}
  if(m){mode='minggu';gantiBulan(ym);mingguKe=m.w;return}
  if((new Date(b)-new Date(a))/864e5>400)return pesan('Rentang maksimal 400 hari',1);
  mode='rentang';rentang={dari:a,sampai:b};muat();
}
const filterUtama=()=>({kini:aktif,menu:menuTanggal(),satuan:'hari',maks:hariIni(),terapkan:pakai});

/* menu yang datanya per bulan: Target, KPI, Pengajuan. maju = boleh pilih bulan depan */
function filterBulan(maju){
  const ini=bulanIni(),lalu=geserBulan(ini,-1);
  const pindah=ym=>{if(mode==='rentang')mode='bulan';if(ym===D.bulan)render();else gantiBulan(ym)};
  return {satuan:'bulan',maks:KPI.akhirBulan(maju?geserBulan(ini,12):ini),terapkan:a=>pindah(a.slice(0,7)),
    menu:[['i','Bulan ini',()=>sebulan(ini)],['l','Bulan lalu',()=>sebulan(lalu)],['p','Pilih bulan']],
    kini:()=>{const [dari,sampai]=sebulan(D.bulan);return {dari,sampai,kunci:D.bulan===ini?'i':D.bulan===lalu?'l':'p',nama:namaBulan(D.bulan)}}};
}
/* Rekonsiliasi: per minggu */
function filterMinggu(){
  const ini=mingguDari(hariIni()),lalu=mingguDari(KPI.geser(ini.dari,-1));
  return {satuan:'minggu',maks:ini.sampai,menu:[['m','Minggu ini',()=>[ini.dari,ini.sampai]],['l','Minggu lalu',()=>[lalu.dari,lalu.sampai]],['p','Pilih minggu']],
    kini:()=>{const m=KPI.minggu(D.bulan)[periodeR[1]-1];return {dari:m.dari,sampai:m.sampai,kunci:m.dari===ini.dari?'m':m.dari===lalu.dari?'l':'p',nama:'Minggu '+m.w}},
    terapkan:a=>{if($('#simpan')&&!$('#simpan').disabled&&!confirm('Perubahan belum disimpan. Pindah minggu?'))return;
      const ym=a.slice(0,7);periodeR='M'+mingguDari(a).w;if(mode==='rentang')mode='bulan';if(ym===D.bulan)render();else gantiBulan(ym)}};
}
/* Log: rentang tanggal bebas, boleh tanpa batas */
function filterLog(){
  return {satuan:'hari',maks:hariIni(),menu:[['s',NAMA.s,()=>['','']],...menuTanggal()],
    kini:()=>{const dari=cariLog.dari||'',sampai=cariLog.sampai||'',k=dari?kunciDari(dari,sampai):'s';return {dari,sampai,kunci:k,nama:NAMA[k]}},
    terapkan:(a,b)=>{cariLog={dari:a,sampai:b,cari:$('#fl').elements.cari.value};render()}};
}

const teksRentang=(a,b)=>a?dmy(a)+' - '+dmy(b):'';
function pemilih(f){
  F=f;terbuka=false;const x=f.kini();
  return `<div id="fp"><button type="button" id="fpb"><i class="fa-solid fa-calendar-days"></i> <b>${x.nama}${x.dari?':':''}</b> ${teksRentang(x.dari,x.sampai)} <i class="fa-solid fa-chevron-down"></i></button><div id="fpw"></div></div>`;
}
function kalender(){
  const ym=p.ym,[y,m]=ym.split('-').map(Number),n=+KPI.akhirBulan(ym).slice(8),kosong=new Date(ym+'-01T00:00:00Z').getUTCDay(),maks=F.maks,mentok=ym>=maks.slice(0,7);
  const nav=(v,l,label,mati)=>`<button type="button" data-f="nav" data-v="${v}" ${mati?'disabled':''} aria-label="${label}">${l}</button>`;
  const hari=Array.from({length:n},(_,i)=>{const t=ym+'-'+String(i+1).padStart(2,'0'),b=p.b||p.a;
    return `<button type="button" data-f="tgl" data-v="${t}" class="${p.a&&(t===p.a||t===p.b)?'ujung':p.a&&t>p.a&&t<b?'di':''}" ${t>maks?'disabled':''}>${i+1}</button>`}).join('');
  return `<div class="bl"><div class="kpl">${nav(-1,'‹','Bulan sebelumnya')}<button type="button" data-f="bulan" data-v="${ym}" title="Pilih sebulan penuh" ${F.satuan==='minggu'||ym+'-01'>maks?'disabled':''}><b>${BLP[m-1]}</b></button>${nav(1,'›','Bulan berikutnya',mentok)}
  ${nav(-12,'‹','Tahun sebelumnya')}<b>${y}</b>${nav(12,'›','Tahun berikutnya',mentok)}</div>
  <div class="petak">${['Min','Sen','Sel','Rab','Kam','Jum','Sab'].map(x=>`<small>${x}</small>`).join('')}${'<span></span>'.repeat(kosong)}${hari}</div></div>`;
}
function panelFilter(){
  const bantu={hari:'Pilih tanggal awal lalu akhir (atau klik nama bulan)',bulan:'Klik tanggal mana saja untuk memilih bulannya',minggu:'Klik tanggal mana saja untuk memilih minggunya'}[F.satuan];
  const siap=p.a||p.k==='s';
  return `<div class="fsp"><div class="badan"><div class="menu-f">${F.menu.map(([k,l])=>`<button type="button" data-f="preset" data-v="${k}" class="${p.k===String(k)?'on':''}" aria-pressed="${p.k===String(k)}">${l}</button>`).join('')}<small style="padding:10px 16px">${bantu}, kemudian Terapkan filter.</small></div>${kalender()}</div><div class="kaki"><small>${p.k==='s'?NAMA.s:p.a?dmy(p.a)+' - '+(p.b?dmy(p.b):'pilih tanggal akhir'):'Pilih tanggal awal'}</small>
  <button type="button" data-f="batal">Batal</button><button type="button" class="p" data-f="terapkan" ${siap?'':'disabled'}>Terapkan filter</button></div></div>`;
}
window.pemilihBulan=maju=>pemilih(filterBulan(maju));
window.pemilihMinggu=()=>pemilih(filterMinggu());
window.pemilihLog=()=>pemilih(filterLog());
function barisFilter(tambahan=''){
  const pilihTanggal=pemilih(filterUtama()),x=F.kini(),nama=tokoTampil().find(t=>t.toko_kode===saring.toko)?.nama_toko||'Semua toko';
  return lipat('filter','Filter',`${ik('filter')}<span><b>${x.nama} · ${esc(nama)}</b><small>${teksRentang(x.dari,x.sampai)}</small></span><i class="fa-solid fa-chevron-down" aria-hidden="true"></i>`,`${pilihTanggal}
  <select data-saring="toko" aria-label="Nama toko"><option value="">Semua toko</option>${(diCek()?D.toko:tokoTampil()).map(t=>`<option value="${esc(t.toko_kode)}" ${t.toko_kode===saring.toko?'selected':''}>${esc(t.nama_toko)}</option>`).join('')}</select>${typeof tambahan==='string'?tambahan:''}`);
}
window.barisFilterCek=barisFilter;
const gambarPanel=()=>{const w=$('#fpw');if(w)w.innerHTML=terbuka?panelFilter():''};
const bulanTampil=t=>min(t||hariIni(),F.maks).slice(0,7);
document.addEventListener('click',e=>{
  if(!e.target.closest('#fp')){if(terbuka){terbuka=false;gambarPanel()}return}
  if(e.target.closest('#fpb')){terbuka=!terbuka;if(terbuka){const x=F.kini();p={ym:bulanTampil(x.sampai),a:x.dari,b:x.sampai,k:x.kunci}}return gambarPanel()}
  const t=e.target.closest('[data-f]');if(!t||t.disabled)return;const {f,v}=t.dataset;
  if(f==='batal'){terbuka=false;return gambarPanel()}
  if(f==='terapkan'){terbuka=false;gambarPanel();window.tutupLembar?.();return F.terapkan(p.a,p.b||p.a,p.k)}
  if(f==='preset'){const x=F.menu.find(m=>String(m[0])===v);p.k=v;
    [p.a,p.b]=x[2]?x[2]():[null,null];if(x[2])p.ym=bulanTampil(p.b)}
  else if(f==='nav')p.ym=min(geserBulan(p.ym,+v),F.maks.slice(0,7));
  else{
    const lanjut=p.k==='p'&&p.a&&!p.b;p.k='p';
    if(F.satuan==='bulan')[p.a,p.b]=sebulan(v.slice(0,7));
    else if(F.satuan==='minggu'){const m=mingguDari(v);p.a=m.dari;p.b=m.sampai}
    else if(f==='bulan'){p.a=v+'-01';p.b=min(KPI.akhirBulan(v),F.maks)}
    else if(!lanjut||v<p.a){p.a=v;p.b=null}
    else p.b=v;
  }
  gambarPanel();
},true);

/* All Brand & JETE hanya dari minggu rekonsiliasi yang utuh di dalam rentang */
function hitung(){
  const A=D.analitik,{dari,sampai}=D.rentang,ids=tokoPilih(),minggu=[];
  for(let b=dari.slice(0,7);b<=sampai.slice(0,7);b=KPI.geser(KPI.akhirBulan(b),1).slice(0,7))
    KPI.minggu(b).filter(m=>m.dari>=dari&&m.sampai<=sampai).forEach(m=>minggu.push({...m,b}));
  const baris=ids.map(k=>{const r=inputSales([k],dari,sampai),x={k,r,all:0,isi:0,jete:0,dasar:0,lengkap:0,iklanTutup:0};
    minggu.forEach(m=>{const cari=a=>(a||[]).find(y=>y.k===k&&y.bulan===m.b&&y.periode==='M'+m.w),a=cari(A.admin),j=cari(A.jeteMinggu);
      if(a){x.all+=a.angka;x.isi++;x.iklanTutup+=total(inputSales([k],m.dari,m.sampai),l=>l.iklan)}
      if(a&&j){x.jete+=j.angka;x.dasar+=a.angka;x.lengkap++}});
    const pakaiAdmin=minggu.filter(m=>(A.admin||[]).some(y=>y.k===k&&y.bulan===m.b&&y.periode==='M'+m.w));
    const sisaSales=r.filter(l=>!pakaiAdmin.some(m=>l.t>=m.dari&&l.t<=m.sampai));
    x.capai=x.all+total(sisaSales,omzetNet);x.ada=x.isi||r.length;
    return x});
  const s=f=>total(baris,f),r=inputSales(ids,dari,sampai),isi=s(x=>x.isi),leng=s(x=>x.lengkap),dasar=s(x=>x.dasar),jete=s(x=>x.jete),all=s(x=>x.capai),it=total(r,l=>l.iklan);
  const roas=(o,i)=>i?(o/i).toLocaleString('id-ID',{maximumFractionDigits:1}):'-';
  const hari=KPI.hari(dari,sampai),harian=hari.map(t=>{const x=r.filter(l=>l.t===t);return x.length?total(x,omzetNet):null});
  return {dari,sampai,ids,minggu,baris,r,isi,leng,dasar,jete,all,it,roas,hari,harian};
}
function dashRentang(){
  const {dari,sampai,ids,minggu,baris,r,isi,leng,dasar,jete,all,it,roas,hari,harian}=hitung();
  setTimeout(()=>batang('gr',hari.map(tgPendek),harian,jt,false,i=>dialog('Input sales '+tg(hari[i]),tabelHarian(ids,hari[i],hari[i]))));
  const kartu=[['Omzet All Brand',r.length||isi?jt(all):'-','Admin, sisanya input sales'],['Omzet JETE',leng?jt(jete):'-','Minggu yang lengkap'],['Omzet non-JETE',leng?jt(dasar-jete):'-',leng?'Dari '+jt(dasar)+' All Brand yang JETE-nya terisi':'All Brand − JETE'],['Porsi JETE',dasar?pc(jete/dasar):'-','JETE ÷ All Brand'],
    ['Total order',r.length?rb(total(r,l=>l.order)):'-','Input sales'],['Pengunjung',r.length?rb(total(r,l=>l.pengunjung)):'-','Input sales'],['Biaya iklan',r.length?jt(total(r,l=>l.iklan)):'-','Input sales'],['ROAS',roas(all,it),'Pencapaian ÷ biaya iklan']].filter(x=>!isMono()||!/JETE|Porsi/.test(x[0]));
  if(isMono())kartu[0][0]='Omzet '+esc(brandPilih||'Monobrand');
  return `<h1>Laporan Rentang Tanggal${adaMono()?' · '+esc(namaKelompok()):''}</h1><small>${tg(dari)} sampai ${tg(sampai)}</small>
  ${pilihKelompok()}${barisFilter()}${tombolLaporan()}
  <div class="g" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">${kartu.map(([l,v,k])=>`<div class="c angka" title="${k}"><small>${l}</small><b>${v}</b><small>${k}</small></div>`).join('')}</div>
  <p class="catatan">Angka admin dipakai untuk minggu yang <b>seluruh tanggalnya</b> ada di rentang; selebihnya memakai input sales. JETE hanya dari minggu utuh (${minggu.length} minggu). Order, pengunjung, dan iklan dihitung tepat sesuai tanggal.</p>
  <div class="c"><h2>Omzet bersih harian <small>(input sales)</small></h2><div class="ch"><canvas id="gr"></canvas></div></div>
  <h2 class="seksi">Per toko</h2><div class="c">${tbl(['Toko',isMono()?'Omzet':'All Brand',...(isMono()?[]:['JETE']),'Input sales','Order','Pengunjung','Biaya iklan','ROAS'],baris.map(x=>[esc(toko(x.k)),x.ada?rp(x.capai):'-',...(isMono()?[]:[x.lengkap?rp(x.jete):'-']),x.r.length?rp(total(x.r,omzetNet)):'-',x.r.length?rb(total(x.r,l=>l.order)):'-',x.r.length?rb(total(x.r,l=>l.pengunjung)):'-',x.r.length?rp(total(x.r,l=>l.iklan)):'-',roas(x.capai,total(x.r,l=>l.iklan))]))}</div>`;
}
halaman.Dashboard[1]=()=>mode==='rentang'?dashRentang():dashboard().replace(/<div class="bar saring">[\s\S]*?<\/div>/,()=>barisFilter());
const snapAsli=snapshot;
snapshot=function(){
  if(mode!=='rentang')return snapAsli();
  const h=hitung(),t=(judul,kolom,tipe,baris)=>({judul,kolom,tipe,baris}),jml_=f=>total(h.r,f);
  return tanpaJete({judul:'Laporan Rentang Tanggal',periode:tg(h.dari)+' sampai '+tg(h.sampai),filter:(adaMono()?namaKelompok()+' | ':'')+'Toko: '+(h.ids.length===1?toko(h.ids[0]):'semua'),dibuat:new Date().toLocaleString('id-ID'),nama:'Laporan_'+h.dari+'_'+h.sampai,
    grafik:[{judul:'Omzet bersih harian (input sales)',jenis:'bar',label:h.hari.map(tgPendek),seri:[['Omzet',h.harian]]}],
    tabel:[t('Ringkasan',['Angka','Nilai'],['s','x'],[['Omzet All Brand',h.r.length||h.isi?h.all:null,'rp'],['Omzet JETE',h.leng?h.jete:null,'rp'],['Omzet non-JETE',h.leng?h.dasar-h.jete:null,'rp'],['Porsi JETE',h.dasar?h.jete/h.dasar:null,'pc'],['Total order',h.r.length?jml_(l=>l.order):null,'n'],['Pengunjung',h.r.length?jml_(l=>l.pengunjung):null,'n'],['Biaya iklan',h.r.length?jml_(l=>l.iklan):null,'rp'],['ROAS',h.it?h.all/h.it:null,'x1']]),
      t('Per toko',['Toko','All Brand','JETE','Input sales','Order','Pengunjung','Biaya iklan','ROAS'],['s','rp','rp','rp','n','n','rp','x1'],h.baris.map(x=>[toko(x.k),x.ada?x.capai:null,x.lengkap?x.jete:null,x.r.length?total(x.r,omzetNet):null,x.r.length?total(x.r,l=>l.order):null,x.r.length?total(x.r,l=>l.pengunjung):null,x.r.length?total(x.r,l=>l.iklan):null,total(x.r,l=>l.iklan)?x.capai/total(x.r,l=>l.iklan):null]))]});
};

/* klik di luar popup = tertutup (dialog rincian dan menu Lainnya) */
let tekanLuar=false;
const diLuar=e=>{const d=$('#d'),k=d.getBoundingClientRect();return e.target===d&&(e.clientX<k.left||e.clientX>k.right||e.clientY<k.top||e.clientY>k.bottom)};
document.addEventListener('mousedown',e=>{tekanLuar=diLuar(e)},true);
document.addEventListener('click',e=>{if(tekanLuar&&diLuar(e))$('#d').close();tekanLuar=false;if(!e.target.closest('#h'))$('#h').classList.remove('buka')},true);

/* bulan dipakai bersama semua menu: beri tahu kalau yang terpilih belum ada datanya */
const kpiAsli=halaman.KPI[1];
halaman.KPI[1]=()=>{const kini=D.analitik.hari.slice(0,7);
  return (D.bulan>kini?`<div class="c ingat">Bulan terpilih ${namaBulan(D.bulan)} belum berjalan, jadi belum ada data. ${on(()=>gantiBulan(kini),'Tampilkan bulan ini','p')}</div>`:'')+kpiAsli()};

/* tab terakhir diingat selama tab browser masih terbuka (refresh / Ctrl+F5) */
try{const s=JSON.parse(sessionStorage.getItem('posisi'));if(s&&token){tab=s.tab;sub=s.sub;periodeR=s.periodeR}}catch(e){}
const renderDulu=render;
render=function(){renderDulu();try{sessionStorage.setItem('posisi',JSON.stringify({tab,sub,periodeR}))}catch(e){}};
})();
