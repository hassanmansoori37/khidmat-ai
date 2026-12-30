import {useEffect,useRef,useState} from 'react';
import {ArrowRight,Copy,ShieldCheck,LayoutDashboard,MapPin,WalletCards,LoaderCircle,RefreshCw} from 'lucide-react';
import {api,errorText,publicDemoBuild,ApiDeadlineError} from './api';
import {useLanguage} from './Language';

type DemoCredentials={enabled:true;email:string;password:string};
function usableDemo(value: unknown): value is DemoCredentials {
  if(!value || typeof value!=='object') return false;
  const d=value as Partial<DemoCredentials>;
  return d.enabled===true && typeof d.email==='string' && !!d.email.trim() && typeof d.password==='string' && !!d.password.trim();
}
export function JudgeDemoAccess({busy,demoBusy=busy,onLogin}:{busy:boolean;demoBusy?:boolean;onLogin:(email:string,password:string)=>Promise<void>}) {
  const {t}=useLanguage();
  const [demo,setDemo]=useState<DemoCredentials|null>(null),[checking,setChecking]=useState(true),[attempt,setAttempt]=useState(0),[message,setMessage]=useState(''),[error,setError]=useState('');
  const emailRef=useRef<HTMLInputElement>(null),passwordRef=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    let active=true;setChecking(true);setDemo(null);setError('');
    void api<unknown>('/public/demo').then(value=>{if(active&&usableDemo(value))setDemo(value)}).catch(()=>{ /* An unavailable demo endpoint must not expose or invent credentials. */ }).finally(()=>{if(active)setChecking(false)});
    return()=>{active=false};
  },[attempt]);
  if(checking)return <div className="final-demo-unavailable" role="status">{t('Checking judge demo availability…','ججز کے مظاہرے کی دستیابی چیک ہو رہی ہے…')}</div>;
  if(!demo) return publicDemoBuild?<section className="judge-demo-card" aria-labelledby="judge-demo-unavailable-title"><div className="judge-demo-heading"><span className="tile-icon"><ShieldCheck size={20}/></span><div><h2 id="judge-demo-unavailable-title">{t('Judge access unavailable','ججز کی رسائی دستیاب نہیں')}</h2></div></div><p>{t('The fictional demo service has not returned usable public credentials. No credentials will be invented. Retry when the service is available.','فرضی مظاہرے کی سروس نے قابل استعمال عوامی اسناد فراہم نہیں کیں۔ کوئی اسناد فرض نہیں کی جائیں گی۔ سروس دستیاب ہونے پر دوبارہ کوشش کریں۔')}</p><button type="button" className="btn secondary" onClick={()=>setAttempt(n=>n+1)}><RefreshCw size={17}/>{t('Retry','دوبارہ کوشش کریں')}</button></section>:null;
  async function copy(value:string,input:HTMLInputElement|null){
    setMessage('');
    try {
      if(!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(value);
      setMessage('copied');
    }catch{
      input?.focus();input?.select();
      setMessage('selected');
    }
  }
  async function signIn(){
    if(!demo||busy)return;
    setError('');
    try{await onLogin(demo.email,demo.password)}catch(e){setError(e instanceof ApiDeadlineError?t('Service response timed out. Please retry.','سروس کے جواب کا وقت ختم ہو گیا۔ دوبارہ کوشش کریں۔'):errorText(e))}
  }
  return <section className="judge-demo-card" aria-labelledby="judge-demo-title">
    <div className="judge-demo-heading"><span className="tile-icon"><ShieldCheck size={20}/></span><div><span className="eyebrow">{t('FICTIONAL DATA · READ ONLY','فرضی ڈیٹا · صرف مشاہدہ')}</span><h2 id="judge-demo-title">{t('Judge Demo Access','ججز کے لیے مظاہرہ')}</h2></div></div>
    <p>{t('Explore fictional operations, welfare requests, verification, forecasts and finance records. This intentionally public demo is read-only; it cannot change records, access private details, redeem passes or call live AI. The workflow guide is available.','فرضی کام، امدادی درخواستیں، تصدیق، پیش گوئی اور مالی ریکارڈ دیکھیں۔ یہ صرف مشاہدے کے لیے ہے؛ ریکارڈ تبدیل نہیں ہوتے، نجی معلومات یا امدادی پاس تک رسائی اور لائیو اے آئی بند ہے۔ طریقہ کار کی رہنمائی دستیاب ہے۔')}</p>
    <div className="judge-demo-caps"><span><LayoutDashboard size={13}/>{t("Operations","عملی سرگرمیاں")}</span><span><MapPin size={13}/>{t("Intelligence map","ذہانت کا نقشہ")}</span><span><WalletCards size={13}/>{t("Finance records","مالی ریکارڈ")}</span></div><div className="judge-demo-fields">
      <label htmlFor="judge-demo-email">{t('Public demo email','مظاہرے کی ای میل')}</label><div className="judge-demo-copy-row"><input id="judge-demo-email" ref={emailRef} value={demo.email} readOnly dir="ltr" autoComplete="off"/><button className="btn secondary small" type="button" aria-label={t('Copy demo email','ای میل کاپی کریں')} onClick={()=>void copy(demo.email,emailRef.current)}><Copy size={16}/>{t('Copy','کاپی')}</button></div>
      <label htmlFor="judge-demo-password">{t('Public demo password','مظاہرے کا پاس ورڈ')}</label><div className="judge-demo-copy-row"><input id="judge-demo-password" ref={passwordRef} value={demo.password} readOnly dir="ltr" autoComplete="off"/><button className="btn secondary small" type="button" aria-label={t('Copy demo password','پاس ورڈ کاپی کریں')} onClick={()=>void copy(demo.password,passwordRef.current)}><Copy size={16}/>{t('Copy','کاپی')}</button></div>
    </div>
    {message&&<p role="status" className="judge-demo-message">{message==='copied'?t('Copied to clipboard.','کلپ بورڈ پر کاپی ہو گیا۔'):t('Text selected. Copy it manually.','متن منتخب ہے۔ دستی طور پر کاپی کریں۔')}</p>}
    {error&&<p role="alert" className="judge-demo-error">{error}</p>}
    <button className="btn primary" type="button" disabled={busy} onClick={()=>void signIn()}>{demoBusy?<><LoaderCircle size={17} className="final-login-spin"/>{t('Signing in…','لاگ ان جاری…')}</>:<>{t('Enter read-only demo','صرف مشاہدے کا مظاہرہ کھولیں')}<ArrowRight size={17}/></>}</button>
  </section>;
}
