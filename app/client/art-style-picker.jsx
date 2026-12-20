import React,{useId} from 'react';
import {artStyles,artStyleOf} from '../shared/art-styles.mjs';
// Native radio controls retain keyboard navigation, focus and checked semantics.
export function ArtStylePicker({value,onChange}){
 const group=useId();
 return <fieldset className="art-style-picker"><legend>Artwork style</legend><div className="art-style-options">{artStyles.map(style=>{
  const checked=artStyleOf({artStyle:value})===style.id;
  return <label key={style.id} className={'art-style-option'+(checked?' selected':'')}><input type="radio" name={group} value={style.id} checked={checked} onChange={()=>onChange(style.id)}/><img src={style.thumbnail} alt={style.label+' preview'}/><span className="art-style-copy"><strong>{style.label}</strong><small>{style.description}</small></span></label>
 })}</div></fieldset>
}
