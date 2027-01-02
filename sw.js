/* Jaringan dulu, cache hanya cadangan: versi baru langsung terpakai. Data API (POST) tidak pernah disimpan. */
const CACHE='laporan-v10';
const SHELL=["./", "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css", "https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js", "index.html", "manifest.webmanifest", "css/style.css", "css/mobile.css", "js/mobile.js", "js/app.js", "js/monobrand.js", "js/kelola-toko.js", "js/config.js", "js/dashboard.js", "js/export.js", "js/aturan.js", "js/halaman.js", "js/ilustrasi.js", "js/kpi.js", "js/notif.js", "js/rentang.js", "js/pwa.js", "js/push.js", "js/sandi.js", "js/cek.js", "js/setting.js", "assets/brand/favicon.svg", "assets/brand/logo-dark.svg", "assets/brand/logo-light.svg", "assets/brand/logo-symbol.svg", "assets/brand/logo.svg", "assets/fonts/Barlow-Bold.woff2", "assets/fonts/Barlow-Regular.woff2", "assets/fonts/Barlow-SemiBold.woff2", "assets/fonts/Inter_18pt-Bold.woff2", "assets/fonts/Inter_18pt-Medium.woff2", "assets/fonts/Inter_18pt-Regular.woff2", "assets/fonts/Inter_18pt-SemiBold.woff2", "assets/icons/actions/arrow-left.svg", "assets/icons/actions/calendar.svg", "assets/icons/actions/chevron-down.svg", "assets/icons/actions/download.svg", "assets/icons/actions/edit.svg", "assets/icons/actions/external-link.svg", "assets/icons/actions/filter.svg", "assets/icons/actions/search.svg", "assets/icons/actions/trash.svg", "assets/icons/actions/upload.svg", "assets/icons/business/map-pin.svg", "assets/icons/business/package.svg", "assets/icons/business/shopping-bag.svg", "assets/icons/business/target.svg", "assets/icons/business/users.svg", "assets/icons/business/wallet.svg", "assets/icons/charts/activity.svg", "assets/icons/charts/bar-chart.svg", "assets/icons/charts/pie-chart.svg", "assets/icons/charts/trending-down.svg", "assets/icons/charts/trending-up.svg", "assets/icons/navigation/clipboard.svg", "assets/icons/navigation/dashboard.svg", "assets/icons/navigation/report.svg", "assets/icons/navigation/settings.svg", "assets/icons/navigation/store.svg", "assets/icons/navigation/users.svg", "assets/icons/navigation/video.svg", "assets/icons/status/alert-circle.svg", "assets/icons/status/check-circle.svg", "assets/icons/status/clock.svg", "assets/icons/status/info.svg", "assets/icons/status/x-circle.svg", "assets/illustrations/empty-reports.svg", "assets/illustrations/empty-search.svg", "assets/illustrations/error-state.svg", "assets/illustrations/no-data.svg", "assets/illustrations/success-state.svg", "assets/images/profile/avatar-default.webp", "assets/images/profile/avatar-placeholder.svg", "assets/images/stores/store-default.svg", "assets/images/stores/store-placeholder.webp", "assets/pwa/apple-180.png", "assets/pwa/icon-192.png", "assets/pwa/icon-512.png", "assets/pwa/maskable-512.png"];
const LUAR=['cdn.jsdelivr.net','cdnjs.cloudflare.com'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(SHELL.map(u=>c.add(u)))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('laporan-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||(u.origin!==location.origin&&!LUAR.includes(u.hostname)))return;
  // halaman disimpan dengan satu nama, supaya parameter di URL (mis. kunci tautan lihat) tidak ikut tersimpan
  const kunci=r.mode==='navigate'?'index.html':r;
  // file sendiri selalu dicek ulang ke server, supaya file lama dan baru tidak tercampur setelah update
  const ambil=u.origin===location.origin?fetch(r.url,{cache:'no-cache'}):fetch(r);
  e.respondWith(ambil.then(x=>{
    if(x.ok){const salin=x.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(kunci,salin)))}
    return x;
  }).catch(async()=>(await caches.match(kunci,{ignoreSearch:u.origin===location.origin}))||Response.error()));
});

/* Push dari FCM (pesan data saja, jadi notifikasi tidak dobel) */
self.addEventListener('push',e=>{
  let d={};try{d=e.data.json().data||{}}catch(x){}
  e.waitUntil(self.registration.showNotification(d.judul||'Laporan Sales Doran',{body:d.isi||'',tag:d.tag,icon:'assets/pwa/icon-192.png',data:{ke:d.ke||''}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const ke=e.notification.data?.ke||'';
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(w=>{
    const a=w.find(c=>c.url.startsWith(self.registration.scope));
    if(a){a.postMessage({push:ke});return a.focus()}
    return clients.openWindow('./#'+ke);
  }));
});
