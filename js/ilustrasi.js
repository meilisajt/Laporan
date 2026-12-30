/* <il-state nama="no-data">: SVG di dalam shadow DOM, supaya class .cls-* antar file tidak bertabrakan */
(()=>{
const GERAK=`
:host{display:block;width:240px;max-width:100%;margin:0 auto}
svg{display:block;width:100%;height:auto;overflow:visible}
[id^=person]{animation:naik 5s ease-in-out infinite}
[id^=question]{animation:naik 4s ease-in-out infinite}
[id^=question]:nth-of-type(even){animation-delay:-2s}
[id^=tab],[id^=file],#folder,#binocular,#medal{animation:naik 6s ease-in-out -2s infinite}
#left_leaf,#center-leaf,#right-leaf,#plant1,#wheet-left,#wheet-right{transform-box:fill-box;transform-origin:50% 100%;animation:goyang 6s ease-in-out infinite}
#center-leaf,#wheet-right{animation-delay:-3s}
[id^=spark],[id^=exclamation],[id^=star],#drama,[id^=circle]{animation:redup 3.5s ease-in-out infinite}
#spark2,#spark4,#spark6,#spark8,#spark10,#exclamationmark2,#exclamationmark4,#exclamationmark6,#star-red,#circle2{animation-delay:-1.7s}
#conveti,#cloud-bg{animation:turun 5s ease-in-out infinite}
@keyframes naik{50%{translate:0 -2px}}
@keyframes turun{50%{translate:0 2px}}
@keyframes goyang{50%{rotate:2deg}}
@keyframes redup{50%{opacity:.5}}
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
