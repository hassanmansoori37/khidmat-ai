import {useLanguage} from './Language';
import {localizeUiLabel} from './ui-copy';
export function useUiText(){const {urdu}=useLanguage();return (value:string)=>localizeUiLabel(value,urdu)}
