import {createContext,useContext,useLayoutEffect,useState,useMemo,type ReactNode} from 'react';
const LanguageContext=createContext({urdu:false,t:(en:string,_ur:string)=>en,toggle:()=>{}});
function initialLanguage(){try{return localStorage.getItem('khidmat-language')==='ur'}catch{return false}}
export function LanguageProvider({children}:{children:ReactNode}){
 const [urdu,setUrdu]=useState(initialLanguage);
 useLayoutEffect(()=>{document.documentElement.lang=urdu?'ur':'en';document.documentElement.dir=urdu?'rtl':'ltr';try{localStorage.setItem('khidmat-language',urdu?'ur':'en')}catch{/* Language still works in private/restricted storage. */}},[urdu]);
 const context=useMemo(()=>({urdu,t:(en:string,ur:string)=>urdu?ur:en,toggle:()=>setUrdu(v=>!v)}),[urdu]);
 return <LanguageContext.Provider value={context}>{children}</LanguageContext.Provider>
}
export const useLanguage=()=>useContext(LanguageContext);
export function LanguageToggle(){const {urdu,toggle}=useLanguage();return <button className="btn secondary small language-toggle" onClick={toggle} type="button" lang={urdu?'en':'ur'} aria-label={urdu?'Switch to English':'اردو میں تبدیل کریں'}>{urdu?'English':'اردو'}</button>}
