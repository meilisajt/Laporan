/* Perilaku khusus HP: lembar bawah (filter, ekspor, menu Lainnya), judul bar, tabel jadi kartu. */
(()=>{
let pengamatTutup;
function tutup(){
  const asal=document.activeElement?.closest('.lipat.buka')?.querySelector('.lipat-tombol');
  document.querySelectorAll('.lipat.buka').forEach(x=>{x.classList.remove('buka');x.querySelector('.lipat-tombol').setAttribute('aria-expanded','false')});
  const menuTerbuka=$('#h').classList.contains('buka');
  $('#h').classList.remove('buka');
  $('#h .menu')?.setAttribute('aria-expanded','false');
  if(menuTerbuka)$('#h .menu')?.focus();
  pengamatTutup?.destroy();pengamatTutup=null;
  asal?.focus();
}
window.tutupLembar=tutup;
/* tombol Kembali Android menutup lembar, bukan keluar dari aplikasi */
const pantauKembali=()=>{if(!window.CloseWatcher)return;pengamatTutup?.destroy();pengamatTutup=new CloseWatcher();pengamatTutup.onclose=tutup};
/* lembar "Lainnya": tombolnya dibuka-tutup oleh halaman.js, di sini status dan fokusnya disamakan */
function samakanMenu(){
  const menu=$('#h .menu'),buka=$('#h').classList.contains('buka');
  menu?.setAttribute('aria-expanded',buka);
  if(buka){$('#h .lainnya button')?.focus();pantauKembali()}
  else{menu?.focus();pengamatTutup?.destroy();pengamatTutup=null}
}
/* di window (capture) supaya jalan lebih dulu daripada listener di document */
addEventListener('click',e=>{
  const tombol=e.target.closest('.lipat-tombol');
  if(tombol){
    const k=tombol.parentNode,buka=!k.classList.contains('buka');tutup();
    if(buka){k.classList.add('buka');tombol.setAttribute('aria-expanded','true');k.querySelector('.lipat-tutup').focus();pantauKembali()}
    return;
  }
  const lembar=document.querySelector('.lipat.buka .lipat-isi');
  if(lembar){
    // ketuk area gelap hanya menutup, tidak menekan apa pun di baliknya
    if(!lembar.contains(e.target)){tutup();e.stopPropagation();e.preventDefault()}
    else if(e.target.closest('.lipat-tutup')||e.target.closest('.ekspor [data-a]'))tutup();
  }else if($('#h.buka')&&!e.target.closest('#h')){tutup();e.stopPropagation();e.preventDefault()}
  else if(e.target.closest('#h .menu'))setTimeout(samakanMenu);
},true);
addEventListener('change',e=>{if(e.target.matches('.lipat-isi>select'))tutup()},true);
addEventListener('keydown',e=>{
  if(e.key==='Escape')return tutup();
  // Tab berputar di dalam lembar yang terbuka
  const lembar=e.key==='Tab'&&(document.querySelector('.lipat.buka .lipat-isi')||$('#h.buka'));if(!lembar)return;
  const f=[...lembar.querySelectorAll('button:not(:disabled),select,input')].filter(x=>x.offsetParent||x.getClientRects().length),ujung=e.shiftKey?f[0]:f.at(-1);
  if(document.activeElement===ujung||!lembar.contains(document.activeElement)){e.preventDefault();(e.shiftKey?f.at(-1):f[0])?.focus()}
});

/* tabel 4 kolom ke atas diberi label per sel; CSS menampilkannya sebagai kartu di HP */
function kartu(){
  document.querySelectorAll('#m table:not(.ck-tabel):not([data-siap]),#d table:not(.ck-tabel):not([data-siap])').forEach(t=>{
    t.dataset.siap=1;
    const [kepala,...baris]=t.rows;if(!kepala||kepala.cells.length<4)return;
    const label=[...kepala.cells].map(c=>(c.childNodes[0]?.textContent||'').trim()),utama=label[0]==='#'?1:0;
    t.classList.add('tkartu');
    baris.forEach(r=>[...r.cells].forEach((c,i)=>{
      c.dataset.l=label[i];
      if(i<utama)c.classList.add('no');
      else if(i===utama){c.classList.add('judul');if(utama)c.dataset.no=r.cells[0].textContent}
      else if(!label[i])c.classList.add('aksi');
    }));
  });
}
new MutationObserver(kartu).observe(document.body,{childList:true,subtree:true});

const renderSebelum=render;
render=function(){
  tutup();renderSebelum();
  document.body.dataset.tab=tab;
  document.body.dataset.judul=tab;
  $('#h .menu')?.setAttribute('aria-expanded','false');
};
})();
