let grafik=[], sub='Toko & Sales';
const iso=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
function periode(p){
  const d=new Date(),y=d.getFullYear(),m=d.getMonth();
  const awal={'Hari ini':d,'Minggu ini':new Date(y,m,Math.min(22,Math.floor((d.getDate()-1)/7)*7+1)),'Bulan ini':new Date(y,m,1),'Kuartal ini':new Date(y,m-m%3,1)}[p];
  rentang={dari:iso(awal),sampai:iso(d),nama:p};muat();
}
const filter=()=>`<div class="bar">${['Hari ini','Minggu ini','Bulan ini','Kuartal ini'].map(p=>on(()=>periode(p),p,(rentang.nama||'Bulan ini')===p?'on':'')).join('')}
  <input type="date" id="r1" value="${D.rentang.dari}" aria-label="Dari"><input type="date" id="r2" value="${D.rentang.sampai}" aria-label="Sampai">${on(()=>{rentang={dari:$('#r1').value,sampai:$('#r2').value,nama:'-'};muat()},'Terapkan')}</div>`;
const net=r=>jml(r,'omset_kotor')-jml(r,'pesanan_batal');
const rp=n=>'Rp '+rb(n);
const kartu=(ikon,label,nilai,f,hint)=>`<div class="c k" title="${hint}" data-a="${aksi.push(f)-1}"><i class="fa-solid fa-${ikon}"></i><div><small>${label}</small><b>${nilai}</b></div></div>`;
function dialog(judul,isi){$('#d').innerHTML=`<h2>${judul}</h2>${isi}<button onclick="$('#d').close()">Tutup</button>`;$('#d').showModal()}
const progres=(a,b)=>`<div class="pg"><i style="width:${Math.min(100,bagi(a,b)*100)}%"></i></div><small>${rb(a)} dari ${rb(b)} (${pc(bagi(a,b))})</small>`;
const panel=(j,isi)=>`<div class="c"><h2>${j}</h2>${isi}</div>`;
function buat(id,type,labels,data,klik){
  grafik.push(new Chart($('#'+id),{type,data:{labels,datasets:[{data,label:'Omzet bersih',backgroundColor:type==='line'?'#d4000022':'#d40000',borderColor:'#d40000',fill:true,tension:.3,borderRadius:6}]},
    options:{maintainAspectRatio:false,indexAxis:type==='bar'?'y':'x',plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>rp(c.raw)}}},scales:{[type==='bar'?'x':'y']:{ticks:{callback:v=>rb(v)}}},onHover:(e,x)=>e.native.target.style.cursor=x.length?'pointer':'default',onClick:(e,x)=>{if(x.length&&klik)klik(x[0].index)}}}));
}
function dashboard(){
  const L=D.laporan,R=D.ringkas,bersih=net(L),kotor=jml(L,'omset_kotor'),order=jml(L,'jumlah_order'),{dari,sampai}=D.rentang;
  const hari=[];for(let d=new Date(dari+'T00:00');iso(d)<=sampai;d.setDate(d.getDate()+1))hari.push(iso(d));
  const bulanan=hari.length>62,kunci=bulanan?[...new Set(hari.map(h=>h.slice(0,7)))]:hari;
  const per=kunci.map(k=>L.filter(l=>l.tanggal_data.startsWith(k)));
  const toko_=R.map(r=>({...r,rows:L.filter(l=>l.toko_kode===r.toko_kode)})).map(r=>({...r,n:net(r.rows)})).sort((a,b)=>b.n-a.n);
  const belum=D.belum_lapor.filter(b=>b.tanggal>=dari&&b.tanggal<=sampai);
  setTimeout(()=>{
    buat('tren','line',kunci.map(k=>bulanan?BL[k.slice(5)-1]+' '+k.slice(0,4):tg(k)),per.map(net),i=>rinci(kunci[i],per[i]));
    buat('perToko','bar',toko_.map(r=>toko(r.toko_kode)),toko_.map(r=>r.n),i=>rinci(toko(toko_[i].toko_kode),toko_[i].rows));
  });
  const daftar=()=>dialog('Belum lapor',tbl(['Tanggal','Toko',''],belum.map(b=>[tg(b.tanggal),esc(toko(b.toko_kode)),admin()?'':on(()=>{$('#d').close();susulan(b)},b.perluPengajuan?'Ajukan':'Isi','p')])));
  const per_=(judul,f)=>()=>dialog(judul+' per toko',tbl(['Toko',judul],toko_.map(r=>[esc(toko(r.toko_kode)),f(r)])));
  const jt=jml(R,'jete'),jtt=jml(R,'target_jete');
  const baris=(r,a,b)=>`<div class="klik" title="Klik untuk rincian" data-a="${aksi.push(()=>rinci(toko(r.toko_kode),r.rows))-1}"><b>${esc(toko(r.toko_kode))}</b>${progres(a,b)}</div>`;
  return `<h1>Halo, ${esc(D.user.nama)}</h1><small>${tg(dari)} sampai ${tg(sampai)}</small>
  ${perluTindakan()?`<div class="c ingat">${admin()?perluTindakan()+' pengajuan menunggu keputusan Anda.':perluTindakan()+' pengajuan disetujui dan belum diisi.'} ${on(()=>{tab='Pengajuan';render()},'Buka','p')}</div>`:''}
  ${filter()}<h2 class="seksi">Ringkasan</h2>
  <div class="g">${kartu('sack-dollar','Omzet bersih',rp(bersih),per_('Omzet bersih',r=>rp(r.n)),'Omzet kotor dikurangi pesanan batal')}${kartu('bullseye','Capaian target',pc(bagi(bersih,jml(R,'target'))),per_('Capaian',r=>pc(bagi(r.n,r.target))),'Omzet bersih dibanding target periode')}${kartu('bag-shopping','Order',rb(order),per_('Order',r=>rb(jml(r.rows,'jumlah_order'))),'Jumlah pesanan')}${kartu('clock','Belum lapor',belum.length,daftar,'Tanggal yang belum ada laporannya')}</div>
  <div class="g">${kartu('receipt','Rata-rata per order',rp(Math.round(bagi(kotor,order))),per_('Rata-rata',r=>rp(Math.round(bagi(jml(r.rows,'omset_kotor'),jml(r.rows,'jumlah_order'))))),'Omzet kotor dibagi order')}${kartu('users','Konversi',pc(bagi(order,jml(L,'pengunjung'))),per_('Konversi',r=>pc(bagi(jml(r.rows,'jumlah_order'),jml(r.rows,'pengunjung')))),'Order dibagi pengunjung')}${kartu('bullhorn','ROAS',bagi(kotor,jml(L,'biaya_iklan')).toFixed(1),per_('ROAS',r=>bagi(jml(r.rows,'omset_kotor'),jml(r.rows,'biaya_iklan')).toFixed(1)),'Omzet kotor dibagi biaya iklan')}</div>
  <h2 class="seksi">Grafik penjualan</h2><div class="g two">${panel('Tren penjualan','<div class="ch"><canvas id="tren"></canvas></div>')}${panel('Penjualan per toko','<div class="ch"><canvas id="perToko"></canvas></div>')}</div>
  <h2 class="seksi">Pencapaian target</h2><div class="g two">${panel('All brand',progres(bersih,jml(R,'target'))+toko_.map(r=>baris(r,r.n,r.target)).join(''))}${jt?panel('JETE bulan '+BL[sampai.slice(5,7)-1],progres(jt,jtt)+toko_.filter(r=>r.jete).map(r=>baris(r,r.jete,r.target_jete)).join('')):''}</div>`;
}
let periodeR='M1';
function rekonsiliasi(){
  const w=periodeR==='KOREKSI'?0:+periodeR[1];
  setTimeout(()=>{
    const box=[...document.querySelectorAll('.rk input')];
    const hitung=()=>{let n=0;box.forEach(i=>{const v=i.value.replace(/[^\d-]/g,''),s=i.parentElement.querySelector('.sel'),ubah=v!==i.dataset.awal;n+=ubah;i.classList.toggle('ubah',ubah);
      if(!w)return;const x=v===''?null:v-i.dataset.sales;s.textContent=x===null?'Belum diisi':(Math.abs(x)<=.02*Math.abs(v)?'Cocok ':'Selisih ')+rp(x);s.className='sel '+(x===null?'':Math.abs(x)<=.02*Math.abs(v)?'ok':'beda')});
      $('#simpan').textContent=`Simpan koreksi (${n})`;$('#simpan').disabled=!n};
    box.forEach((i,k)=>{i.oninput=()=>setTimeout(hitung);
      i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();box[k+1]?.focus()}};
      i.onpaste=e=>{const t=e.clipboardData.getData('text').trim().split(/\r?\n/);if(t.length<2)return;e.preventDefault();e.stopPropagation();t.forEach((x,j)=>{if(box[k+j])box[k+j].value=ribuan(x.replace(/[.,]\d{1,2}$/,''))});hitung()}});
    $('#simpan').onclick=()=>kirim('rekonMassal',{bulan:D.bulan,periode:periodeR,isian:box.filter(i=>i.classList.contains('ubah')).map(i=>({toko_kode:i.dataset.k,angka_admin:i.value}))});
    hitung();
  });
  return `<h1>Rekonsiliasi</h1><div class="bar"><input type="month" id="bl" value="${D.bulan}">${['M1','M2','M3','M4','KOREKSI'].map(p=>on(()=>{periodeR=p;render()},p==='KOREKSI'?'Koreksi final':'Minggu '+p[1],p===periodeR?'on':'')).join('')}</div>
  <p><small>Ketik lalu tekan Enter untuk pindah toko. Satu kolom dari Excel bisa langsung ditempel.</small></p><div class="c">${D.rekap.map(r=>{const m=r.minggu[w-1],v=(w?m.admin:r.koreksi)??'';
    return `<div class="rk"><div><b>${esc(toko(r.toko_kode))}</b><br><small>${w?'Laporan sales '+rp(m.sales):'Tambah atau kurang untuk bulan ini'}</small></div><div><input data-rp data-k="${r.toko_kode}" data-awal="${v}" data-sales="${w?m.sales:0}" value="${v===''?'':ribuan(v)}" inputmode="numeric" placeholder="Koreksi admin"><span class="sel"></span></div></div>`}).join('')}</div><div class="lengket"><button id="simpan" class="p"></button></div>`;
}
async function kirim(a,d){try{await call(a,d)}catch(e){pesan(e.message,1)}render()}
const namaUser=n=>(D.pengguna?.find(u=>u.username===n)||{nama:n}).nama;
const atur=(k,list)=>kirim('aturSales',{toko_kode:k,sales:list});
function kelola(){
  const sales=D.pengguna.filter(u=>u.role==='SALES'&&u.aktif==='YA').sort((a,b)=>a.nama.localeCompare(b.nama));
  const lepas=(r,n)=>{if(confirm(`Hapus ${namaUser(n)} dari ${toko(r.toko_kode)}?`))atur(r.toko_kode,r.sales.filter(x=>x!==n))};
  const pilih=(r,v)=>`<select data-toko="${r.toko_kode}" data-lama="${esc(v)}"><option value="">${v?'Kosongkan':'+ Pilih sales'}</option>${sales.filter(u=>u.username===v||!r.sales.includes(u.username)).map(u=>`<option value="${esc(u.username)}" ${u.username===v?'selected':''}>${esc(u.nama)}</option>`).join('')}</select>`;
  const user=(u={})=>form(u.username?'Ubah akun':'Akun baru',[['username','Username','text',u.username||''],['nama','Nama','text',u.nama||''],['role','Role','select',u.role||'SALES',[['SALES','Sales'],['ADMIN','Admin']]],['aktif','Aktif','select',u.aktif||'YA',[['YA','Ya'],['TIDAK','Tidak']]],['password',u.username?'Password baru (kosongkan bila tetap)':'Password','password','',null,!!u.username]],'simpanUser');
  const isi={
    'Toko & Sales':()=>`<p><small>Perubahan langsung tersimpan.</small></p><div class="g">${D.ringkas.map(r=>`<div class="c"><b>${esc(toko(r.toko_kode))}</b>${r.sales.map(n=>`<div class="baris">${pilih(r,n)}${on(()=>lepas(r,n),'<i class="fa-solid fa-trash"></i> Hapus')}</div>`).join('')}<div class="baris">${pilih(r,'')}</div></div>`).join('')}</div>`,
    'Per sales':()=>`<div class="g">${sales.map(u=>{const t=D.ringkas.filter(r=>r.sales.includes(u.username));
      return `<div class="c"><h2>${esc(u.nama)} <span class="tag">${t.length} dari 3 toko</span></h2>${t.map(r=>`<div class="baris"><span>${esc(toko(r.toko_kode))}</span>${on(()=>lepas(r,u.username),'<i class="fa-solid fa-xmark" aria-label="Lepas"></i>')}</div>`).join('')||'<p><small>Belum memegang toko.</small></p>'}
      ${t.length<3?`<div class="baris"><select data-tambah="${esc(u.username)}"><option value="">+ Tambah toko</option>${D.ringkas.filter(r=>!t.includes(r)).map(r=>`<option value="${r.toko_kode}">${esc(toko(r.toko_kode))}</option>`).join('')}</select></div>`:''}</div>`}).join('')}</div>`,
    Akun:()=>panel('Akun',on(()=>user(),'Tambah akun','p')+tbl(['Nama','Username','Role','Aktif',''],D.pengguna.map(u=>[esc(u.nama),esc(u.username),u.role,u.aktif,on(()=>user(u),'Ubah')]))),
    Target:()=>`<div class="bar">Bulan <input type="month" id="bl" value="${D.bulan}"></div>`+panel('Target bulan '+D.bulan,tbl(['Toko','All Brand','JETE',''],D.capaian.map(c=>[esc(toko(c.toko_kode)),rb(c.target),rb(c.target_jete),on(()=>form('Target',[['target_all_brand','All Brand','rp',c.target],['target_jete','JETE','rp',c.target_jete]],'target',{toko_kode:c.toko_kode,bulan:D.bulan}),'Ubah')]))),
    'Hari libur':()=>panel('Hari libur',on(()=>form('Tambah hari libur',[['tanggal','Tanggal','date'],['toko_kode','Berlaku untuk','select','SEMUA',[['SEMUA','Semua toko'],...opsiToko()]],['keterangan','Keterangan']],'libur'),'Tambah','p')+tbl(['Tanggal','Toko','Keterangan',''],D.libur.map(l=>[tg(l.tanggal),esc(toko(l.toko_kode)),esc(l.keterangan),on(()=>kirim('libur',{...l,hapus:true}),'Hapus')])))
  };
  return `<h1>Kelola</h1><div class="bar">${Object.keys(isi).map(k=>on(()=>{sub=k;render()},k,k===sub?'on':'')).join('')}</div>${isi[sub]()}`;
}
/* log dalam kalimat biasa */
const KATA={omset_kotor:'Omzet kotor',pesanan_batal:'Pesanan batal',jumlah_order:'Order',pengunjung:'Pengunjung',biaya_iklan:'Biaya iklan',angka_admin:'Koreksi omzet',target_all_brand:'Target All Brand',target_jete:'Target JETE',link_video:'Link video',link_flash_sale:'Link flash sale',kendala:'Kendala',butuh_bantuan:'Butuh bantuan',produk_habis:'Produk habis',nama:'Nama',role:'Role',aktif:'Aktif',keterangan:'Keterangan',status:'Status'};
const urai=s=>{try{return JSON.parse(s)??''}catch(e){return ''}};
const nilai=v=>v===undefined||v===null||v===''?'kosong':typeof v==='number'?rb(v):esc(String(v).slice(0,60));
const ab=(a,b)=>`${a} <b>➜</b> ${b}`;
function cerita(l){
  const a=urai(l.sebelum)||{},b=urai(l.sesudah)||{},id=String(l.id_data),[k,kedua]=id.split(':'),t=esc(toko(b.toko_kode||a.toko_kode||k));
  const siapa=`<b>${esc(namaUser(l.username))}</b>`, orang=x=>x?.length?esc(x.map(namaUser).join(', ')):'kosong';
  if(l.aksi==='EDIT_MANUAL')return `${siapa} mengubah spreadsheet, sheet ${esc(l.sheet)} sel ${esc(id)}<br>${ab(nilai(urai(l.sebelum)),nilai(urai(l.sesudah)))}`;
  if(l.aksi==='ATUR_SALES')return `${siapa} mengubah sales ${t}<br>${ab(orang(a.sales),orang(b.sales))}`;
  const kerja={LOGIN:'masuk ke aplikasi',LOGOUT:'keluar dari aplikasi',LOGIN_GAGAL:'gagal masuk',GANTI_PASSWORD:'mengganti password',RESET_PASSWORD:'mereset password '+esc(id),DUMMY:'membuat data dummy',
    CABUT:`melepas ${esc(kedua)} dari ${t}`,TUGASKAN:`menugaskan ${esc(kedua)} ke ${t}`,AJUKAN:'mengajukan isian susulan '+t,BATAL_AJUAN:'membatalkan pengajuan '+esc(toko(a.toko_kode))+' '+esc(a.tanggal_data),SETUJUI:'menyetujui pengajuan',TOLAK:'menolak pengajuan'}[l.aksi];
  if(kerja)return `${siapa} ${kerja}`;
  const apa={Laporan:'laporan',Rekonsiliasi:'koreksi mingguan',Target:'target',Pengguna:'akun',Hari_Libur:'hari libur',Pengajuan:'pengajuan',Pengaturan:'standar KPI',Toko:'data toko'}[l.sheet]||l.sheet;
  const tgl=b.tanggal_data||(b.periode?b.periode+' '+String(b.bulan).slice(0,7):'');
  const beda=Object.keys(KATA).filter(x=>x in b&&String(a[x]??'')!==String(b[x])).map(x=>`<br>${KATA[x]}: ${ab(nilai(a[x]),nilai(b[x]))}`).join('');
  return `${siapa} ${{BUAT:'mengisi',UBAH:'mengubah',HAPUS:'menghapus'}[l.aksi]||esc(l.aksi)} ${esc(apa)} ${l.sheet==='Pengguna'?esc(id):t} ${esc(tgl)}${beda}`;
}
let cariLog={};
async function muatLog(o){
  try{const r=await call('log',{offset:o,...cariLog});
    $('#log').innerHTML=tbl(['Waktu','Aktivitas'],r.baris.map(l=>[esc(l.waktu),cerita(l)]))+(o?on(()=>muatLog(o-50),'Lebih baru'):'')+(o+50<r.total?on(()=>muatLog(o+50),'Lebih lama'):'');
  }catch(e){$('#log').textContent=e.message}
}
function halamanLog(){
  setTimeout(()=>{muatLog(0);$('#fl').onsubmit=e=>{e.preventDefault();cariLog=Object.fromEntries(new FormData(e.target));muatLog(0)}});
  return `<h1>Riwayat aktivitas</h1><form class="bar" id="fl"><input type="date" name="dari" value="${cariLog.dari||''}" aria-label="Dari tanggal"><input type="date" name="sampai" value="${cariLog.sampai||''}" aria-label="Sampai tanggal"><input name="cari" placeholder="Cari nama, toko, aksi" value="${esc(cariLog.cari||'')}"><button class="p">Cari</button></form><div class="c" id="log">Memuat…</div>`;
}
/* KPI dan peringatan link */
let K=[];
const rinciK=(p,kunci,judul)=>p[kunci].length?on(()=>dialog(judul+' '+esc(namaUser(p.username)),tbl(['Tanggal data','Toko',kunci==='pengajuan'?'Status':'Waktu unggah'],p[kunci].map(x=>[tg(x.tanggal),esc(toko(x.toko_kode)),esc(x.waktu)]))),p[kunci].length):'0';
function kinerja(judul,gambar){
  setTimeout(async()=>{try{K=await call('kinerja',{bulan:D.bulan});$('#kn').innerHTML=gambar()}catch(e){$('#kn').textContent=e.message}});
  return `<h1>${judul}</h1><div class="bar"><input type="month" id="bl" value="${D.bulan}"></div><div id="kn">Memuat…</div>`;
}
const ada=v=>v!==''&&v!==undefined;
const nilaiK=(isi,gagal)=>gagal===null?isi:`<span class="${gagal?'beda':'ok'}">${isi} ${gagal?'✗':'✓'}</span>`;
const aturKpi=()=>form('Standar KPI (kosongkan bila tidak dinilai)',[['kpi_min_capaian','Minimal capaian target (%)'],['kpi_min_omzet_harian','Minimal omzet per hari (Rp)'],['kpi_min_order_harian','Minimal order per hari'],['kpi_maks_telat','Maksimal hari telat per bulan'],['kpi_maks_pengajuan','Maksimal pengajuan per bulan'],['kpi_maks_ulang','Maksimal unggah ulang per bulan']].map(([n,l])=>[n,l,'rp',D.aturan[n],null,1]),'aturanKpi');
const kpi=()=>kinerja('KPI sales',()=>{const A=D.aturan;
  const batas=(n,k,judul,p)=>ada(A[k])?nilaiK(rinciK(p,n,judul),p[n].length>A[k]):rinciK(p,n,judul);
  const kurang=p=>{if(!ada(A.kpi_min_omzet_harian)&&!ada(A.kpi_min_order_harian))return '-';
    const x=Object.entries(p.harian).filter(([t,v])=>v.omzet<A.kpi_min_omzet_harian||v.order<A.kpi_min_order_harian);
    return x.length?on(()=>dialog('Hari di bawah minimum '+esc(namaUser(p.username)),tbl(['Tanggal','Omzet','Order'],x.sort().map(([t,v])=>[tg(t),rp(v.omzet),rb(v.order)]))),x.length):nilaiK('0',false)};
  return `<p>${on(aturKpi,'Atur standar KPI','p')}</p>`+panel('Per sales',tbl(['Sales','Target bulan ini','Realisasi','Capaian','Hari di bawah minimum','Rata-rata jam unggah','Hari telat','Pengajuan','Unggah ulang'],K.map(p=>{const m=Math.round(bagi(p.menit,p.unggah)),c=bagi(p.realisasi,p.target);
    return [esc(namaUser(p.username)),rp(p.target),rp(p.realisasi),nilaiK(pc(c),ada(A.kpi_min_capaian)?c*100<A.kpi_min_capaian:null),kurang(p),p.unggah?String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'):'-',batas('telat','kpi_maks_telat','Telat',p),batas('pengajuan','kpi_maks_pengajuan','Pengajuan',p),batas('ulang','kpi_maks_ulang','Unggah ulang',p)]})))
  +'<h2 class="seksi">Porsi laporan per toko</h2>'+panel('Target toko dibagi menurut porsi ini',tbl(['Toko','Sales'],D.ringkas.map(r=>[esc(toko(r.toko_kode)),K.flatMap(p=>p.toko.filter(t=>t.toko_kode===r.toko_kode).map(t=>({n:p.username,v:t.persen}))).sort((a,b)=>b.v-a.v).map(x=>`${esc(namaUser(x.n))} ${pc(x.v)}`).join(', ')||'-'])))});
/* pengajuan: notifikasi, kalender, ubah dan batal */
const perluTindakan=()=>D.pengajuan.filter(p=>admin()?p.status==='MENUNGGU':p.status==='DISETUJUI'&&!p.terisi&&p.pemohon===D.user.username).length;
let tokoK='';
const ubahAjuan=p=>form('Ubah pengajuan',[['tanggal_data','Tanggal data','date',p.tanggal_data],['alasan','Alasan','area',p.alasan]],'ubahAjuan',{id_pengajuan:p.id_pengajuan});
const batalAjuan=p=>{if(confirm('Batalkan pengajuan tanggal '+tg(p.tanggal_data)+'?'))kirim('batalAjuan',{id_pengajuan:p.id_pengajuan})};
function kalender(){
  if(!D.toko.length)return '<p>Anda belum memegang toko.</p>';
  const k=D.toko.some(t=>t.toko_kode===tokoK)?tokoK:D.toko[0].toko_kode,hari=D.toko.find(t=>t.toko_kode===k).hari_ini;
  const [y,m]=D.bulan.split('-').map(Number),n=new Date(y,m,0).getDate();
  const sel=Array.from({length:n},(_,i)=>{const t=D.bulan+'-'+String(i+1).padStart(2,'0');
    const p=D.pengajuan.filter(x=>x.toko_kode===k&&x.tanggal_data===t&&x.pemohon===D.user.username).pop(),isi=D.terisi.includes(k+'|'+t),lama=t<D.batas[k];
    let [c,l,f]=isi?['terisi','Terisi',()=>lapor(k,t)]:['kosong','Belum diisi',()=>lapor(k,t)];
    const ajukanIni=()=>form('Buat pengajuan '+tg(t),[['alasan','Alasan','area']],'ajukan',{toko_kode:k,tanggal_data:t});
    if(lama)f=ajukanIni;
    if(p?.status==='MENUNGGU')[c,l,f]=['tunggu','Menunggu admin',()=>ubahAjuan(p)];
    else if(p?.status==='DISETUJUI'&&!p.terisi)[c,l,f]=['setuju','Disetujui, isi sekarang',()=>lapor(k,t)];
    else if(p?.status==='DITOLAK'&&!isi)[c,l]=['tolak','Ditolak'];
    if(D.libur.some(x=>x.tanggal===t&&(x.toko_kode==='SEMUA'||x.toko_kode===k))&&!isi)[c,l]=['libur','Libur'];
    return t>hari?`<div class="tgl">${i+1}</div>`:`<button class="tgl ${c}" data-a="${aksi.push(f)-1}"><b>${i+1}</b><small>${l}</small></button>`}).join('');
  return `<div class="bar"><select id="tk">${opsiToko().map(([v,l])=>`<option value="${v}" ${v===k?'selected':''}>${esc(l)}</option>`).join('')}</select><input type="month" id="bl" value="${D.bulan}"></div><div class="kal">${sel}</div>`;
}
function halamanAjuan(){
  setTimeout(()=>{if($('#tk'))$('#tk').onchange=e=>{tokoK=e.target.value;render()}});
  const tombol=p=>{if(admin())return p.status==='MENUNGGU'?on(()=>form('Putuskan pengajuan',[['setuju','Keputusan','select','ya',[['ya','Setujui'],['tidak','Tolak']]],['catatan','Catatan','area','',null,1]],'putuskanPengajuan',{id_pengajuan:p.id_pengajuan}),'Putuskan','p'):'';
    if(p.status==='MENUNGGU')return on(()=>ubahAjuan(p),'Ubah')+' '+on(()=>batalAjuan(p),'Batalkan');
    return p.status==='DISETUJUI'&&!p.terisi?on(()=>lapor(p.toko_kode,p.tanggal_data),'Isi data','p'):''};
  const urut=[...D.pengajuan].reverse().sort((a,b)=>(b.status==='MENUNGGU')-(a.status==='MENUNGGU'));
  return `<h1>Pengajuan</h1>${admin()?'':`<p>${on(ajukan,'Buat pengajuan','p')}</p><h2 class="seksi">Kalender laporan saya</h2><div class="c">${kalender()}</div>`}<h2 class="seksi">Daftar pengajuan</h2><div class="c">${tbl(['Tanggal','Toko','Pemohon','Alasan','Diajukan','Status',''],urut.map(p=>[tg(p.tanggal_data),esc(toko(p.toko_kode)),esc(namaUser(p.pemohon)),esc(p.alasan),esc(p.waktu_ajuan),`<span class="tag">${p.status==='DISETUJUI'&&p.terisi?'SUDAH DIISI':esc(p.status)}</span>`+(p.catatan_admin?'<br><small>'+esc(p.catatan_admin)+'</small>':''),tombol(p)]))}</div>`;
}
/* cek pengajuan baru tiap 2 menit tanpa mengganggu isian */
setInterval(async()=>{if(!token||!D)return;try{const r=await(await fetch(api,{method:'POST',body:JSON.stringify({aksi:'data',token,data:{bulan,...rentang}})})).json();
  if(!r.ok)return;D.pengajuan=r.data.pengajuan;const n=perluTindakan(),b=$('#nb');if(b){b.textContent=n;b.hidden=!n}}catch(e){}},120000);
function halamanLink(){
  const atas=kinerja('Video dan flash sale',()=>{const t=K.flatMap(p=>p.ditolak.map(x=>({...x,n:p.username})));
    return panel('Peringatan link dipakai ulang',t.length?tbl(['Sales','Dicoba untuk','Sudah dipakai di','Link'],t.map(x=>[esc(namaUser(x.n)),esc(toko(x.toko_kode))+'<br>'+tg(x.tanggal),esc(toko(x.toko_lama))+'<br>'+tg(x.tanggal_lama),link(x.link,x.jenis==='VIDEO'?'Video':'Flash sale')])):'<p><small>Tidak ada percobaan memakai link lama bulan ini.</small></p>')
    +'<h2 class="seksi">Unggah ulang</h2>'+panel('Klik angka untuk melihat tanggalnya',tbl(['Sales','Jumlah'],K.map(p=>[esc(namaUser(p.username)),rinciK(p,'ulang','Unggah ulang')])))});
  setTimeout(()=>{$('#cari').oninput=e=>document.querySelectorAll('#link tr+tr').forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(e.target.value.toLowerCase()))});
  return atas+`<h2 class="seksi">Semua link</h2>${filter()}<div class="c" id="link"><input id="cari" placeholder="Cari toko atau sales">${tbl(['Tanggal','Toko','Sales','Video','Flash sale'],[...D.laporan].sort((a,b)=>b.tanggal_data.localeCompare(a.tanggal_data)).map(l=>[tg(l.tanggal_data),esc(toko(l.toko_kode)),esc(namaUser(l.diinput_oleh)),link(l.link_video,'Buka video'),link(l.link_flash_sale,'Buka flash sale')]))}</div>`;
}
const ajukan=()=>form('Buat pengajuan',[['toko_kode','Toko','select','',opsiToko()],['tanggal_data','Tanggal data yang telat','date'],['alasan','Alasan','area']],'ajukan');
const halaman={
  Dashboard:['chart-line',dashboard],
  Laporan:['pen-to-square',()=>`<h1>Laporan saya</h1><p>${on(()=>lapor(D.toko[0]?.toko_kode,D.toko[0]?.hari_ini),'Isi laporan','p')}</p><div class="c">${tbl(['Tanggal','Toko','Omzet kotor','Link','Diinput',''],[...D.laporan].reverse().map(l=>[tg(l.tanggal_data),esc(toko(l.toko_kode)),rb(l.omset_kotor),link(l.link_video,'Video')+' | '+link(l.link_flash_sale,'Flash sale'),esc(l.diinput_oleh+', '+l.waktu_input),on(()=>lapor(l.toko_kode,l.tanggal_data),'Ubah')]))}</div>`],
  Pengajuan:['inbox',halamanAjuan],
  Link:['link',halamanLink],KPI:['gauge-high',kpi],
  Rekonsiliasi:['scale-balanced',rekonsiliasi],Kelola:['gear',kelola],
  Log:['clock-rotate-left',halamanLog]
};
function render(){
  aksi=[];grafik.forEach(g=>g.destroy());grafik=[];
  const tabs=admin()?['Dashboard','Pengajuan','Rekonsiliasi','KPI','Link','Kelola','Log']:['Dashboard','Laporan','Pengajuan'];
  if(!tabs.includes(tab))tab='Dashboard';
  $('#h').hidden=false;
  $('#h').innerHTML=`<b>Laporan Sales</b>${tabs.map((t,i)=>on(()=>{tab=t;$('#h').classList.remove('buka');render()},`<i class="fa-solid fa-${halaman[t][0]}"></i>${t}${t==='Pengajuan'?`<em class="nb" id="nb" ${perluTindakan()?'':'hidden'}>${perluTindakan()}</em>`:''}`,(t===tab?'on ':'')+(i>2?'lain':''))).join('')}${on(()=>$('#h').classList.toggle('buka'),'<i class="fa-solid fa-ellipsis"></i>Lainnya','menu')}
  ${on(()=>form('Ganti password',[['lama','Password lama','password'],['baru','Password baru (min. 8)','password']],'gantiPassword'),'<i class="fa-solid fa-key"></i>Password','end lain')}${on(async()=>{try{await call('logout')}catch(e){}keluar()},'<i class="fa-solid fa-right-from-bracket"></i>Keluar','lain')}`;
  $('#m').innerHTML=halaman[tab][1]();
  if($('#bl'))$('#bl').onchange=e=>{bulan=e.target.value;muat()};
}
document.addEventListener('change',e=>{const s=e.target.dataset;
  if(s.tambah){const r=D.ringkas.find(x=>x.toko_kode===e.target.value);if(r)atur(r.toko_kode,[...r.sales,s.tambah]);return}
  if(!s.toko)return;
  const r=D.ringkas.find(x=>x.toko_kode===s.toko);
  atur(s.toko,[...r.sales.filter(n=>n!==s.lama),e.target.value]);
});
token?muat():login();
