import {useEffect,useState,type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {ShieldCheck,ArrowRight,RefreshCw} from 'lucide-react';
import {api,publicDemoBuild} from './api';
import {useLanguage} from './Language';
export function PublicDemoGate({children}:{children:ReactNode}){
 const {t}=useLanguage(),[mode,setMode]=useState<'checking'|'local'|'demo'|'unknown'>(publicDemoBuild?'demo':'checking'),[attempt,setAttempt]=useState(0);
 useEffect(()=>{
  if(publicDemoBuild){setMode('demo');return}
  let active=true;setMode('checking');
  void api<{publicDemo?:boolean}>('/public/demo').then(v=>{if(active)setMode(v.publicDemo===true?'demo':'local')}).catch(()=>{if(active)setMode('unknown')});
  return()=>{active=false};
 },[attempt]);
 if(mode==='local')return <>{children}</>;
 return <section className="panel final-demo-mode-notice" aria-busy={mode==='checking'}>
  <span className="tile-icon"><ShieldCheck size={25}/></span>
  <h2>{mode==='checking'?t('Checking access…','رسائی کی جانچ جاری ہے…'):mode==='unknown'?t('Registration temporarily unavailable','اندراج عارضی طور پر دستیاب نہیں'):t('Public demonstration only','صرف عوامی مظاہرہ')}</h2>
  <p>{mode==='demo'?t('This hosted hackathon demonstration uses fictional records only. Assistance submission and private tracking are disabled; please do not enter personal data. Sign in to Judge Demo Access to explore the read-only workspace.','اس ہیکاتھون مظاہرے میں صرف فرضی ریکارڈ ہیں۔ امداد کے اندراج اور نجی معلومات کی تلاش بند ہیں۔ ذاتی معلومات نہ درج کریں۔ ججز کی رسائی سے صرف مشاہدے کا پورٹل دیکھیں۔'):mode==='checking'?t('The application is checking whether citizen forms may be opened.','درخواستوں کے فارم کی دستیابی کی جانچ جاری ہے۔'):t('The access policy could not be verified. No form will be opened until the service responds.','رسائی کی پالیسی کی تصدیق نہیں ہوئی۔ سروس کے جواب تک فارم نہیں کھولا جائے گا۔')}</p>
  <div className="row">{mode==='unknown'&&<button className="btn secondary" type="button" onClick={()=>setAttempt(x=>x+1)}><RefreshCw size={17}/>{t('Retry','دوبارہ کوشش کریں')}</button>}{mode==='demo'&&<Link className="btn primary" to="/login">{t('Open Judge Demo Access','ججز کی رسائی کھولیں')} <ArrowRight size={17}/></Link>}<Link className="btn secondary" to="/">{t('Back to home','مرکزی صفحہ پر واپس')}</Link></div>
 </section>
}
