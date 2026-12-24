import {useEffect,useRef,useState} from 'react';
import {ArrowRight,Copy,ShieldCheck,LayoutDashboard,MapPin,WalletCards,LoaderCircle} from 'lucide-react';
import {api,errorText} from './api';
import {useLanguage} from './Language';

type DemoCredentials={enabled:true;email:string;password:string};
function usableDemo(value: unknown): value is DemoCredentials {
  if(!value || typeof value!=='object') return false;
  const d=value as Partial<DemoCredentials>;
  return d.enabled===true && typeof d.email==='string' && !!d.email.trim() && typeof d.password==='string' && !!d.password.trim();
}
export function JudgeDemoAccess({busy,demoBusy=busy,onLogin}:{busy:boolean;demoBusy?:boolean;onLogin:(email:string,password:string)=>Promise<void>}) {
  const {t}=useLanguage();
  const [demo,setDemo]=useState<DemoCredentials|null>(null),[checking,setChecking]=useState(true),[message,setMessage]=useState(''),[error,setError]=useState('');
  const emailRef=useRef<HTMLInputElement>(null),passwordRef=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    let active=true;
    void api<unknown>('/public/demo').then(value=>{if(active&&usableDemo(value))setDemo(value)}).catch(()=>{ /* An unavailable demo endpoint must not expose or invent credentials. */ }).finally(()=>{if(active)setChecking(false)});
    return()=>{active=false};
  },[]);
  if(checking)return <div className="final-demo-unavailable" role="status">{t('Checking judge demo availability…','ججز کے مظاہرے کی دستیابی چیک ہو رہی ہے…')}</div>;
  if(!demo) return null;
  async function copy(value:string,input:HTMLInputElement|null){
    setMessage('');
    try {
      if(!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(value);
      setMessage(t('Copied to clipboard.','کلپ بورڈ پر کاپی ہو گیا۔'));
    }catch{
      input?.focus();input?.select();
      setMessage(t('Text selected. Copy it manually.','متن منتخب ہے۔ دستی طور پر کاپی کریں۔'));
    }
  }
  async function signIn(){
    if(!demo||busy)return;
    setError('');
    try{await onLogin(demo.email,demo.password)}catch(e){setError(errorText(e))}
  }
  return <section className="judge-demo-card" aria-labelledby="judge-demo-title">
    <div className="judge-demo-heading"><span className="tile-icon"><ShieldCheck size={20}/></span><div><span className="eyebrow">{t('FICTIONAL DATA · READ ONLY','فرضی ڈیٹا · صرف مشاہدہ')}</span><h2 id="judge-demo-title">{t('Judge Demo Access','ججز کے لیے مظاہرہ')}</h2></div></div>
    <p>{t('Explore fictional operations, welfare requests, verification, forecasts and finance records. This intentionally public demo is read-only; it cannot change records, access private details, redeem passes or use AI tools.','فرضی کام، امدادی درخواستیں، تصدیق، پیش گوئی اور مالی ریکارڈ دیکھیں۔ یہ صرف مشاہدے کے لیے ہے؛ ریکارڈ تبدیل نہیں ہوتے، نجی معلومات، امدادی پاس یا اے آئی تک رسائی نہیں۔')}</p>
    <div className="judge-demo-caps"><span><LayoutDashboard size={13}/>{t("Operations","عملی سرگرمیاں")}</span><span><MapPin size={13}/>{t("Intelligence map","ذہانت کا نقشہ")}</span><span><WalletCards size={13}/>{t("Finance records","مالی ریکارڈ")}</span></div><div className="judge-demo-fields">
      <label htmlFor="judge-demo-email">{t('Public demo email','مظاہرے کی ای میل')}</label><div className="judge-demo-copy-row"><input id="judge-demo-email" ref={emailRef} value={demo.email} readOnly dir="ltr" autoComplete="off"/><button className="btn secondary small" type="button" aria-label={t('Copy demo email','ای میل کاپی کریں')} onClick={()=>void copy(demo.email,emailRef.current)}><Copy size={16}/>{t('Copy','کاپی')}</button></div>
      <label htmlFor="judge-demo-password">{t('Public demo password','مظاہرے کا پاس ورڈ')}</label><div className="judge-demo-copy-row"><input id="judge-demo-password" ref={passwordRef} value={demo.password} readOnly dir="ltr" autoComplete="off"/><button className="btn secondary small" type="button" aria-label={t('Copy demo password','پاس ورڈ کاپی کریں')} onClick={()=>void copy(demo.password,passwordRef.current)}><Copy size={16}/>{t('Copy','کاپی')}</button></div>
    </div>
    {message&&<p role="status" className="judge-demo-message">{message}</p>}
    {error&&<p role="alert" className="judge-demo-error">{error}</p>}
    <button className="btn primary" type="button" disabled={busy} onClick={()=>void signIn()}>{demoBusy?<><LoaderCircle size={17} className="final-login-spin"/>{t('Signing in…','لاگ ان جاری…')}</>:<>{t('Enter read-only demo','صرف مشاہدے کا مظاہرہ کھولیں')}<ArrowRight size={17}/></>}</button>
  </section>;
}
