/* Profiluri de browser comune testelor.
   https:true = serverul de test servește prin TLS (certificat autosemnat generat la rulare, contextele ignoră eroarea de certificat). Obligatoriu pentru motoarele WebKit:
   CSP-ul aplicației are `upgrade-insecure-requests`, iar WebKit îl aplică și pe http://127.0.0.1 (Chrome și Firefox exceptează loopback; bug WebKit 250776),
   deci sw.js, fetch() și reîncărcările ar fi rescrise la https://127.0.0.1:<port> și ar cădea cu «Load failed». Forțare locală: DECUPAJ_HTTPS=1 (sau 0 = http). */
const {chromium,firefox,webkit,devices}=require('playwright');
const DESK={viewport:{width:1280,height:800}};
const CHR=['--autoplay-policy=no-user-gesture-required'];
const P={
 chromium:{b:chromium,opt:{args:CHR},ctx:DESK,offline:true},
 msedge:{b:chromium,opt:{channel:'msedge',args:CHR},ctx:DESK,offline:true},
 firefox:{b:firefox,opt:{firefoxUserPrefs:{'media.autoplay.default':0,'media.autoplay.blocking_policy':0}},ctx:DESK},
 webkit:{b:webkit,opt:{},ctx:DESK,https:true},
 iphone:{b:webkit,opt:{},ctx:devices['iPhone 13'],mobile:true,https:true},
 ipad:{b:webkit,opt:{},ctx:devices['iPad (gen 7)'],mobile:true,https:true},
 pixel:{b:chromium,opt:{args:CHR},ctx:devices['Pixel 7'],mobile:true,offline:true},
 galaxy:{b:chromium,opt:{args:CHR},ctx:devices['Galaxy S9+'],mobile:true}
};
const useHttps=cfg=>process.env.DECUPAJ_HTTPS?process.env.DECUPAJ_HTTPS==='1':!!cfg.https;
module.exports={P,useHttps};
