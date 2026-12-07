import {localized} from './api';

export function uiText(ui,key,language='en',fallback=''){
 const value=ui?.[key];
 let text=value?localized(value,language):fallback||key;
 if(text==null||text==='')text=fallback||key;
 return String(text);
}
export function interpolate(text,values={}){
 return Object.entries(values).reduce((out,[key,value])=>out.replaceAll(`{${key}}`,String(value)),String(text??''));
}
export function ui(state,key,language,fallback,values){return interpolate(uiText(state?.ui,key,language,fallback),values);}
