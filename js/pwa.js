/* daftar service worker dan tawaran install */
let tawaran=null;
const terpasang=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const iOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();tawaran=e});
addEventListener('appinstalled',()=>{tawaran=null});
async function pasang(){
  if(tawaran){tawaran.prompt();await tawaran.userChoice;tawaran=null;return}
  alert(iOS?'Di Safari, ketuk tombol Bagikan lalu pilih "Tambahkan ke Layar Utama".':'Buka menu browser (titik tiga) lalu pilih "Install aplikasi" atau "Tambahkan ke layar utama".');
}
