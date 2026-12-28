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
  ${filter()}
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
async function kirim(a,d){try{await call(a,d)}catch(e){alert(e.message)}render()}
const namaUser=n=>(D.pengguna?.find(u=>u.username===n)||{nama:n}).nama;
const atur=(k,list)=>kirim('aturSales',{toko_kode:k,sales:list});
function kelola(){
  const sales=D.pengguna.filter(u=>u.role==='SALES'&&u.aktif==='YA').sort((a,b)=>a.nama.localeCompare(b.nama));
  const lepas=(r,n)=>{if(confirm(`Hapus ${namaUser(n)} dari ${toko(r.toko_kode)}?`))atur(r.toko_kode,r.sales.filter(x=>x!==n))};
  const pilih=(r,v)=>`<select data-toko="${r.toko_kode}" data-lama="${esc(v)}"><option value="">${v?'Kosongkan':'+ Pilih sales'}</option>${sales.filter(u=>u.username===v||!r.sales.includes(u.username)).map(u=>`<option value="${esc(u.username)}" ${u.username===v?'selected':''}>${esc(u.nama)}</option>`).join('')}</select>`;
  const user=(u={})=>form(u.username?'Ubah akun':'Akun baru',[['username','Username','text',u.username||''],['nama','Nama','text',u.nama||''],['role','Role','select',u.role||'SALES',[['SALES','Sales'],['ADMIN','Admin']]],['aktif','Aktif','select',u.aktif||'YA',[['YA','Ya'],['TIDAK','Tidak']]],['password',u.username?'Password baru (kosongkan bila tetap)':'Password','password','',null,!!u.username]],'simpanUser');
  const isi={
    'Toko & Sales':()=>`<p><small>Perubahan langsung tersimpan.</small></p><div class="g">${D.ringkas.map(r=>`<div class="c"><b>${esc(toko(r.toko_kode))}</b>${r.sales.map(n=>`<div class="baris">${pilih(r,n)}${on(()=>lepas(r,n),'<i class="fa-solid fa-trash"></i> Hapus')}</div>`).join('')}<div class="baris">${pilih(r,'')}</div></div>`).join('')}</div>`,
    'Per sales':()=>panel('Jumlah toko per sales',tbl(['Sales','Jumlah toko','Toko','Laporan di periode','Omzet bersih'],sales.map(u=>{const t=D.ringkas.filter(r=>r.sales.includes(u.username)),l=D.laporan.filter(x=>x.diinput_oleh===u.username);
      return [esc(u.nama),`<b>${t.length}</b>`,t.map(r=>`<div class="baris">${esc(toko(r.toko_kode))} ${on(()=>lepas(r,u.username),'Hapus')}</div>`).join('')||'-',l.length,rb(net(l))]}))),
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
    CABUT:`melepas ${esc(kedua)} dari ${t}`,TUGASKAN:`menugaskan ${esc(kedua)} ke ${t}`,AJUKAN:'mengajukan isian susulan '+t,SETUJUI:'menyetujui pengajuan',TOLAK:'menolak pengajuan'}[l.aksi];
  if(kerja)return `${siapa} ${kerja}`;
  const apa={Laporan:'laporan',Rekonsiliasi:'koreksi mingguan',Target:'target',Pengguna:'akun',Hari_Libur:'hari libur',Toko:'data toko'}[l.sheet]||l.sheet;
  const tgl=b.tanggal_data||(b.periode?b.periode+' '+String(b.bulan).slice(0,7):'');
  const beda=Object.keys(KATA).filter(x=>x in b&&String(a[x]??'')!==String(b[x])).map(x=>`<br>${KATA[x]}: ${ab(nilai(a[x]),nilai(b[x]))}`).join('');
  return `${siapa} ${{BUAT:'mengisi',UBAH:'mengubah',HAPUS:'menghapus'}[l.aksi]||esc(l.aksi)} ${esc(apa)} ${l.sheet==='Pengguna'?esc(id):t} ${esc(tgl)}${beda}`;
}
async function muatLog(o){
  try{const r=await call('log',{offset:o});
    $('#log').innerHTML=tbl(['Waktu','Aktivitas'],r.baris.map(l=>[esc(l.waktu),cerita(l)]))+(o?on(()=>muatLog(o-50),'Lebih baru'):'')+(o+50<r.total?on(()=>muatLog(o+50),'Lebih lama'):'');
  }catch(e){$('#log').textContent=e.message}
}
function ajukan(){
  form('Buat pengajuan',[['toko_kode','Toko','select','',opsiToko()],['tanggal_data','Tanggal data yang telat','date'],['alasan','Alasan','area']],'ajukan');
}
const halaman={
  Dashboard:['chart-line',dashboard],
  Laporan:['pen-to-square',()=>`<h1>Laporan saya</h1><p>${on(()=>lapor(D.toko[0]?.toko_kode,D.toko[0]?.hari_ini),'Isi laporan','p')}</p><div class="c">${tbl(['Tanggal','Toko','Omzet kotor','Link','Diinput',''],[...D.laporan].reverse().map(l=>[tg(l.tanggal_data),esc(toko(l.toko_kode)),rb(l.omset_kotor),link(l.link_video,'Video')+' | '+link(l.link_flash_sale,'Flash sale'),esc(l.diinput_oleh+', '+l.waktu_input),on(()=>lapor(l.toko_kode,l.tanggal_data),'Ubah')]))}</div>`],
  Pengajuan:['inbox',()=>`<h1>Pengajuan</h1>${admin()?'':`<p>${on(ajukan,'Buat pengajuan','p')}</p><p><small>Untuk mengisi atau mengubah data yang sudah lewat 5 hari.</small></p>`}<div class="c">${tbl(['Tanggal','Toko','Pemohon','Alasan','Status',''],[...D.pengajuan].reverse().map(p=>[tg(p.tanggal_data),esc(toko(p.toko_kode)),esc(namaUser(p.pemohon)),esc(p.alasan),`<span class="tag">${esc(p.status)}</span>`,
    admin()&&p.status==='MENUNGGU'?on(()=>form('Putuskan pengajuan',[['setuju','Keputusan','select','ya',[['ya','Setujui'],['tidak','Tolak']]],['catatan','Catatan','area','',null,1]],'putuskanPengajuan',{id_pengajuan:p.id_pengajuan}),'Putuskan','p'):!admin()&&p.status==='DISETUJUI'?on(()=>lapor(p.toko_kode,p.tanggal_data),'Isi / ubah data','p'):'']))}</div>`],
  Link:['link',()=>{setTimeout(()=>{$('#cari').oninput=e=>document.querySelectorAll('#link tr+tr').forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(e.target.value.toLowerCase()))});
    return `<h1>Video dan flash sale</h1>${filter()}<div class="c" id="link"><input id="cari" placeholder="Cari toko atau sales">${tbl(['Tanggal','Toko','Sales','Video','Flash sale'],[...D.laporan].sort((a,b)=>b.tanggal_data.localeCompare(a.tanggal_data)).map(l=>[tg(l.tanggal_data),esc(toko(l.toko_kode)),esc(namaUser(l.diinput_oleh)),link(l.link_video,'Buka video'),link(l.link_flash_sale,'Buka flash sale')]))}</div>`}],
  Rekonsiliasi:['scale-balanced',rekonsiliasi],Kelola:['gear',kelola],
  Log:['clock-rotate-left',()=>{setTimeout(()=>muatLog(0));return '<h1>Riwayat aktivitas</h1><div class="c" id="log">Memuat…</div>'}]
};
function render(){
  aksi=[];grafik.forEach(g=>g.destroy());grafik=[];
  const tabs=admin()?['Dashboard','Pengajuan','Rekonsiliasi','Link','Kelola','Log']:['Dashboard','Laporan','Pengajuan'];
  if(!tabs.includes(tab))tab='Dashboard';
  $('#h').hidden=false;
  $('#h').innerHTML=`<b>Laporan Sales</b>${tabs.map(t=>on(()=>{tab=t;render()},`<i class="fa-solid fa-${halaman[t][0]}"></i>${t}`,t===tab?'on':'')).join('')}
  ${on(()=>form('Ganti password',[['lama','Password lama','password'],['baru','Password baru (min. 8)','password']],'gantiPassword'),'<i class="fa-solid fa-key"></i>Password','end')}${on(async()=>{try{await call('logout')}catch(e){}keluar()},'<i class="fa-solid fa-right-from-bracket"></i>Keluar')}`;
  $('#m').innerHTML=halaman[tab][1]();
  if($('#bl'))$('#bl').onchange=e=>{bulan=e.target.value;muat()};
}
document.addEventListener('change',e=>{const s=e.target.dataset;if(!s.toko)return;
  const r=D.ringkas.find(x=>x.toko_kode===s.toko);
  atur(s.toko,[...r.sales.filter(n=>n!==s.lama),e.target.value]);
});
token?muat():login();
