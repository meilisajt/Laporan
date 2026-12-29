/* Satu-satunya sumber rumus KPI (dipakai dashboard; nanti presentasi dan export) */
(function(g){
const geser=(t,n)=>{const d=new Date(t+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const akhirBulan=ym=>geser(geser(ym+'-01',31).slice(0,7)+'-01',-1);
const hari=(a,b)=>{const r=[];for(let x=a;x<=b;x=geser(x,1))r.push(x);return r};
const bagi=(a,b)=>b?a/b:null;               // null = data belum tersedia
const libur=(A,k,t)=>A.libur.some(l=>l.tanggal===t&&(l.toko_kode==='SEMUA'||l.toko_kode===k));
const kerja=(A,k,a,b)=>hari(a,b).filter(t=>!libur(A,k,t));
const baris=(A,k,a,b,s)=>A.laporan.filter(l=>l.k===k&&l.t>=a&&l.t<=b&&(!s||l.oleh===s));
const jml=(r,f)=>r.reduce((x,l)=>x+f(l),0), net=l=>l.kotor-l.batal;
const target=(A,k,ym)=>{const t=A.target.find(x=>x.k===k&&x.bulan===ym);return t?t.all:0};
/* gabungan: angka admin untuk minggu yang utuh dalam rentang, selain itu laporan sales */
function aktual(A,k,a,b,sales){
  if(a>b)return 0;
  let v=jml(baris(A,k,a,b,sales),net);
  if(sales)return v;
  A.admin.filter(x=>x.k===k&&x.periode!=='KOREKSI').forEach(x=>{
    const w=+x.periode[1],akhir=akhirBulan(x.bulan);
    const d=x.periode==='KOREKSI'?x.bulan+'-01':x.bulan+'-'+String(7*w-6).padStart(2,'0');
    const s=x.periode==='KOREKSI'||w===4?akhir:x.bulan+'-'+String(7*w).padStart(2,'0');
    if(d<a||s>b)return;
    v+=x.periode==='KOREKSI'?x.angka:x.angka-jml(baris(A,k,d,s),net);
  });
  return v;
}
/* target prorata; aktual hanya dihitung pada bulan yang punya target */
function capaian(A,k,a,b,sales){
  let t=0,v=0,tanpa=false;
  [...new Set(hari(a,b).map(x=>x.slice(0,7)))].forEach(ym=>{
    const d=a>ym+'-01'?a:ym+'-01',s=b<akhirBulan(ym)?b:akhirBulan(ym),penuh=target(A,k,ym);
    if(!penuh){tanpa=true;return}
    let porsi=1;
    if(sales){const r=baris(A,k,ym+'-01',akhirBulan(ym));porsi=bagi(r.filter(l=>l.oleh===sales).length,r.length)||0}
    t+=penuh*porsi*bagi(kerja(A,k,d,s).length,kerja(A,k,ym+'-01',akhirBulan(ym)).length);
    v+=aktual(A,k,d,s,sales);
  });
  return {target:t,aktual:v,tanpa};
}
function ringkas(A,f){
  const kemarin=geser(A.hari,-1),akhir=f.sampai<kemarin?f.sampai:kemarin,n=hari(f.dari,akhir).length;
  const pd=geser(f.dari,-n),ps=geser(f.dari,-1);
  const toko=f.toko.map(k=>{
    const r=baris(A,k,f.dari,f.sampai,f.sales),c=n?capaian(A,k,f.dari,akhir,f.sales):{target:0,aktual:0};
    const mulai=A.mulai[k],wajib=mulai&&!f.sales?kerja(A,k,f.dari>mulai?f.dari:mulai,akhir):[];
    const belum=wajib.filter(t=>!baris(A,k,t,t).length);
    return {k,net:aktual(A,k,f.dari,f.sampai,f.sales),kotor:jml(r,l=>l.kotor),batal:jml(r,l=>l.batal),order:jml(r,l=>l.order),pengunjung:jml(r,l=>l.pengunjung),iklan:jml(r,l=>l.iklan),
      target:c.target,aktualTarget:c.aktual,tanpa:c.tanpa,wajib:wajib.length,belum,
      kini:n?aktual(A,k,f.dari,akhir,f.sales):0,lalu:n&&baris(A,k,pd,ps,f.sales).length?aktual(A,k,pd,ps,f.sales):null};
  });
  const total={belum:toko.flatMap(x=>x.belum.map(t=>({k:x.k,t})))};
  ['net','kotor','batal','order','pengunjung','iklan','target','aktualTarget','wajib','kini'].forEach(p=>total[p]=jml(toko,x=>x[p]));
  total.lalu=toko.some(x=>x.lalu!==null)?jml(toko,x=>x.lalu||0):null;
  total.tanpa=toko.some(x=>x.tanpa);
  return {toko,total,akhir,pd,ps,n};
}
const turunan=m=>({capaian:bagi(m.aktualTarget,m.target),tumbuh:m.lalu?(m.kini-m.lalu)/m.lalu:null,aov:bagi(m.kotor,m.order),rasioIklan:bagi(m.kotor,m.iklan),
  biayaOrder:bagi(m.iklan,m.order),konversi:bagi(m.order,m.pengunjung),rasioBatal:bagi(m.batal,m.kotor),patuh:bagi(m.wajib-(m.belum?.length||0),m.wajib)});
/* target bulan berjalan. Berisiko = 3 bulan selesai berturut-turut di bawah 90% */
function bulan(A,k,ym){
  const awal=ym+'-01',akhir=akhirBulan(ym),kemarin=geser(A.hari,-1),s=akhir<kemarin?akhir:kemarin;
  const T=target(A,k,ym),v=s>=awal?aktual(A,k,awal,s):0;
  const lewat=s>=awal?kerja(A,k,awal,s).length:0,semua=kerja(A,k,awal,akhir).length,sisaHari=semua-lewat;
  const proyeksi=lewat?v/lewat*semua:null;
  let m=ym;const riwayat=[1,2,3].map(()=>{m=geser(m+'-01',-1).slice(0,7);const t=target(A,k,m);
    return t&&m<A.hari.slice(0,7)?aktual(A,k,m+'-01',akhirBulan(m))/t:null});
  const status=riwayat.every(x=>x!==null&&x<.9)?'Berisiko':!T||proyeksi===null?'Belum tersedia':proyeksi<T?'Waspada':'Aman';
  return {target:T,aktual:v,capaian:bagi(v,T),sisa:T?Math.max(T-v,0):null,perHari:T&&sisaHari?Math.max(T-v,0)/sisaHari:null,proyeksi,status,riwayatKurang:riwayat.some(x=>x===null)};
}
g.KPI={geser,hari,aktual,capaian,ringkas,turunan,bulan};
})(typeof module!=='undefined'?module.exports:window);
