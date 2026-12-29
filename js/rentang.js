/* Kalender rentang tanggal di dashboard, tab terakhir diingat, peringatan bulan tanpa data */
(function(){
const gaya=document.createElement('style');
gaya.textContent=`.kl{min-width:min(340px,80vw)}.kl .atas{display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap;margin-bottom:10px}.kl .petak{display:grid;grid-template-columns:repeat(7,1fr);row-gap:6px;text-align:center}
.kl .petak button{border:0;border-radius:0;background:none;padding:9px 0}.kl .petak button.di{background:#9fd8d8}.kl .petak button.ujung{background:#5fbfbf;font-weight:700}.kl .petak button.kini{box-shadow:inset 0 0 0 2px #9aa0ab}
.kl .petak button.a{border-radius:20px 0 0 20px}.kl .petak button.b{border-radius:0 20px 20px 0}.kl .petak button.a.b{border-radius:20px}.kl .bawah{text-align:center;margin-top:12px}.kl .ya{background:#f76b8a;color:#fff;border:0;padding:10px 28px}`;
document.head.append(gaya);

let p={};   // {ym, a, b}
function kalender(){
  const [y,m]=p.ym.split('-').map(Number),awal=p.ym+'-01',n=+KPI.akhirBulan(p.ym).slice(8),kosong=new Date(awal+'T00:00:00Z').getUTCDay();
  const opsi=(list,v)=>list.map(([k,t])=>`<option value="${k}" ${k==v?'selected':''}>${t}</option>`).join('');
  const hari=Array.from({length:n},(_,i)=>[i+1,i+1]),tgl=d=>p.ym+'-'+String(d).padStart(2,'0'),thn=+D.analitik.hari.slice(0,4);
  const pilihHari=x=>opsi([['','-'],...hari],x&&x.startsWith(p.ym)?+x.slice(8):'');
  $('#d').innerHTML=`<div class="kl"><div class="atas"><select id="kb" aria-label="Bulan">${opsi(BLP.map((t,i)=>[i+1,t]),m)}</select>
  <label>Dari <select id="k1">${pilihHari(p.a)}</select></label><label>Sampai <select id="k2">${pilihHari(p.b)}</select></label>
  <select id="ky" aria-label="Tahun">${opsi([thn-2,thn-1,thn,thn+1].map(x=>[x,x]),y)}</select></div>
  <div class="petak">${['Min','Sen','Sel','Rab','Kam','Jum','Sab'].map(h=>`<b>${h}</b>`).join('')}${'<span></span>'.repeat(kosong)}${hari.map(([d])=>{const t=tgl(d),b=p.b||p.a;
    const c=[p.a&&t>=p.a&&t<=b?(t===p.a||t===b?'ujung di':'di'):'',t===p.a?'a':'',t===b?'b':'',t===D.analitik.hari?'kini':''].join(' ');
    return `<button type="button" class="${c}" data-t="${t}">${d}</button>`}).join('')}</div>
  <p style="text-align:center"><small>${p.a?tg(p.a)+(p.b?' sampai '+tg(p.b):', pilih tanggal akhir'):'Pilih tanggal awal'}</small></p>
  <div class="bawah"><button type="button" class="ya" id="ko">Terapkan</button><br><button type="button" id="kx" style="border:0;background:none">Batal</button></div></div>`;
  const ganti=()=>{p.ym=$('#ky').value+'-'+String($('#kb').value).padStart(2,'0');kalender()};
  $('#kb').onchange=$('#ky').onchange=ganti;
  $('#k1').onchange=e=>{if(e.target.value){p.a=tgl(e.target.value);if(p.b&&p.b<p.a)p.b=null;kalender()}};
  $('#k2').onchange=e=>{if(e.target.value){const t=tgl(e.target.value);if(!p.a||t<p.a)p.a=t;p.b=t;kalender()}};
  $('#d').querySelectorAll('[data-t]').forEach(el=>el.onclick=()=>{const t=el.dataset.t;
    if(!p.a||p.b||t<p.a){p.a=t;p.b=null}else p.b=t;kalender()});
  $('#kx').onclick=()=>$('#d').close();
  $('#ko').onclick=()=>{const a=p.a,b=p.b||p.a;if(!a)return pesan('Pilih tanggal dulu',1);
    if((new Date(b)-new Date(a))/864e5>400)return pesan('Rentang maksimal 400 hari',1);
    $('#d').close();mode='rentang';rentang={dari:a,sampai:b};muat()};
}
function buka(){const ada=mode==='rentang';p={ym:(ada?rentang.dari:ymAktif()+'-01').slice(0,7),a:ada?rentang.dari:null,b:ada?rentang.sampai:null};kalender();$('#d').showModal()}

/* All Brand & JETE hanya dari minggu rekonsiliasi yang utuh di dalam rentang */
function dashRentang(){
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
  const hari=KPI.hari(dari,sampai);
  setTimeout(()=>batang('gr',hari.map(tgPendek),hari.map(t=>total(r.filter(l=>l.t===t),omzetNet)||null),jt,false,i=>dialog('Input sales '+tg(hari[i]),tabelHarian(ids,hari[i],hari[i]))));
  const kartu=[['Omzet All Brand',isi?jt(all):'-','Rekonsiliasi minggu utuh'],['Omzet JETE',leng?jt(jete):'-','Minggu yang lengkap'],['Omzet non-JETE',leng?jt(dasar-jete):'-','All Brand − JETE'],['Porsi JETE',dasar?pc(jete/dasar):'-','JETE ÷ All Brand'],
    ['Total order',rb(total(r,l=>l.order)),'Input sales'],['Pengunjung',rb(total(r,l=>l.pengunjung)),'Input sales'],['Biaya iklan',jt(total(r,l=>l.iklan)),'Input sales'],['ROAS',roas(all,it),'All Brand ÷ iklan minggu direkonsiliasi']];
  return `<h1>Laporan Rentang Tanggal</h1><small>${tg(dari)} sampai ${tg(sampai)}</small>
  <div class="bar saring">${on(()=>{mode='bulan';gantiBulan(D.bulan)},'Bulanan')}${on(()=>{mode='minggu';mingguKe=0;gantiBulan(D.bulan)},'Mingguan')}${on(buka,'<i class="fa-solid fa-calendar-days"></i> Pilih tanggal','on')}
  <select data-saring="toko" aria-label="Nama toko"><option value="">Semua toko</option>${D.toko.map(t=>`<option value="${esc(t.toko_kode)}" ${t.toko_kode===saring.toko?'selected':''}>${esc(t.nama_toko)}</option>`).join('')}</select></div>
  <div class="g" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">${kartu.map(([l,v,k])=>`<div class="c angka" title="${k}"><small>${l}</small><b>${v}</b><small>${k}</small></div>`).join('')}</div>
  <p class="catatan">All Brand dan JETE diisi per minggu, jadi hanya minggu yang <b>seluruh tanggalnya</b> ada di rentang yang dihitung (${minggu.length} minggu). Order, pengunjung, dan iklan dihitung tepat sesuai tanggal.</p>
  <div class="c"><h2>Omzet bersih harian <small>(input sales)</small></h2><div class="ch"><canvas id="gr"></canvas></div></div>
  <h2 class="seksi">Per toko</h2><div class="c">${tbl(['Toko','All Brand','JETE','Input sales','Order','Pengunjung','Biaya iklan','ROAS'],baris.map(x=>[esc(toko(x.k)),x.isi?rp(x.all):'-',x.lengkap?rp(x.jete):'-',rp(total(x.r,omzetNet)),rb(total(x.r,l=>l.order)),rb(total(x.r,l=>l.pengunjung)),rp(total(x.r,l=>l.iklan)),roas(x.all,x.iklanTutup)]))}</div>`;
}
halaman.Dashboard[1]=()=>mode==='rentang'?dashRentang():dashboard().replace('<div class="bar saring">',m=>m+on(buka,'<i class="fa-solid fa-calendar-days"></i> Pilih tanggal'));

/* bulan dipakai bersama semua menu: beri tahu kalau yang terpilih belum ada datanya */
const kpiAsli=halaman.KPI[1];
halaman.KPI[1]=()=>{const kini=D.analitik.hari.slice(0,7);
  return (D.bulan>kini?`<div class="c ingat">Bulan terpilih ${namaBulan(D.bulan)} belum berjalan, jadi belum ada data. ${on(()=>gantiBulan(kini),'Tampilkan bulan ini','p')}</div>`:'')+kpiAsli()};

/* tab terakhir diingat selama tab browser masih terbuka (refresh / Ctrl+F5) */
try{const s=JSON.parse(sessionStorage.getItem('posisi'));if(s&&token){tab=s.tab;sub=s.sub;periodeR=s.periodeR}}catch(e){}
const renderDulu=render;
render=function(){renderDulu();try{sessionStorage.setItem('posisi',JSON.stringify({tab,sub,periodeR}))}catch(e){}};
})();
