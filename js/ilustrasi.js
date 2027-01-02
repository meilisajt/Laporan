/* <il-state nama="no-data">: SVG di dalam shadow DOM, supaya class .cls-* antar file tidak bertabrakan */
(()=>{
/* amplitudo dalam satuan viewBox (240x180); siklus pendek supaya terlihat dalam toast 3 detik */
const GERAK=`
:host{display:block;width:240px;max-width:100%;margin:0 auto}
svg{display:block;width:100%;height:auto;overflow:visible}
[id^=person]{animation:naik 2.4s ease-in-out infinite}
[id^=question],[id^=exclamation]{transform-box:fill-box;transform-origin:center;animation:loncat 1.8s ease-in-out infinite}
[id^=question]:nth-of-type(even),[id^=exclamation]:nth-of-type(even){animation-delay:-.9s}
[id^=tab],[id^=file],#folder,#binocular,#medal{animation:naik 2.8s ease-in-out -1.4s infinite}
#left_leaf,#center-leaf,#right-leaf,#plant1,#wheet-left,#wheet-right{transform-box:fill-box;transform-origin:50% 100%;animation:goyang 2.2s ease-in-out infinite}
#center-leaf,#wheet-right{animation-delay:-1.1s}
[id^=spark],[id^=star],#drama,[id^=circle]{transform-box:fill-box;transform-origin:center;animation:kedip 1.4s ease-in-out infinite}
#spark2,#spark4,#spark6,#spark8,#spark10,#star-red,#circle2{animation-delay:-.7s}
#conveti,#cloud-bg{animation:turun 2.4s ease-in-out infinite}
@keyframes naik{50%{translate:0 -6px}}
@keyframes loncat{50%{translate:0 -8px;scale:1.12}}
@keyframes turun{50%{translate:0 6px}}
@keyframes goyang{0%,100%{rotate:-5deg}50%{rotate:5deg}}
@keyframes kedip{50%{opacity:.2;scale:.75}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;
const simpanan={};
const ambil=n=>simpanan[n]||(simpanan[n]=fetch(`assets/illustrations/${n}.svg`).then(r=>{if(!r.ok)throw 0;return r.text()}).catch(e=>{delete simpanan[n];throw e}));
customElements.define('il-state',class extends HTMLElement{
  connectedCallback(){
    if(this.shadowRoot)return;
    const akar=this.attachShadow({mode:'open'});this.setAttribute('aria-hidden','true');
    ambil(this.getAttribute('nama')).then(s=>{akar.innerHTML=s.replace(/<\?xml[^>]*>/,'')+`<style>${GERAK}</style>`}).catch(()=>this.remove());
  }
});
})();
