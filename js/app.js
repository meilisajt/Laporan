const URL_API = 'https://script.google.com/macros/s/AKfycbxo4n6U04QaWn-zV3QNNxOaJarM0My54YtIlV_1_bdVJW7LiCjNNj4B733rKLDUkBsT3A/exec'; // tempel URL /exec di sini
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let api=URL_API||localStorage.getItem('api')||'', token=sessionStorage.getItem('t'), D, tab='Dashboard', bulan='', aksi=[];
const rb=n=>n===null||n===''||n===undefined?'-':Number(n).toLocaleString('id-ID');
const BL='Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des'.split(' ');
const tg=s=>{const[y,m,d]=s.split('-');return +d+' '+BL[m-1]+' '+y};
const on=(f,label,cls='')=>`<button class="${cls}" data-a="${aksi.push(f)-1}">${label}</button>`;
const tbl=(h,r)=>r.length?`<div class="w"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(x=>`<tr>${x.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`:'<p><small>Belum ada data.</small></p>';
const toko=k=>(D.toko.find(t=>t.toko_kode===k)||{nama_toko:k}).nama_toko;
const link=(u,l)=>/^https?:\/\//i.test(u)?`<a href="${esc(u)}" target="_blank" rel="noopener">${l}</a>`:'-';
const admin=()=>D.user.role!=='SALES';

async function call(a,data){
  const r=await(await fetch(api,{method:'POST',body:JSON.stringify({aksi:a,token,data})})).json();
  if(!r.ok){if(/Sesi habis/.test(r.pesan))keluar();throw Error(r.pesan)}
  return r.data;
}
async function muat(){
  $('#m').innerHTML='<p>Memuat data…</p>';
  try{D=await call('data',{bulan});bulan=D.bulan;render()}
  catch(e){if(token)$('#m').innerHTML=`<p>${esc(e.message)}</p><button onclick="muat()">Coba lagi</button>`}
}
function keluar(){token=null;sessionStorage.clear();$('#d').close();$('#h').hidden=true;login()}
function login(){
  $('#m').innerHTML=`<form id="f" style="max-width:340px;margin:10vh auto"><h2>Laporan Sales Doran</h2>
  ${api?'':'<label>URL API (/exec)<input name="api" type="url" required></label>'}
  <label>Username<input name="u" autocomplete="username" required></label><label>Password<input name="p" type="password" autocomplete="current-password" required></label><button class="p">Masuk</button><p id="e"></p></form>`;
  $('#f').onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));
    if(v.api){api=v.api;localStorage.setItem('api',api)}
    $('#e').textContent='Memeriksa…';
    try{token=(await call('login',{username:v.u,password:v.p})).token;sessionStorage.setItem('t',token);tab='Dashboard';muat()}
    catch(x){$('#e').textContent=x.message}};
}
/* isian: [nama, label, jenis, nilai, opsi/pilihan, boleh kosong] */
const ribuan=s=>{const m=String(s).trim().startsWith('-')?'-':'',n=String(s).replace(/\D/g,'');return n?m+Number(n).toLocaleString('id-ID'):m};
function form(judul,isian,a,tetap={}){
  const d=$('#d');
  d.innerHTML=`<form><h2>${judul}</h2>${isian.map(([n,l,j='text',v='',o,opt])=>`<label>${l}${
    j==='select'?`<select name="${n}">${o.map(([k,t])=>`<option value="${esc(k)}" ${k==v?'selected':''}>${esc(t)}</option>`).join('')}</select>`
    :j==='area'?`<textarea name="${n}">${esc(v)}</textarea>`
    :`<input name="${n}" ${j==='rp'?`inputmode="numeric" data-rp value="${v===''?'':ribuan(v)}"`:`type="${j}" value="${esc(v)}"`} ${opt?'':'required'}>`}</label>`).join('')}
  <p id="x"></p><button class="p">Simpan</button> <button type="button" onclick="$('#d').close()">Batal</button></form>`;
  d.querySelector('form').onsubmit=async e=>{e.preventDefault();const b=e.submitter,v={...tetap,...Object.fromEntries(new FormData(e.target))};
    if(v.angka_jete==='')delete v.angka_jete;if(v.setuju)v.setuju=v.setuju==='ya';
    b.disabled=true;$('#x').textContent='Menyimpan…';
    try{await call(a,v);d.close();if(a==='gantiPassword')keluar();else muat()}catch(x){$('#x').textContent=x.message;b.disabled=false}};
  d.showModal();
}
document.addEventListener('input',e=>{if(e.target.dataset.rp!==undefined)e.target.value=ribuan(e.target.value)});
document.addEventListener('paste',e=>{if(e.target.dataset.rp===undefined)return;e.preventDefault();
  e.target.value=ribuan(e.clipboardData.getData('text').replace(/rp\.?|idr|\s/gi,'').replace(/,-$/,'').replace(/[.,]\d{1,2}$/,''))});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)aksi[b.dataset.a]()});

const opsiToko=()=>D.toko.map(t=>[t.toko_kode,t.nama_toko]);
function lapor(k,t){
  const l=D.laporan.find(x=>x.toko_kode===k&&x.tanggal_data===t)||{};
  const f=(n,label,j,opt)=>[n,label,j,l[n]??'',null,opt];
  form('Laporan harian',[['toko_kode','Toko','select',k,opsiToko()],['tanggal_data','Tanggal data','date',t],
    f('omset_kotor','Omset kotor','rp'),f('pesanan_batal','Pesanan batal (Rp)','rp'),f('jumlah_order','Jumlah order','rp'),f('pengunjung','Pengunjung','rp'),f('biaya_iklan','Biaya iklan','rp'),
    f('link_video','Link video','url'),f('link_flash_sale','Link flash sale','url'),f('kendala','Kendala','area',1),f('butuh_bantuan','Butuh bantuan?','area',1),f('produk_habis','Produk habis','area',1)],'kirimLaporan');
}
function susulan(b){
  const ok=D.pengajuan.some(p=>p.status==='DISETUJUI'&&p.toko_kode===b.toko_kode&&p.tanggal_data===b.tanggal&&p.pemohon===D.user.username);
  if(admin()||!b.perluPengajuan||ok)return lapor(b.toko_kode,b.tanggal);
  form('Ajukan isian susulan '+tg(b.tanggal),[['alasan','Alasan','area']],'ajukan',{toko_kode:b.toko_kode,tanggal_data:b.tanggal});
}
const jml=(a,k)=>a.reduce((t,x)=>t+Number(x[k]),0), bagi=(a,b)=>b?a/b:0, pc=x=>(x*100).toFixed(1)+'%';
function rinci(judul,rows){
  $('#d').innerHTML=`<h2>${esc(judul)}</h2>${tbl(['Tanggal','Toko','Omzet bersih','Order','Penginput'],rows.map(l=>[tg(l.tanggal_data),esc(toko(l.toko_kode)),rb(l.omset_kotor-l.pesanan_batal),rb(l.jumlah_order),esc(l.diinput_oleh)]))}<button onclick="$('#d').close()">Tutup</button>`;
  $('#d').showModal();
}
const halaman={
  Dashboard(){
    const L=D.laporan,kotor=jml(L,'omset_kotor'),bersih=kotor-jml(L,'pesanan_batal'),order=jml(L,'jumlah_order');
    const kpi=[['Omzet bersih',rb(bersih)],['Capaian target',pc(bagi(jml(D.capaian,'posisi'),jml(D.capaian,'target')))],['Order',rb(order)],['AOV',rb(Math.round(bagi(kotor,order)))],['Konversi',pc(bagi(order,jml(L,'pengunjung')))],['ROAS',bagi(kotor,jml(L,'biaya_iklan')).toFixed(1)],['Rasio batal',pc(bagi(kotor-bersih,kotor))],['Belum lapor',D.belum_lapor.length]];
    const [y,m]=D.bulan.split('-'),n=new Date(y,m,0).getDate();
    const kartu=D.capaian.map(c=>{const r=L.filter(l=>l.toko_kode===c.toko_kode),p=bagi(c.posisi,c.target);
      const hari=Array.from({length:n},(_,i)=>{const t=D.bulan+'-'+String(i+1).padStart(2,'0');return `<i title="${tg(t)}" class="${r.some(l=>l.tanggal_data===t)?'y':D.belum_lapor.some(b=>b.toko_kode===c.toko_kode&&b.tanggal===t)?'n':''}"></i>`}).join('');
      return `<div class="s"><b>${esc(toko(c.toko_kode))}</b><div class="days">${hari}</div><div class="bar"><i style="width:${Math.min(100,p*100)}%"></i></div>
      <p>${rb(c.posisi)} dari ${rb(c.target)} (${pc(p)}). Perlu ${rb(c.per_hari)} per hari.</p>${on(()=>rinci(toko(c.toko_kode),r),'Rincian')}</div>`}).join('');
    const sales=[...new Set(L.map(l=>l.diinput_oleh))].map(s=>{const r=L.filter(l=>l.diinput_oleh===s);return [on(()=>rinci(s,r),esc(s)),r.length,rb(jml(r,'omset_kotor')-jml(r,'pesanan_batal'))]});
    const belum=[...D.belum_lapor].reverse().slice(0,30).map(b=>[tg(b.tanggal),esc(toko(b.toko_kode)),on(()=>susulan(b),b.perluPengajuan&&!admin()?'Ajukan / isi':'Isi','p')]);
    return `<div class="k">${kpi.map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('')}</div><h2>Belum dilaporkan</h2>${tbl(['Tanggal','Toko',''],belum)}<h2>Toko</h2>${kartu}${admin()?'<h2>Per penginput</h2>'+tbl(['Nama','Laporan','Omzet bersih'],sales):''}`;
  },
  Laporan(){
    return `<p>${on(()=>lapor(D.toko[0]?.toko_kode,D.toko[0]?.hari_ini),'Isi laporan','p')}</p>`+tbl(['Tanggal','Toko','Omzet kotor','Video','Flash sale','Diinput',''],
      [...D.laporan].sort((a,b)=>b.tanggal_data.localeCompare(a.tanggal_data)).map(l=>[tg(l.tanggal_data),esc(toko(l.toko_kode)),rb(l.omset_kotor),link(l.link_video,'Buka'),link(l.link_flash_sale,'Buka'),esc(l.diinput_oleh+', '+l.waktu_input),on(()=>lapor(l.toko_kode,l.tanggal_data),'Ubah')]));
  },
  Pengajuan(){
    return tbl(['Tanggal','Toko','Pemohon','Alasan','Status'],[...D.pengajuan].reverse().map(p=>[tg(p.tanggal_data),esc(toko(p.toko_kode)),esc(p.pemohon),esc(p.alasan),
      admin()&&p.status==='MENUNGGU'?on(()=>form('Putuskan pengajuan',[['setuju','Keputusan','select','ya',[['ya','Setujui'],['tidak','Tolak']]],['catatan','Catatan','area','',null,1]],'putuskanPengajuan',{id_pengajuan:p.id_pengajuan}),'Putuskan','p'):esc(p.status)]));
  },
  Rekonsiliasi(){
    const sel=(k,per,v,label)=>on(()=>form(toko(k)+', '+per,[['angka_admin','Omzet bersih admin','rp',v??'',null,1],['angka_jete','Omzet JETE','rp','',null,1]],'rekonsiliasi',{toko_kode:k,bulan:D.bulan,periode:per}),label);
    return '<p><small>Selisih = isian admin − laporan sales. Ketuk angka untuk mengisi.</small></p>'+tbl(['Toko','Minggu 1','Minggu 2','Minggu 3','Minggu 4','Koreksi','Total selisih','Status'],
      D.rekap.map(r=>[esc(toko(r.toko_kode)),...r.minggu.map(m=>sel(r.toko_kode,'M'+m.minggu,m.admin,rb(m.admin))+`<br><small>Sales ${rb(m.sales)}<br>Selisih ${rb(m.selisih)}</small>`),sel(r.toko_kode,'KOREKSI',r.koreksi,rb(r.koreksi)),rb(r.total_selisih),r.status]));
  },
  Kelola(){
    const user=(u={})=>form(u.username?'Ubah akun':'Akun baru',[['username','Username','text',u.username||''],['nama','Nama','text',u.nama||''],['role','Role','select',u.role||'SALES',[['SALES','Sales'],['ADMIN','Admin']]],['aktif','Aktif','select',u.aktif||'YA',[['YA','Ya'],['TIDAK','Tidak']]],['password',u.username?'Password baru (kosongkan bila tetap)':'Password','password','',null,!!u.username]],'simpanUser');
    const sales=D.pengguna.filter(u=>u.role==='SALES'&&u.aktif==='YA').map(u=>[u.username,u.nama]);
    return `<h2>Akun</h2>${on(()=>user(),'Tambah akun','p')}${tbl(['Username','Nama','Role','Aktif',''],D.pengguna.map(u=>[esc(u.username),esc(u.nama),u.role,u.aktif,on(()=>user(u),'Ubah')]))}
    <h2>Penugasan</h2>${on(()=>form('Tugaskan sales',[['toko_kode','Toko','select','',opsiToko()],['username','Sales','select','',sales]],'tugaskan'),'Tugaskan','p')}
    ${tbl(['Toko','Sales',''],D.penugasan.map(p=>[esc(toko(p.toko_kode)),esc(p.username),on(async()=>{try{await call('cabutTugas',p);muat()}catch(e){alert(e.message)}},'Cabut')]))}
    <h2>Toko dan target</h2>${tbl(['Toko','Zona','Target','JETE',''],D.capaian.map(c=>{const t=D.toko.find(x=>x.toko_kode===c.toko_kode);return [esc(t.nama_toko),on(()=>form('Zona waktu',[['zona_waktu','Zona','select',t.zona_waktu,[['WIB','WIB'],['WITA','WITA'],['WIT','WIT']]]],'ubahToko',{toko_kode:t.toko_kode}),t.zona_waktu),rb(c.target),rb(c.target_jete),on(()=>form('Target '+t.nama_toko,[['target_all_brand','All Brand','rp',c.target],['target_jete','JETE','rp',c.target_jete]],'target',{toko_kode:t.toko_kode,bulan:D.bulan}),'Ubah target')]}))}
    <h2>Hari libur</h2>${on(()=>form('Tambah hari libur',[['tanggal','Tanggal','date'],['toko_kode','Berlaku untuk','select','SEMUA',[['SEMUA','Semua toko'],...opsiToko()]],['keterangan','Keterangan']],'libur'),'Tambah libur','p')}
    ${tbl(['Tanggal','Toko','Keterangan',''],D.libur.map(l=>[tg(l.tanggal),esc(toko(l.toko_kode)),esc(l.keterangan),on(async()=>{try{await call('libur',{...l,hapus:true});muat()}catch(e){alert(e.message)}},'Hapus')]))}`;
  },
  Log(){
    setTimeout(()=>muatLog(0));return '<div id="log">Memuat log…</div>';
  }
};
async function muatLog(o){
  try{const r=await call('log',{offset:o});
    $('#log').innerHTML=tbl(['Waktu','Pengguna','Aksi','Data','Sebelum','Sesudah'],r.baris.map(l=>[esc(l.waktu),esc(l.username),esc(l.aksi),esc(l.sheet+' '+l.id_data),...[l.sebelum,l.sesudah].map(v=>v?`<details><summary>Lihat</summary><div style="white-space:normal;min-width:220px">${esc(v)}</div></details>`:'-')]))
    +(o?on(()=>muatLog(o-50),'Lebih baru'):'')+(o+50<r.total?on(()=>muatLog(o+50),'Lebih lama'):'');
  }catch(e){$('#log').textContent=e.message}
}
function render(){
  aksi=[];
  const tabs=['Dashboard','Laporan','Pengajuan',...(admin()?['Rekonsiliasi','Kelola','Log']:[])];
  if(!tabs.includes(tab))tab='Dashboard';
  $('#h').hidden=false;
  $('#h').innerHTML=`<div><b>${esc(D.user.nama)}</b><input type="month" id="bl" value="${D.bulan}" aria-label="Bulan">${on(()=>form('Ganti password',[['lama','Password lama','password'],['baru','Password baru (min. 8)','password']],'gantiPassword'),'Ganti password')}${on(async()=>{try{await call('logout')}catch(e){}keluar()},'Keluar')}</div>
  <nav>${tabs.map(t=>on(()=>{tab=t;render()},t,t===tab?'on':'')).join('')}</nav>`;
  $('#m').innerHTML=halaman[tab]();
  $('#bl').onchange=e=>{bulan=e.target.value;muat()};
}
token?muat():login();
