/* Certificat TLS autosemnat, generat la rulare, fără OpenSSL și fără dependențe noi (doar `crypto` din Node).
   Folosit exclusiv de serverul de test (vezi serve.js și projects.js). Cheia EC P-256 rămâne doar în memoria procesului de test; certificatul public
   (valabil 2 zile, SAN: IP 127.0.0.1 + localhost) se scrie pe disc doar la cerere (`node serve.js --https --cert fișier.pem`, pentru simulatorul iOS). */
const crypto=require('crypto');
const len=n=>n<128?Buffer.from([n]):n<256?Buffer.from([0x81,n]):Buffer.from([0x82,n>>8,n&255]);
const der=(tag,...parts)=>{const body=Buffer.concat(parts);return Buffer.concat([Buffer.from([tag]),len(body.length),body])};
const seq=(...p)=>der(0x30,...p),set=(...p)=>der(0x31,...p);
const oid=s=>{const a=s.split('.').map(Number),b=[a[0]*40+a[1]];for(const n of a.slice(2)){const t=[n&127];let v=n>>7;while(v){t.unshift((v&127)|128);v>>=7}b.push(...t)}return der(0x06,Buffer.from(b))};
const int=buf=>{let b=Buffer.from(buf);while(b.length>1&&b[0]===0&&!(b[1]&128))b=b.subarray(1);if(b[0]&128)b=Buffer.concat([Buffer.from([0]),b]);return der(0x02,b)};
const utf8=s=>der(0x0c,Buffer.from(s,'utf8'));
const utc=d=>der(0x17,Buffer.from(d.toISOString().replace(/[-:T]/g,'').slice(2,14)+'Z','ascii'));
const bits=b=>der(0x03,Buffer.concat([Buffer.from([0]),b]));
const octet=b=>der(0x04,b);
const pem=(label,buf)=>`-----BEGIN ${label}-----\n${buf.toString('base64').match(/.{1,64}/g).join('\n')}\n-----END ${label}-----\n`;
const ECDSA_SHA256=seq(oid('1.2.840.10045.4.3.2')); // AlgorithmIdentifier: ecdsa-with-SHA256 (fără parametri)
function selfSigned(host='127.0.0.1'){
  const {publicKey,privateKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});
  const name=seq(set(seq(oid('2.5.4.3'),utf8(host))));
  const now=Date.now(),from=new Date(now-3600e3),to=new Date(now+48*3600e3);
  const serial=crypto.randomBytes(16);serial[0]&=0x7f;
  const ext=(id,crit,val)=>seq(oid(id),...(crit?[der(0x01,Buffer.from([0xff]))]:[]),octet(val));
  const exts=seq(
    ext('2.5.29.17',false,seq(der(0x82,Buffer.from('localhost','ascii')),der(0x87,Buffer.from(host.split('.').map(Number))))), // SAN: localhost + IP
    ext('2.5.29.19',true,seq()),                                // basicConstraints: CA:FALSE
    ext('2.5.29.15',true,der(0x03,Buffer.from([0x07,0x80]))),   // keyUsage: digitalSignature
    ext('2.5.29.37',false,seq(oid('1.3.6.1.5.5.7.3.1'))));      // extKeyUsage: serverAuth
  const tbs=seq(der(0xa0,int(Buffer.from([2]))),int(serial),ECDSA_SHA256,name,seq(utc(from),utc(to)),name,publicKey.export({type:'spki',format:'der'}),der(0xa3,exts));
  const cert=seq(tbs,ECDSA_SHA256,bits(crypto.sign('sha256',tbs,privateKey)));
  return{key:privateKey.export({type:'pkcs8',format:'pem'}),cert:pem('CERTIFICATE',cert)};
}
module.exports={selfSigned};
