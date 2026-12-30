/* Kalender rentang tanggal di dashboard, tab terakhir diingat, peringatan bulan tanpa data */
(function(){
const gaya=document.createElement('style');
gaya.textContent=`#fs{position:relative;display:inline-block}#fsb{min-width:min(400px,80vw);text-align:left}#fsb b{margin-right:14px}
.fsp{position:absolute;top:calc(100% + 4px);left:0;z-index:50;background:var(--card);border:1px solid var(--line);border-radius:8px;box-shadow:0 12px 32px #0003}
.fsp .badan{display:flex}.fsp button{border:0;background:none;border-radius:4px}.fsp .kaki{display:flex;gap:10px;align-items:center;justify-content:flex-end;border-top:1px solid var(--line);padding:10px 14px}.fsp .kaki small{margin-right:auto}.fsp .kaki .p{background:#ee4d2d;color:#fff;padding:8px 16px}.fsp .menu-f{display:flex;flex-direction:column;border-right:1px solid var(--line);padding:12px 0;min-width:180px}.fsp .menu-f button{text-align:left;padding:10px 16px}.fsp .menu-f .on{color:#ee4d2d;background:none}
.fsp .bl{padding:10px 14px;width:280px}.fsp .kpl{display:flex;justify-content:space-between;align-items:center}.fsp .petak{display:grid;grid-template-columns:repeat(7,1fr);row-gap:6px;text-align:center;margin-top:8px}.fsp .petak button{padding:6px 0;border-radius:0}
.fsp .petak .di{background:#feefec}.fsp .petak .ujung{background:#ee4d2d;color:#fff;border-radius:4px}.fsp button:disabled{opacity:.3}
[data-theme=dark] .fsp .petak .di{background:#5a2a22;color:#fff}[data-theme=dark] .fsp .petak .ujung{color:#fff}
@media(max-width:760px){.fsp .badan{flex-direction:column}.fsp .kaki{flex-wrap:wrap;position:sticky;bottom:0;background:var(--card)}.fsp{width:min(300px,92vw);max-height:60vh;overflow:auto}.fsp .kanan{display:none}.fsp .menu-f{border:0}}`;
document.head.append(gaya);

let p={ym:'',a:null,b:null},terbuka=false;
const bulanIni=()=>D.analitik.hari.slice(0,7),geserBulan=(ym,n)=>{const d=new Date(ym+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,7)};
const dmy=t=>t.split('-').reverse().join('/');
const min=(a,b)=>a<b?a:b;
const diCek=()=>tab==='Link'||tab==='Cek Link';
function aktif(){
  if(diCek()){const x=rentangCek(),h=D.analitik.hari,ym=bulanIni(),m=KPI.minggu(ym).find(m=>m.dari<=h&&h<=m.sampai);
    return {...x,nama:x.sampai===h&&x.dari===ym+'-01'?'Dalam bulan ini':x.sampai===h&&x.dari===m.dari?'Minggu ini':x.sampai===h&&x.dari===geserBulan(ym,-2)+'-01'?'Dalam 3 bulan terakhir':'Pilih tanggal'}}
  if(mode==='rentang')return {...D.rentang,nama:D.rentang.dari===geserBulan(bulanIni(),-2)+'-01'&&D.rentang.sampai===D.analitik.hari?'Dalam 3 bulan terakhir':'Pilih tanggal'};
  const ym=ymAktif();
  if(mode==='minggu'){const w=mingguKe||mingguAwal(tokoPilih(),ym),m=KPI.minggu(ym)[w-1],kini=m.dari<=D.analitik.hari&&D.analitik.hari<=m.sampai;
    return {dari:m.dari,sampai:min(m.sampai,D.analitik.hari),nama:kini?'Minggu ini':'Minggu '+w}}
  return {dari:ym+'-01',sampai:ym>bulanIni()?KPI.akhirBulan(ym):min(KPI.akhirBulan(ym),D.analitik.hari),nama:ym===bulanIni()?'Dalam bulan ini':namaBulan(ym)};
}
/* satu bulan penuh atau satu minggu memakai dashboard lengkap, selain itu laporan rentang */
function pakai(a,b){
  if(diCek()){if((new Date(b)-new Date(a))/864e5>92)return pesan('Rentang maksimal 3 bulan di menu ini',1);terbuka=false;cek.r={dari:a,sampai:b};return render()}
  terbuka=false;const ym=a.slice(0,7),hari=D.analitik.hari;
  if(a===ym+'-01'&&b===min(KPI.akhirBulan(ym),hari)){mode='bulan';gantiBulan(ym);return}
  const m=KPI.minggu(ym).find(m=>m.dari===a&&b===min(m.sampai,hari));
  if(m){mode='minggu';gantiBulan(ym);mingguKe=m.w;return}
  if((new Date(b)-new Date(a))/864e5>400)return pesan('Rentang maksimal 400 hari',1);
  mode='rentang';rentang={dari:a,sampai:b};muat();
}
function preset(n){
  const h=D.analitik.hari,ym=bulanIni();
  if(diCek())return pakai(n==='m'?KPI.minggu(ym).find(x=>x.dari<=h&&h<=x.sampai).dari:(n==='b'?ym:geserBulan(ym,-2))+'-01',h);
  if(n==='m'){const x=KPI.minggu(ym).find(x=>x.dari<=h&&h<=x.sampai);terbuka=false;mode='minggu';gantiBulan(ym);mingguKe=x.w}
  else pakai((n==='b'?ym:geserBulan(ym,-2))+'-01',h);
}
function kalender(ym,kanan){
  const [y,m]=ym.split('-').map(Number),n=+KPI.akhirBulan(ym).slice(8),kosong=new Date(ym+'-01T00:00:00Z').getUTCDay(),h=D.analitik.hari;
  const nav=(v,l,mati)=>`<button type="button" data-f="nav" data-v="${v}" ${mati?'disabled':''} aria-label="Geser ${v} bulan">${l}</button>`;
  const hari=Array.from({length:n},(_,i)=>{const t=ym+'-'+String(i+1).padStart(2,'0'),b=p.b||p.a;
    return `<button type="button" data-f="tgl" data-v="${t}" class="${t===p.a||t===p.b?'ujung':p.a&&t>p.a&&t<b?'di':''}" ${t>h?'disabled':''}>${i+1}</button>`}).join('');
  return `<div class="bl ${kanan?'kanan':''}"><div class="kpl"><span>${nav(-12,'«')}${nav(-1,'‹')}</span><button type="button" data-f="bulan" data-v="${ym}" title="Pilih sebulan penuh" ${ym+'-01'>h?'disabled':''}><b>${BLP[m-1]} ${y}</b></button><span>${nav(1,'›',p.ym>=bulanIni())}${nav(12,'»',geserBulan(p.ym,12)>bulanIni())}</span></div>
  <div class="petak">${['Min','Sen','Sel','Rab','Kam','Jum','Sab'].map(x=>`<small>${x}</small>`).join('')}${'<span></span>'.repeat(kosong)}${hari}</div></div>`;
}
function panelFilter(){
  const n=aktif().nama,item=(v,l)=>`<button type="button" data-f="preset" data-v="${v}" class="${n===l?'on':''}">${l}</button>`;
  return `<div class="fsp"><div class="badan"><div class="menu-f">${item('m','Minggu ini')}${item('b','Dalam bulan ini')}${item('3','Dalam 3 bulan terakhir')}<small style="padding:10px 16px">Pilih tanggal awal lalu akhir (atau klik nama bulan), kemudian Terapkan filter.</small></div>${kalender(p.ym)}${kalender(geserBulan(p.ym,1),1)}</div><div class="kaki"><small>${p.a?dmy(p.a)+' - '+(p.b?dmy(p.b):'pilih tanggal akhir'):'Pilih tanggal awal'}</small>
  <button type="button" data-f="batal">Batal</button><button type="button" class="p" data-f="terapkan" ${p.a?'':'disabled'}>Terapkan filter</button></div></div>`;
}
function barisFilter(){
  const x=aktif();terbuka=false;
  return `<div class="bar saring"><div id="fs"><button type="button" id="fsb"><i class="fa-solid fa-calendar-days"></i> <b>${x.nama}:</b> ${dmy(x.dari)} - ${dmy(x.sampai)} <i class="fa-solid fa-chevron-down"></i></button><div id="fsw"></div></div>
  <select data-saring="toko" aria-label="Nama toko"><option value="">Semua toko</option>${D.toko.map(t=>`<option value="${esc(t.toko_kode)}" ${t.toko_kode===saring.toko?'selected':''}>${esc(t.nama_toko)}</option>`).join('')}</select></div>`;
}
window.barisFilterCek=barisFilter;
const gambarPanel=()=>{const w=$('#fsw');if(w)w.innerHTML=terbuka?panelFilter():''};
document.addEventListener('click',e=>{
  if(!e.target.closest('#fs')){if(terbuka){terbuka=false;gambarPanel()}return}
  if(e.target.closest('#fsb')){terbuka=!terbuka;if(terbuka){const x=aktif();p={ym:min(x.dari.slice(0,7),bulanIni()),a:x.dari,b:x.sampai}}return gambarPanel()}
  const t=e.target.closest('[data-f]');if(!t||t.disabled)return;const {f,v}=t.dataset;
  if(f==='preset')return preset(v);
  if(f==='batal'){terbuka=false;return gambarPanel()}
  if(f==='terapkan')return pakai(p.a,p.b||p.a);
  if(f==='bulan'){p.a=v+'-01';p.b=min(KPI.akhirBulan(v),D.analitik.hari)}
  else
  if(f==='nav')p.ym=min(geserBulan(p.ym,+v),bulanIni());
  else if(!p.a||p.b||v<p.a){p.a=v;p.b=null}
  else p.b=v;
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
    return x});
  const s=f=>total(baris,f),r=inputSales(ids,dari,sampai),isi=s(x=>x.isi),leng=s(x=>x.lengkap),dasar=s(x=>x.dasar),jete=s(x=>x.jete),all=s(x=>x.all),it=s(x=>x.iklanTutup);
  const roas=(o,i)=>i?(o/i).toLocaleString('id-ID',{maximumFractionDigits:1}):'-';
  const hari=KPI.hari(dari,sampai),harian=hari.map(t=>total(r.filter(l=>l.t===t),omzetNet)||null);
  return {dari,sampai,ids,minggu,baris,r,isi,leng,dasar,jete,all,it,roas,hari,harian};
}
function dashRentang(){
  const {dari,sampai,ids,minggu,baris,r,isi,leng,dasar,jete,all,it,roas,hari,harian}=hitung();
  setTimeout(()=>batang('gr',hari.map(tgPendek),harian,jt,false,i=>dialog('Input sales '+tg(hari[i]),tabelHarian(ids,hari[i],hari[i]))));
  const kartu=[['Omzet All Brand',isi?jt(all):'-','Rekonsiliasi minggu utuh'],['Omzet JETE',leng?jt(jete):'-','Minggu yang lengkap'],['Omzet non-JETE',leng?jt(dasar-jete):'-','All Brand − JETE'],['Porsi JETE',dasar?pc(jete/dasar):'-','JETE ÷ All Brand'],
    ['Total order',rb(total(r,l=>l.order)),'Input sales'],['Pengunjung',rb(total(r,l=>l.pengunjung)),'Input sales'],['Biaya iklan',jt(total(r,l=>l.iklan)),'Input sales'],['ROAS',roas(all,it),'All Brand ÷ iklan minggu direkonsiliasi']];
  return `<h1>Laporan Rentang Tanggal</h1><small>${tg(dari)} sampai ${tg(sampai)}</small>
  ${barisFilter()}${tombolLaporan()}
  <div class="g" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">${kartu.map(([l,v,k])=>`<div class="c angka" title="${k}"><small>${l}</small><b>${v}</b><small>${k}</small></div>`).join('')}</div>
  <p class="catatan">All Brand dan JETE diisi per minggu, jadi hanya minggu yang <b>seluruh tanggalnya</b> ada di rentang yang dihitung (${minggu.length} minggu). Order, pengunjung, dan iklan dihitung tepat sesuai tanggal.</p>
  <div class="c"><h2>Omzet bersih harian <small>(input sales)</small></h2><div class="ch"><canvas id="gr"></canvas></div></div>
  <h2 class="seksi">Per toko</h2><div class="c">${tbl(['Toko','All Brand','JETE','Input sales','Order','Pengunjung','Biaya iklan','ROAS'],baris.map(x=>[esc(toko(x.k)),x.isi?rp(x.all):'-',x.lengkap?rp(x.jete):'-',rp(total(x.r,omzetNet)),rb(total(x.r,l=>l.order)),rb(total(x.r,l=>l.pengunjung)),rp(total(x.r,l=>l.iklan)),roas(x.all,x.iklanTutup)]))}</div>`;
}
halaman.Dashboard[1]=()=>mode==='rentang'?dashRentang():dashboard().replace(/<div class="bar saring">[\s\S]*?<\/div>/,barisFilter);
const snapAsli=snapshot;
snapshot=function(){
  if(mode!=='rentang')return snapAsli();
  const h=hitung(),t=(judul,kolom,tipe,baris)=>({judul,kolom,tipe,baris}),jml_=f=>total(h.r,f);
  return {judul:'Laporan Rentang Tanggal',periode:tg(h.dari)+' sampai '+tg(h.sampai),filter:'Toko: '+(h.ids.length===1?toko(h.ids[0]):'semua'),dibuat:new Date().toLocaleString('id-ID'),nama:'Laporan_'+h.dari+'_'+h.sampai,
    grafik:[{judul:'Omzet bersih harian (input sales)',jenis:'bar',label:h.hari.map(tgPendek),seri:[['Omzet',h.harian]]}],
    tabel:[t('Ringkasan',['Angka','Nilai'],['s','x'],[['Omzet All Brand',h.isi?h.all:null,'rp'],['Omzet JETE',h.leng?h.jete:null,'rp'],['Omzet non-JETE',h.leng?h.dasar-h.jete:null,'rp'],['Porsi JETE',h.dasar?h.jete/h.dasar:null,'pc'],['Total order',jml_(l=>l.order),'n'],['Pengunjung',jml_(l=>l.pengunjung),'n'],['Biaya iklan',jml_(l=>l.iklan),'rp'],['ROAS',h.it?h.all/h.it:null,'x1']]),
      t('Per toko',['Toko','All Brand','JETE','Input sales','Order','Pengunjung','Biaya iklan'],['s','rp','rp','rp','n','n','rp'],h.baris.map(x=>[toko(x.k),x.isi?x.all:null,x.lengkap?x.jete:null,total(x.r,omzetNet),total(x.r,l=>l.order),total(x.r,l=>l.pengunjung),total(x.r,l=>l.iklan)]))]};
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
