"use strict";
// Score ordered word coverage. One occurrence can match at most one position.
const ReaderMatch=(()=>{
 const parts=/X\s*\(10-м\)|до н\. э\.|[А-Яа-яЁё]+|\d+(?:-м)?/gu
 function normalize(value){
  return value.toLowerCase().replace(/ё/g,'е').replace(/x\s*\(10-м\)|10-?м|\b10\b|\bx\b/g,'десятом')
   .replace(/до\s+н\.?\s*э\.?($|\s|,)/g,'до нашей эры$1')
   .replace(/(^|\s)[1-4]\.\s+/g,' ')
   .replace(/[^а-я\s]+/g,' ').trim().split(/\s+/).filter(Boolean)
 }
 function parse(source){
  const words=[],spans=[]
  let pos=0,html=''
  for(const item of source.matchAll(parts)){
   const raw=item[0],tokens=normalize(raw)
   html+=source.slice(pos,item.index)
   if(tokens.length){
    spans.push([words.length,words.length+tokens.length]);words.push(...tokens)
    html+='<span>'+raw+'</span>'
   }else html+=raw
   pos=item.index+raw.length
  }
  return {words,spans,html:html+source.slice(pos)}
 }
 function alike(a,b){
  if(a===b)return true
  if(Math.min(a.length,b.length)<6||Math.abs(a.length-b.length)>1)return false
  let i=0,j=0,err=0
  while(i<a.length&&j<b.length){
   if(a[i]===b[j]){i++;j++;continue}
   if(++err>1)return false
   if(a.length>=b.length)i++
   if(a.length<=b.length)j++
  }
  return err+(a.length-i)+(b.length-j)<=1
 }
 function compare(target,input){
  const heard=normalize(input).slice(-target.length*6)
  const n=target.length,m=heard.length
  const grid=Array.from({length:n+1},()=>new Uint16Array(m+1))
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){
    grid[i][j]=alike(target[i-1],heard[j-1])?grid[i-1][j-1]+1:Math.max(grid[i][j-1],grid[i-1][j])
  }
  const hits=new Set()
  let i=n,j=m
  while(i&&j){
   if(grid[i][j]===grid[i-1][j])i--
   else if(grid[i][j]===grid[i][j-1])j--
   else {hits.add(--i);j--}
  }
  return {hits,pct:n?Math.floor(hits.size*100/n):0}
 }
 return {parse,compare,normalize}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=ReaderMatch
