let grafik=[], sub='Toko & Sales';
const iso=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
function periode(p){
  const d=new Date(),y=d.getFullYear(),m=d.getMonth();
  const awal={'Hari ini':d,'Minggu ini':new Date(y,m,Math.min(22,Math.floor((d.getDate()-1)/7)*7+1)),'Bulan ini':new Date(y,m,1),'Kuartal ini':new Date(y,m-m%3,1)}[p];
  rentang={dari:iso(awal),sampai:iso(d),nama:p};muat();
}
const net=r=>jml(r,'omset_kotor')-jml(r,'pesanan_batal');
const kartu=(ikon,label,nilai,f)=>`<div class="c k" ${f?`data-a="${aksi.push(f)-1}"`:''}><i class="fa-solid fa-${ikon}"></i><div><small>${label}</small><b>${nilai}</b></div></div>`;
const progres=(a,b)=>`<div class="pg"><i style="width:${Math.min(100,bagi(a,b)*100)}%"></i></div><small>${rb(a)} dari ${rb(b)} (${pc(bagi(a,b))})</small>`;
const panel=(j,isi)=>`<div class="c"><h2>${j}</h2>${isi}</div>`;
function buat(id,type,labels,data,klik){
  grafik.push(new Chart($('#'+id),{type,data:{labels,datasets:[{data,label:'Omzet bersih',backgroundColor:type==='line'?'#d4000022':'#d40000',borderColor:'#d40000',fill:true,tension:.3,borderRadius:6}]},
    options:{maintainAspectRatio:false,indexAxis:type==='bar'?'y':'x',plugins:{legend:{display:false}},onClick:(e,x)=>{if(x.length&&klik)klik(x[0].index)}}}));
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
  const daftar=()=>{aksi.length;$('#d').innerHTML=`<h2>Belum lapor</h2>${tbl(['Tanggal','Toko',''],belum.map(b=>[tg(b.tanggal),esc(toko(b.toko_kode)),admin()?'':on(()=>{$('#d').close();susulan(b)},b.perluPengajuan?'Ajukan':'Isi','p')]))}<button onclick="$('#d').close()">Tutup</button>`;$('#d').showModal()};
  const jt=jml(R,'jete'),jtt=jml(R,'target_jete');
  return `<h1>Halo, ${esc(D.user.nama)}</h1><small>${tg(dari)} sampai ${tg(sampai)}</small>
  <div class="bar">${['Hari ini','Minggu ini','Bulan ini','Kuartal ini'].map(p=>on(()=>periode(p),p,(rentang.nama||'Bulan ini')===p?'on':'')).join('')}
  <input type="date" id="r1" value="${dari}" aria-label="Dari tanggal"><input type="date" id="r2" value="${sampai}" aria-label="Sampai tanggal">${on(()=>{rentang={dari:$('#r1').value,sampai:$('#r2').value,nama:'-'};muat()},'Terapkan')}</div>
  <div class="g">${kartu('sack-dollar','Omzet bersih',rb(bersih),()=>rinci('Semua laporan',L))}${kartu('bullseye','Capaian target',pc(bagi(bersih,jml(R,'target'))))}${kartu('bag-shopping','Order',rb(order))}${kartu('receipt','Rata-rata per order',rb(Math.round(bagi(kotor,order))))}${kartu('users','Konversi',pc(bagi(order,jml(L,'pengunjung'))))}${kartu('bullhorn','ROAS',bagi(kotor,jml(L,'biaya_iklan')).toFixed(1))}${kartu('clock','Belum lapor',belum.length,daftar)}</div>
  <div class="g two">${panel('Tren penjualan','<div class="ch"><canvas id="tren"></canvas></div>')}${panel('Penjualan per toko','<div class="ch"><canvas id="perToko"></canvas></div>')}</div>
  <div class="g two">${panel('Pencapaian target periode ini',progres(bersih,jml(R,'target'))+toko_.map(r=>`<p><b>${esc(toko(r.toko_kode))}</b></p>${progres(r.n,r.target)}`).join(''))}
  ${panel('Omzet JETE bulan '+BL[sampai.slice(5,7)-1],'<small>Dari spreadsheet, hanya tampilan.</small>'+progres(jt,jtt)+R.map(r=>`<p><b>${esc(toko(r.toko_kode))}</b></p>${progres(r.jete,r.target_jete)}`).join(''))}</div>`;
}
function rekonsiliasi(){
  const isi=(k,p,v)=>on(()=>form(esc(toko(k))+', '+p,[['angka_admin','Omzet bersih koreksi admin','rp',v??'',null,1]],'rekonsiliasi',{toko_kode:k,bulan:D.bulan,periode:p}),v===null?'Isi':rb(v));
  return `<h1>Rekonsiliasi mingguan</h1><div class="bar"><input type="month" id="bl" value="${D.bulan}"><small>Selisih = koreksi admin − laporan sales</small></div><div class="c">${tbl(['Toko','Minggu 1','Minggu 2','Minggu 3','Minggu 4','Koreksi final','Total selisih','Status'],
  D.rekap.map(r=>[esc(toko(r.toko_kode)),...r.minggu.map(m=>isi(r.toko_kode,'M'+m.minggu,m.admin)+`<br><small>Sales ${rb(m.sales)}<br>Selisih ${rb(m.selisih)}</small>`),isi(r.toko_kode,'KOREKSI',r.koreksi),rb(r.total_selisih),`<span class="tag">${r.status}</span>`]))}</div>`;
}
async function kirim(a,d){try{await call(a,d);muat()}catch(e){alert(e.message)}}
function kelola(){
  const sales=D.pengguna.filter(u=>u.role==='SALES'&&u.aktif==='YA');
  const pilih=v=>`<select class="s"><option value="">Belum ada sales</option>${sales.map(u=>`<option value="${esc(u.username)}" ${u.username===v?'selected':''}>${esc(u.nama)}</option>`).join('')}</select> `;
  const user=(u={})=>form(u.username?'Ubah akun':'Akun baru',[['username','Username','text',u.username||''],['nama','Nama','text',u.nama||''],['role','Role','select',u.role||'SALES',[['SALES','Sales'],['ADMIN','Admin']]],['aktif','Aktif','select',u.aktif||'YA',[['YA','Ya'],['TIDAK','Tidak']]],['password',u.username?'Password baru (kosongkan bila tetap)':'Password','password','',null,!!u.username]],'simpanUser');
  const isi={
    'Toko & Sales':()=>`<p><small>Pilih sales, lalu Simpan. Toko tetap ada walau belum ada sales.</small></p><div class="g">${D.ringkas.map(r=>{const id='t'+r.toko_kode;
      return `<div class="c" id="${id}"><b>${esc(toko(r.toko_kode))}</b><div class="bar">${(r.sales.length?r.sales:['']).map(pilih).join('')}</div>${on(()=>{const w=$('#'+id+' .bar');w.insertAdjacentHTML('beforeend',pilih(''))},'+ Sales lain')} ${on(()=>kirim('aturSales',{toko_kode:r.toko_kode,sales:[...document.querySelectorAll('#'+id+' .s')].map(s=>s.value)}),'Simpan','p')}</div>`}).join('')}</div>`,
    Akun:()=>panel('Akun',on(()=>user(),'Tambah akun','p')+tbl(['Nama','Username','Role','Aktif',''],D.pengguna.map(u=>[esc(u.nama),esc(u.username),u.role,u.aktif,on(()=>user(u),'Ubah')]))),
    Target:()=>panel('Target bulan '+D.bulan,tbl(['Toko','All Brand','JETE',''],D.capaian.map(c=>[esc(toko(c.toko_kode)),rb(c.target),rb(c.target_jete),on(()=>form('Target',[['target_all_brand','All Brand','rp',c.target],['target_jete','JETE','rp',c.target_jete]],'target',{toko_kode:c.toko_kode,bulan:D.bulan}),'Ubah')]))),
    'Hari libur':()=>panel('Hari libur',on(()=>form('Tambah hari libur',[['tanggal','Tanggal','date'],['toko_kode','Berlaku untuk','select','SEMUA',[['SEMUA','Semua toko'],...opsiToko()]],['keterangan','Keterangan']],'libur'),'Tambah','p')+tbl(['Tanggal','Toko','Keterangan',''],D.libur.map(l=>[tg(l.tanggal),esc(toko(l.toko_kode)),esc(l.keterangan),on(()=>kirim('libur',{...l,hapus:true}),'Hapus')])))
  };
  return `<h1>Kelola</h1><div class="bar">${Object.keys(isi).map(k=>on(()=>{sub=k;render()},k,k===sub?'on':'')).join('')}</div>${isi[sub]()}`;
}
/* log dalam kalimat biasa */
const KATA={omset_kotor:'Omzet kotor',pesanan_batal:'Pesanan batal',jumlah_order:'Order',pengunjung:'Pengunjung',biaya_iklan:'Biaya iklan',angka_admin:'Angka koreksi',target_all_brand:'Target',target_jete:'Target JETE',link_video:'Link video',link_flash_sale:'Link flash sale',nama:'Nama',role:'Role',aktif:'Aktif',zona_waktu:'Zona waktu',status:'Status'};
const urai=s=>{try{return JSON.parse(s)||{}}catch(e){return{}}};
function cerita(l){
  const a=urai(l.sebelum),b=urai(l.sesudah),id=String(l.id_data),[k,kedua]=id.split(':'),t=esc(toko(b.toko_kode||a.toko_kode||k));
  const daftar=x=>(x&&x.length?esc(x.join(', ')):'kosong');
  const teks={LOGIN:'masuk ke aplikasi',LOGOUT:'keluar',LOGIN_GAGAL:'gagal masuk',GANTI_PASSWORD:'mengganti password',RESET_PASSWORD:'mereset password '+esc(id),
    ATUR_SALES:`mengubah sales ${t}: ${daftar(a.sales)} → ${daftar(b.sales)}`,CABUT:`melepas ${esc(kedua)} dari ${t}`,TUGASKAN:`menugaskan ${esc(kedua)} ke ${t}`,
    AJUKAN:'mengajukan isian susulan '+t,SETUJUI:'menyetujui pengajuan',TOLAK:'menolak pengajuan',
    EDIT_MANUAL:`mengubah langsung di spreadsheet (sheet ${esc(l.sheet)}, sel ${esc(id)})`}[l.aksi]
    ||`${{BUAT:'menambah',UBAH:'mengubah',HAPUS:'menghapus'}[l.aksi]||esc(l.aksi)} ${esc({Laporan:'laporan',Rekonsiliasi:'koreksi',Target:'target',Pengguna:'akun',Hari_Libur:'hari libur',Toko:'data toko'}[l.sheet]||l.sheet)} ${l.sheet==='Pengguna'?esc(id):t}`;
  const beda=Object.keys(KATA).filter(x=>x in b&&x in a&&String(a[x])!==String(b[x])).map(x=>`<br><small>${KATA[x]}: ${esc(a[x])} → ${esc(b[x])}</small>`).join('');
  return `<b>${esc(l.username)}</b> ${teks}${beda}`;
}
async function muatLog(o){
  try{const r=await call('log',{offset:o});
    $('#log').innerHTML=tbl(['Waktu','Aktivitas'],r.baris.map(l=>[esc(l.waktu),cerita(l)]))+(o?on(()=>muatLog(o-50),'Lebih baru'):'')+(o+50<r.total?on(()=>muatLog(o+50),'Lebih lama'):'');
  }catch(e){$('#log').textContent=e.message}
}
const halaman={
  Dashboard:['chart-line',dashboard],
  Laporan:['pen-to-square',()=>`<h1>Laporan saya</h1><p>${on(()=>lapor(D.toko[0]?.toko_kode,D.toko[0]?.hari_ini),'Isi laporan','p')}</p><div class="c">${tbl(['Tanggal','Toko','Omzet kotor','Link','Diinput',''],[...D.laporan].reverse().map(l=>[tg(l.tanggal_data),esc(toko(l.toko_kode)),rb(l.omset_kotor),link(l.link_video,'Video')+' | '+link(l.link_flash_sale,'Flash sale'),esc(l.diinput_oleh+', '+l.waktu_input),on(()=>lapor(l.toko_kode,l.tanggal_data),'Ubah')]))}</div>`],
  Pengajuan:['inbox',()=>`<h1>Pengajuan</h1><div class="c">${tbl(['Tanggal','Toko','Pemohon','Alasan','Status'],[...D.pengajuan].reverse().map(p=>[tg(p.tanggal_data),esc(toko(p.toko_kode)),esc(p.pemohon),esc(p.alasan),
    admin()&&p.status==='MENUNGGU'?on(()=>form('Putuskan pengajuan',[['setuju','Keputusan','select','ya',[['ya','Setujui'],['tidak','Tolak']]],['catatan','Catatan','area','',null,1]],'putuskanPengajuan',{id_pengajuan:p.id_pengajuan}),'Putuskan','p'):`<span class="tag">${esc(p.status)}</span>`]))}</div>`],
  Rekonsiliasi:['scale-balanced',rekonsiliasi],Kelola:['gear',kelola],
  Log:['clock-rotate-left',()=>{setTimeout(()=>muatLog(0));return '<h1>Riwayat aktivitas</h1><div class="c" id="log">Memuat…</div>'}]
};
function render(){
  aksi=[];grafik.forEach(g=>g.destroy());grafik=[];
  const tabs=admin()?['Dashboard','Pengajuan','Rekonsiliasi','Kelola','Log']:['Dashboard','Laporan','Pengajuan'];
  if(!tabs.includes(tab))tab='Dashboard';
  $('#h').hidden=false;
  $('#h').innerHTML=`<b>Laporan Sales</b>${tabs.map(t=>on(()=>{tab=t;render()},`<i class="fa-solid fa-${halaman[t][0]}"></i>${t}`,t===tab?'on':'')).join('')}
  ${on(()=>form('Ganti password',[['lama','Password lama','password'],['baru','Password baru (min. 8)','password']],'gantiPassword'),'<i class="fa-solid fa-key"></i>Password','end')}${on(async()=>{try{await call('logout')}catch(e){}keluar()},'<i class="fa-solid fa-right-from-bracket"></i>Keluar')}`;
  $('#m').innerHTML=halaman[tab][1]();
  if($('#bl'))$('#bl').onchange=e=>{bulan=e.target.value;muat()};
}
token?muat():login();
