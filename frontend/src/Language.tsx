import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
const LanguageContext=createContext({urdu:false,t:(en:string,_ur:string)=>en,toggle:()=>{}});
export function LanguageProvider({children}:{children:ReactNode}){const [urdu,setUrdu]=useState(()=>localStorage.getItem('khidmat-language')==='ur');useEffect(()=>{document.documentElement.lang=urdu?'ur':'en';document.documentElement.dir=urdu?'rtl':'ltr';localStorage.setItem('khidmat-language',urdu?'ur':'en')},[urdu]);return <LanguageContext.Provider value={{urdu,t:(en,ur)=>urdu?ur:en,toggle:()=>setUrdu(v=>!v)}}>{children}</LanguageContext.Provider>}
export const useLanguage=()=>useContext(LanguageContext);
export function LanguageToggle(){const {urdu,toggle}=useLanguage();return <button className="btn secondary small language-toggle" onClick={toggle} type="button" aria-label={urdu?'Switch to English':'اردو میں تبدیل کریں'}>{urdu?'English':'اردو'}</button>}
