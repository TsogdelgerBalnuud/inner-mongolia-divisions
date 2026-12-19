'use strict'
// The source strings never change. Formatting keys are used only for recall.
function variantIndex(records) {
  function flat(s){return s.replace(/[\s\u180b-\u180f\u200b-\u200d\u2060\ufeff]/gu,'')}
  function fold(s){return flat(s).replaceAll('巴音','巴彦')}
  const rows=records.map(r=>{
   const [code,p,c,t,n,old,mn,,,,,,e]=r;
   const path='内蒙古自治区'+p+c+t, arr=[n,old,mn,code,path+n,path+old,c+t+n,...r[13]],alt=[];
   if(e&&e[0]==='variant')alt.push(path+e[1],e[1]);
   if(e&&e[0]==='town')alt.push('内蒙古自治区'+p+c+e[1]+n);
   return {r,arr,folded:arr.map(fold),alt}
  })
  return function results(word,wide=true,county="",only=false){
   if(typeof word!=="string")return []
   const value=word.trim(),keys=/^[\u1800-\u18af\s\u200b-\u200d\u2060\ufeff]+$/u.test(value)?[value]:value.split(/\s+/u).filter(Boolean),norm=keys.map(fold).filter(Boolean)
   if(!flat(value)||keys.length!==norm.length)return []
   const out=[]
   for(const {r,arr,folded,alt}of rows){
    if((county&&!r[0].startsWith(county))||(only&&!r[6]))continue
    const matches=(xs,ks)=>ks.every(k=>xs.some(x=>x.includes(k)))
    let rank=-1,label=''
    if(arr.includes(value)){rank=0;label='原字相同'}
    else if(matches(arr,keys)){rank=1;label=r[6].includes(value)?'蒙古文片段':keys.includes(r[4])?'原字相同':'原字包含'}
    else if(alt.length&&matches(arr.concat(alt),keys)&&(wide||r[12][0]==='town')){
     rank=2;label=r[12][0]==='town'?'按区政府列名找到':'文献异写候选'
    }else if(wide&&norm.length&&matches(folded,norm)){
     rank=3;label=/巴[音彦]/.test(value)?'巴音／巴彦近似':'蒙古文格式近似'
    }
    if(rank>=0)out.push({r,rank,label})
   }
   return out.sort((a,b)=>a.rank-b.rank)
  }
}
if(typeof module!=='undefined')module.exports=variantIndex
