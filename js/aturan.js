/* Kelola: pola link dan hari kerja */
const barisPola=(n,v='')=>`<div class="bar"><input name="${n}" value="${esc(v)}" placeholder="shopee.co.id/*/video" style="flex:1"><button type="button" onclick="this.parentNode.remove()">Hapus</button></div>`;
const kirimAturan=(a,d)=>call(a,d).then(()=>{render();pesan('Tersimpan')}).catch(e=>pesan(e.message,1));
function kelolaLink(){
  const p=D.aturanLink,blok=(j,judul,n)=>`<h3>${judul}</h3><label><input type="checkbox" id="w_${j}" ${p.wajib[j]?'checked':''}> Wajib dan dinilai</label><div id="p_${j}">${p.pola[j].map(v=>barisPola(n,v)).join('')}</div><button type="button" onclick="document.getElementById('p_${j}').insertAdjacentHTML('beforeend',barisPola('${n}'))">Tambah pola</button>`;
  return panel('Link video & flash sale',`<p><small>Link harus diawali salah satu pola. Tanda * mewakili teks tanpa "/". Daftar kosong = semua link diterima.</small></p>${blok('video','Link video','pv')}${blok('flash','Link flash sale','pf')}<p>${on(()=>{const isi=n=>[...document.getElementsByName(n)].map(i=>i.value.trim()).filter(Boolean);kirimAturan('aturLink',{video:isi('pv'),flash:isi('pf'),wajibVideo:$('#w_video').checked,wajibFlash:$('#w_flash').checked})},'Simpan','p')}</p>`);
}
function kelolaHariKerja(){
  const b=D.bulan,s=D.aturanLink.hari[b],[y,m]=b.split('-').map(Number),n=new Date(y,m,0).getDate();
  const kotak=Array.from({length:n},(_,i)=>{const h=new Date(y,m-1,i+1).getDay(),c=s?s.includes(i+1):h!==0;return `<label><input type="checkbox" class="hk" value="${i+1}" ${c?'checked':''}> ${'Min Sen Sel Rab Kam Jum Sab'.split(' ')[h]} ${i+1}</label>`}).join('');
  return `<div class="bar">${window.pemilihBulan?pemilihBulan(1):''}</div>`+panel('Hari kerja '+b,`<p><small>${s?'Memakai pengaturan tersimpan.':'Otomatis: semua hari selain Minggu.'} Hari libur di bawah tetap mengurangi.</small></p><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:6px">${kotak}</div><p>${on(()=>kirimAturan('aturHari',{bulan:b,hari:[...document.querySelectorAll('.hk:checked')].map(i=>+i.value)}),'Simpan','p')} ${on(()=>kirimAturan('aturHari',{bulan:b,hari:null}),'Kembali ke otomatis')}</p>`);
}
