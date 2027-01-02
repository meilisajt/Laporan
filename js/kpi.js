/* aturan toko yang berlaku pada bulan ym */
function aturanDi(v,ym){v=v||{};const m=Object.keys(v).filter(x=>x<=ym).sort().pop();return Object.assign({video:1,flash:3,masa:1,masaVideo:1,sama:'TIDAK'},v[''],v[m])}
/* Satu-satunya sumber rumus dashboard, briefing, export, dan tautan lihat.
   Pencapaian per minggu: angka rekonsiliasi admin; bila belum diisi, input sales. */
(function(g){
const geser=(t,n)=>{const d=new Date(t+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const akhirBulan=ym=>geser(geser(ym+'-01',31).slice(0,7)+'-01',-1);
const hari=(a,b)=>{const r=[];for(let x=a;x<=b;x=geser(x,1))r.push(x);return r};
const bagi=(a,b)=>b?a/b:null;                      // null = data belum tersedia
const jml=(a,f)=>a.reduce((t,x)=>t+f(x),0);
const libur=(A,k,t)=>A.libur.some(l=>l.tanggal===t&&(l.toko_kode==='SEMUA'||l.toko_kode===k));
const kerja=(A,k,a,b)=>hari(a,b).filter(t=>!libur(A,k,t));
const minggu=ym=>[1,2,3,4].map(w=>({w,dari:ym+'-'+String(7*w-6).padStart(2,'0'),sampai:w===4?akhirBulan(ym):ym+'-'+String(7*w).padStart(2,'0')}));
const net=l=>l.kotor-l.batal;
const baris=(A,k,a,b)=>A.laporan.filter(l=>l.k===k&&l.t>=a&&l.t<=b);
/* Video & flash sale: hari kerja yang ada isiannya ÷ hari kerja yang sudah lewat (sampai kemarin) */
function capaiKpi(A,k,daftar,ym,jns){
  const per=aturanDi((A.link||{})[k],ym)[jns],m=(A.mulai||{})[k]||'',dari=m>ym+'-01'?m:ym+'-01';
  const wajib=!per||A.wajib&&A.wajib[jns]===false?[]:kerja(A,k,dari,akhirBulan(ym)),jml_={};daftar.forEach(x=>{if(x.k===k)jml_[x.t]=(jml_[x.t]||0)+(x.j===undefined?1:x.j)});
  const n=wajib.filter(t=>t<=A.hari&&jml_[t]>=per).length;
  return {n,per,dari:wajib.length,persen:bagi(n,wajib.length),capai:wajib.length>0&&n===wajib.length};
}
/* JETE dan non-JETE hanya dihitung dari minggu yang All Brand DAN JETE-nya sudah terisi */
function porsi(minggu){
  const x=minggu.filter(m=>m.admin!==null&&m.jete!==null),all=jml(x,m=>m.admin),jete=jml(x,m=>m.jete);
  return x.length?{jete,nonJete:all-jete,porsiJete:bagi(jete,all),mingguJete:x.length}
    :{jete:null,nonJete:null,porsiJete:null,mingguJete:0};
}
function toko(A,k,ym){
  const awal=ym+'-01',akhir=akhirBulan(ym);
  const tgt=A.target.find(x=>x.k===k&&x.bulan===ym)||{};
  const target=tgt.all||0,targetJete=tgt.jete||0,targetNon=target?Math.max(0,target-targetJete):0;
  const mg=minggu(ym).map(m=>{
    const a=A.admin.find(x=>x.k===k&&x.bulan===ym&&x.periode==='M'+m.w),r=baris(A,k,m.dari,m.sampai),sales=jml(r,net);
    const admin=a?a.angka:null;
    const j=(A.jeteMinggu||[]).find(x=>x.k===k&&x.bulan===ym&&x.periode==='M'+m.w),jete=j?j.angka:null;
    return {...m,admin,jete,sales,capai:admin!==null?admin:r.length?sales:null,selisih:admin===null?null:admin-sales,lapor:r.length,hariKerja:kerja(A,k,m.dari,m.sampai).length,iklan:jml(r,l=>l.iklan)};
  });
  const tutup=mg.filter(m=>m.admin!==null),isi=mg.filter(m=>m.capai!==null),omzet=isi.length?jml(isi,m=>m.capai):null;
    const sisa=target?Math.max(0,target-(omzet||0)):null;
  const sisaHari=A.hari>akhir?0:kerja(A,k,A.hari>awal?A.hari:awal,akhir).length;
  return {k,target,targetJete,targetNon,...porsi(mg),minggu:mg,omzet,persen:target&&omzet!==null?omzet/target:null,sisa,lebih:target?Math.max(0,(omzet||0)-target):0,sisaHari,
    perHari:sisa!==null&&sisaHari?Math.ceil(sisa/sisaHari):null,
    selisih:tutup.length?jml(tutup,m=>m.selisih):null,
    tutup:tutup.map(m=>m.w),video:capaiKpi(A,k,A.video,ym,'video'),flash:capaiKpi(A,k,A.flash,ym,'flash')};
}
/* posisi setelah minggu ke-w, untuk laporan mingguan */
function setelahMinggu(A,t,ym,w){
  const sd=t.minggu.slice(0,w).filter(m=>m.capai!==null),omzet=jml(sd,m=>m.capai),m=t.minggu[w-1];
  const sisa=t.target?Math.max(0,t.target-omzet):null;
  let depan=null;
  if(sisa!==null&&w<4){const x=t.minggu[w],h=kerja(A,t.k,x.dari,akhirBulan(ym)).length;depan=h?Math.ceil(sisa/h*x.hariKerja):null}
  return {persen:t.target&&sd.length?omzet/t.target:null,sisa,lebih:t.target?Math.max(0,omzet-t.target):0,depan};
}
/* w kosong = sebulan, w 1-4 = satu minggu */
function ringkas(A,ids,ym,w){
  const semua=ids.map(k=>toko(A,k,ym));
  const dari=w?minggu(ym)[w-1].dari:ym+'-01',sampai=w?minggu(ym)[w-1].sampai:akhirBulan(ym);
  const r=A.laporan.filter(l=>ids.includes(l.k)&&l.t>=dari&&l.t<=sampai);
  const tutup=semua.flatMap(t=>t.minggu.filter(m=>(!w||m.w===w)&&m.admin!==null));
  const isi=semua.flatMap(t=>t.minggu.filter(m=>(!w||m.w===w)&&m.capai!==null));
  const omzet=isi.length?jml(isi,m=>m.capai):null,iklanTutup=jml(isi,m=>m.iklan),omzetIklan=jml(isi.filter(m=>m.iklan>0),m=>m.capai);
  return {...porsi(tutup),target:jml(semua,t=>t.target),targetJete:jml(semua,t=>t.targetJete),targetNon:jml(semua,t=>t.targetNon),
    mingguTutup:tutup.length,toko:semua,dari,sampai,omzet,order:r.length?jml(r,l=>l.order):null,pengunjung:r.length?jml(r,l=>l.pengunjung):null,iklan:r.length?jml(r,l=>l.iklan):null,
    roas:omzet===null?null:bagi(omzetIklan,iklanTutup),iklanTutup,
    perMinggu:[1,2,3,4].map(n=>{const x=semua.map(t=>t.minggu[n-1]).filter(m=>m.capai!==null);return {w:n,omzet:x.length?jml(x,m=>m.capai):null,toko:x.length}}),
    perHari:hari(dari,sampai).map(h=>({t:h,omzet:jml(r.filter(l=>l.t===h),net)}))};
}
/* Tren input sales: periode terpilih dibanding periode sebelumnya.
   Bulanan = bulan sebelumnya; mingguan = minggu sebelumnya (minggu 1 dibanding minggu 4 bulan lalu) */
function tren(A,ids,ym,w){
  const lalu=geser(ym+'-01',-1).slice(0,7);
  const kini=w?minggu(ym)[w-1]:{dari:ym+'-01',sampai:akhirBulan(ym)};
  const dulu=!w?{dari:lalu+'-01',sampai:akhirBulan(lalu)}:w>1?minggu(ym)[w-2]:minggu(lalu)[3];
  const r=A.laporan.filter(l=>ids.includes(l.k)),isi=t=>r.filter(l=>l.t===t);
  const seri=p=>hari(p.dari,p.sampai).map(t=>({t,omzet:t>A.hari||!isi(t).length?null:jml(isi(t),net),ada:isi(t).length>0}));
  const a=seri(kini),b=seri(dulu);
  const n=Math.min(a.filter(x=>x.t<A.hari).length,b.length);   // dibandingkan sama panjang, sampai kemarin
  const total=s=>jml(s.slice(0,n),x=>x.omzet||0),x=total(a),y=total(b),ada=b.slice(0,n).some(d=>d.ada),adaKini=a.slice(0,n).some(d=>d.ada);
  return {kini,dulu,a,b,n,total:adaKini?x:null,totalLalu:ada?y:null,tumbuh:adaKini&&ada&&y?(x-y)/y:null};
}
g.KPI={geser,hari,akhirBulan,minggu,kerja,libur,toko,setelahMinggu,ringkas,tren};
})(typeof module!=='undefined'?module.exports:window);
