import {useEffect,useRef,useState} from 'react';
import {LocateFixed,Search,MapPin,X,ChevronRight} from 'lucide-react';
import {useLanguage} from './Language';
import {nearbyRecordedCenters,recordedPosition,type PublicCenter} from './public-center-locator';
import './public-center-locator.css';
export function PublicCenterSearch({query,centers,onQuery,onSelect,disabled}:{query:string;centers:PublicCenter[];onQuery:(s:string)=>void;onSelect:(id:string)=>void;disabled:boolean}){
 const {t}=useLanguage(),[open,setOpen]=useState(false),[active,setActive]=useState(-1),input=useRef<HTMLInputElement>(null);
 const suggestions=centers.slice(0,8),shown=open&&!disabled&&suggestions.length>0;
 useEffect(()=>{setActive(-1)},[query,suggestions.length]);
 const choose=(id:string)=>{setOpen(false);setActive(-1);onSelect(id)};
 return <section className="public-center-search" aria-label={t('Recorded center search','درج مرکز کی تلاش')}>
  <label htmlFor="public-center-query">{t('Search recorded center or area','درج مرکز یا علاقہ تلاش کریں')}</label>
  <div className="public-center-input-row"><Search aria-hidden="true" size={17}/><input ref={input} type="search" id="public-center-query" role="combobox" aria-autocomplete="list" aria-expanded={shown} aria-controls="public-center-suggestions" aria-activedescendant={shown&&active>=0&&active<suggestions.length?'public-center-option-'+active:undefined} placeholder={t('Center name or area','مرکز کا نام یا علاقہ')} dir="auto" maxLength={80} value={query} disabled={disabled} onFocus={()=>setOpen(true)} onBlur={()=>setOpen(false)} onChange={e=>{setOpen(true);onQuery(e.target.value)}} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);setActive(-1);e.preventDefault()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setOpen(true);if(suggestions.length)setActive(i=>e.key==='ArrowDown'?(i+1)%suggestions.length:(i<0?suggestions.length-1:(i-1+suggestions.length)%suggestions.length))}else if(e.key==='Enter'&&shown&&active>=0){e.preventDefault();choose(suggestions[active].id)}}}/>{query&&<button type="button" className="btn secondary small" onClick={()=>{onQuery('');input.current?.focus()}}><X size={15} aria-hidden="true"/>{t('Clear','صاف کریں')}</button>}</div>
  {shown&&<ul id="public-center-suggestions" role="listbox" className="public-center-options">{suggestions.map((c,i)=><li key={c.id} id={'public-center-option-'+i} role="option" aria-selected={i===active} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(c.id)}><MapPin size={16} aria-hidden="true"/><span><b dir="auto">{c.name}</b><small dir="auto">{c.area}</small></span><ChevronRight size={15}/></li>)}</ul>}
  {!disabled&&query&&<p role="status" className="intel-method-note">{t('Matching recorded centers','مماثل درج مراکز')}: <bdi>{centers.length}</bdi>{!centers.length&&<> · {t('No center matches. Clear the search to restore all records.','کوئی مرکز مماثل نہیں۔ تمام ریکارڈ کے لیے تلاش صاف کریں۔')}</>}</p>}
  <p className="intel-method-note">{t('Search runs only on recorded center names and areas in this demo. No address lookup or external geocoding.','تلاش صرف اس ڈیمو میں درج مراکز کے نام اور علاقے پر ہوتی ہے۔ بیرونی پتے یا جغرافیائی تلاش نہیں۔')}</p>
 </section>
}
export function PublicNearbyCenters({centers,onSelect}:{centers:PublicCenter[];onSelect:(id:string)=>void}){
 const {t,urdu}=useLanguage(),[reference,setReference]=useState('');
 const choices=centers.filter(c=>recordedPosition(c));const valid=choices.some(c=>c.id===reference);const nearby=valid?nearbyRecordedCenters(choices,reference):[];
 useEffect(()=>{if(reference&&!valid)setReference('')},[reference,valid]);
 const format=new Intl.NumberFormat(urdu?'ur-PK':'en-PK',{minimumFractionDigits:1,maximumFractionDigits:1});
 return <section className="panel intel-panel public-nearby-centers" aria-label={t('Nearby demo centers','قریبی ڈیمو مراکز')}>
   <div className="row"><span className="intel-panel-icon"><LocateFixed size={18} aria-hidden="true"/></span><div><h3>{t('Nearby demo centers','قریبی ڈیمو مراکز')}</h3><p>{t('Compare recorded fictional centers using approximate straight-line distances.','درج فرضی مراکز کا اندازاً سیدھا فاصلہ موازنہ کریں۔')}</p></div></div>
   <p className="intel-method-note">{t('GPS and travel directions are disabled in this public read-only demo. These locations are fictional, not verified welfare services.','اس عوامی صرف مشاہدے کے ڈیمو میں جی پی ایس اور سفری راستے بند ہیں۔ یہ مقامات فرضی ہیں، تصدیق شدہ فلاحی خدمات نہیں۔')}</p>
   <label>{t('Choose a reference center','حوالے کا مرکز منتخب کریں')}<select value={valid?reference:''} onChange={e=>setReference(e.target.value)} disabled={!choices.length}><option value="">{t('Select a recorded center','درج مرکز منتخب کریں')}</option>{choices.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
   {valid&&<div role="status" className="public-nearby-results">{nearby.length?nearby.map(({center,km})=><button type="button" className="intel-center-choice" key={center.id} onClick={()=>onSelect(center.id)}><MapPin size={18} aria-hidden="true"/><span className="intel-center-text"><b dir="auto">{center.name}</b><small>{center.area}</small><span><bdi>{format.format(km)} km</bdi> · {t('Straight-line distance','سیدھا فاصلہ')}</span></span><ChevronRight size={15}/></button>):<p>{t('No other centers in the current visible selection.','موجودہ انتخاب میں کوئی دوسرا مرکز نہیں۔')}</p>}</div>}
 </section>
}
