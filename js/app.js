const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let api=URL_API||localStorage.getItem('api')||'', token=sessionStorage.getItem('t'), D, tab='Dashboard', bulan='', aksi=[], rentang={};
const rb=n=>n===null||n===''||n===undefined?'-':Number(n).toLocaleString('id-ID');
const BL='Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des'.split(' ');
const tg=s=>{const[y,m,d]=s.split('-');return +d+' '+BL[m-1]+' '+y};
const on=(f,label,cls='')=>`<button class="${cls}" data-a="${aksi.push(f)-1}">${label}</button>`;
const tbl=(h,r)=>r.length?`<div class="w"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(x=>`<tr>${x.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`:'<p><small>Belum ada data.</small></p>';
const toko=k=>(D.toko.find(t=>t.toko_kode===k)||{nama_toko:k}).nama_toko;
const link=(u,l)=>/^https?:\/\//i.test(u)?`<a href="${esc(u)}" target="_blank" rel="noopener">${l}</a>`:'-';
const admin=()=>!!D.user&&D.user.role!=='SALES';

function pesan(t,gagal){const x=document.createElement('div');x.className='toast'+(gagal?' beda':'');x.setAttribute('role','status');x.textContent=t;document.body.append(x);setTimeout(()=>x.remove(),3500)}
let sibuk=0;
async function call(a,data={}){
  if(!['data','publik','kinerja','login','log','logout','gantiPassword'].includes(a))data={...data,muat:{bulan,...rentang}};
  sibuk++;$('#load').hidden=false;document.activeElement?.blur();
  try{
    const r=await(await fetch(api,{method:'POST',body:JSON.stringify({aksi:a,token,data})})).json();
    if(!r.ok){if(/Sesi habis/.test(r.pesan))keluar();throw Error(r.pesan)}
    if(data.muat){D=r.data.data;bulan=D.bulan;pesan('Tersimpan');return r.data.hasil}
    return r.data;
  }finally{if(!--sibuk)$('#load').hidden=true}
}
async function muat(){
  try{D=await call('data',{bulan,...rentang});bulan=D.bulan;render()}
  catch(e){if(!token)return;if(D)pesan(e.message,1);else $('#m').innerHTML=`<p>${esc(e.message)}</p><button onclick="muat()">Coba lagi</button>`}
}
function keluar(){token=null;D=null;sessionStorage.clear();$('#d').close();$('#h').hidden=true;login()}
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
  $('#m').innerHTML=`<div class="c isian"><button type="button" id="batal">← Kembali</button><form><h1>${judul}</h1>${isian.map(([n,l,j='text',v='',o,opt])=>`<label class="${j==='area'?'penuh':''}">${l}${
    j==='select'?`<select name="${n}">${o.map(([k,t])=>`<option value="${esc(k)}" ${k==v?'selected':''}>${esc(t)}</option>`).join('')}</select>`
    :j==='area'?`<textarea name="${n}">${esc(v)}</textarea>`
    :`<input name="${n}" ${j==='rp'?`inputmode="numeric" data-rp value="${v===''?'':ribuan(v)}"`:`type="${j}" value="${esc(v)}"`} ${opt?'':'required'}>`}</label>`).join('')}
  <p id="x" class="penuh"></p><button class="p">Simpan</button></form></div>`;
  scrollTo(0,0);
  $('#batal').onclick=()=>render();
  $('#m form').onsubmit=async e=>{e.preventDefault();const v={...tetap,...Object.fromEntries(new FormData(e.target))};
    if(v.setuju)v.setuju=v.setuju==='ya';
    try{await call(a,v);if(a==='gantiPassword')keluar();else render()}catch(x){if($('#x'))$('#x').textContent=x.message}};
}
document.addEventListener('input',e=>{if(e.target.dataset.rp!==undefined)e.target.value=ribuan(e.target.value)});
document.addEventListener('paste',e=>{if(e.target.dataset.rp===undefined)return;e.preventDefault();
  e.target.value=ribuan(e.clipboardData.getData('text').replace(/rp\.?|idr|\s/gi,'').replace(/,-$/,'').replace(/[.,]\d{1,2}$/,''))});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)aksi[b.dataset.a]()});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('td[data-a],div[data-a]'))aksi[e.target.dataset.a]()});

const opsiToko=()=>D.toko.map(t=>[t.toko_kode,t.nama_toko]);
function lapor(k,t){
  const l=[...D.laporan,...(D.laporan_bulan||[])].find(x=>x.toko_kode===k&&x.tanggal_data===t)||{};
  const f=(n,label,j,opt)=>[n,label,j,l[n]??'',null,opt];
  form('Laporan harian',[['toko_kode','Toko','select',k,opsiToko()],['tanggal_data','Tanggal data','date',t],
    f('omset_kotor','Omset kotor','rp'),f('pesanan_batal','Pesanan batal (Rp)','rp'),f('jumlah_order','Jumlah order','rp'),f('pengunjung','Pengunjung','rp'),f('biaya_iklan','Biaya iklan','rp'),
    f('link_flash_sale','Link flash sale 1','url'),f('link_flash_sale_2','Link flash sale 2','url'),f('link_flash_sale_3','Link flash sale 3','url'),f('kendala','Kendala','area',1),f('butuh_bantuan','Butuh bantuan?','area',1),f('produk_habis','Produk habis','area',1)],'kirimLaporan');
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
