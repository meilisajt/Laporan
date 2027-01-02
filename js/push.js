/* Push reminder (FCM). Izin hanya diminta setelah tombol di menu ditekan. */
const FB_URL='https://www.gstatic.com/firebasejs/10.12.2/';
const FB_CFG={apiKey:'AIzaSyAWrUghdQQKpC-RwvZeWjp1IPdmeIef5IY',authDomain:'laporan-sales-doran.firebaseapp.com',projectId:'laporan-sales-doran',storageBucket:'laporan-sales-doran.firebasestorage.app',messagingSenderId:'425483759541',appId:'1:425483759541:web:acd1c2df9a91023261b3fc'};
const VAPID='BEvlYcal9o0d7YCOlr9tej-bcKMe30Vtv8KPjHzVmkNMYocIz55gP3eSqCRQxgvcJrtiPcAJSoAXT-I-ZyICOks';
const pushDidukung='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const simpananPush=()=>{try{return JSON.parse(localStorage.getItem('push'))}catch(e){return null}};
const pushAktif=()=>pushDidukung&&Notification.permission==='granted'&&simpananPush()?.u===D?.user?.username;
const muatFirebase=src=>new Promise((ok,gagal)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();gagal(Error('Gagal memuat Firebase'))};document.head.append(s)});
async function fcm(){
  if(!window.firebase?.messaging){await muatFirebase(FB_URL+'firebase-app-compat.js');await muatFirebase(FB_URL+'firebase-messaging-compat.js')}
  if(!firebase.apps.length)firebase.initializeApp(FB_CFG);
  return firebase.messaging();
}
async function daftarkanPush(){
  const t=await(await fcm()).getToken({vapidKey:VAPID,serviceWorkerRegistration:await navigator.serviceWorker.ready});
  await call('pushDaftar',{token:t,perangkat:navigator.userAgent.slice(0,150)});
  localStorage.setItem('push',JSON.stringify({t,u:D.user.username}));
}
async function lepasPush(){
  const s=simpananPush();if(!s)return;
  try{await call('pushLepas',{token:s.t})}catch(e){}
  try{await(await fcm()).deleteToken()}catch(e){}
  localStorage.removeItem('push');
}
async function togglePush(){
  try{
    if(pushAktif()){await lepasPush();return pesan('Notifikasi HP dimatikan')}
    if(Notification.permission==='denied')return alert('Notifikasi diblokir. Izinkan lewat pengaturan situs di browser, lalu coba lagi.');
    if(await Notification.requestPermission()!=='granted')return;
    await daftarkanPush();pesan('Notifikasi aktif di perangkat ini');
  }catch(e){pesan(e.message,1)}
}
/* klik notifikasi: tujuan disimpan dulu, dijalankan setelah data termuat (juga setelah login) */
let tertunda='';
function bukaPush(ke){
  if(!['lapor','rekon','target','libur'].includes(ke))return;
  tertunda=ke;if(D)jalankanPush();
}
function jalankanPush(){
  const ke=tertunda;if(!ke||!D?.user)return;tertunda='';
  if(ke==='lapor'){
    if(admin())return;
    const kurang=(D.belum_lapor||[]).filter(x=>!x.hariIni&&!x.perluPengajuan);
    tab='Laporan';render();
    if(kurang.length===1)return susulan(kurang[0]);
    if(kurang.length)dialog('Laporan belum diisi',tbl(['Tanggal','Toko',''],kurang.map(x=>[tg(x.tanggal),esc(toko(x.toko_kode)),on(()=>{$('#d').close();susulan(x)},'Isi','p')])));
    return;
  }
  const [t,s]={rekon:['Rekonsiliasi'],target:['Kelola','Target'],libur:['Kelola','Hari kerja']}[ke];
  tab=t;if(s)sub=s;render();
}
if(pushDidukung){
  navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.push)bukaPush(e.data.push)});
  /* sekali per pemuatan: perbarui token, atau lepas bila akun di perangkat ini berganti */
  let dicek=false;
  const renderSebelumPush=render;
  render=function(){
    renderSebelumPush();
    if(tertunda&&D?.user)setTimeout(jalankanPush);
    if(dicek||!D?.user)return;
    dicek=true;
    const s=simpananPush();
    if(s&&Notification.permission==='granted')(s.u===D.user.username?daftarkanPush():lepasPush()).catch(e=>console.warn('push:',e.message));
  };
  addEventListener('load',()=>{if(['#lapor','#rekon','#target','#libur'].includes(location.hash)){bukaPush(location.hash.slice(1));history.replaceState(null,'',location.pathname)}});
}
