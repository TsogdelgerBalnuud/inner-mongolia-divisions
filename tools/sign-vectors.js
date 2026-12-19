// A shared set of cubic paths in millimetres drives the preview and both exports.
const SignVectors = (() => {
  'use strict'
  const palettes = {
    pine: ['#104a41', '#fff9e9', '#e5be79'],
    ivory: ['#fffaf0', '#133b37', '#985d25'],
    blue: ['#174477', '#ffffff', '#b0dafb']
  }
  const sizes = {standard:[240,450], tall:[180,500], a4:[210,297]}
  function bounds(commands) {
    let l=Infinity, t=Infinity, r=-Infinity, b=-Infinity
    for (const cmd of commands) {
      for (let i=1; i<cmd.length; i+=2) {
        const x=cmd[i], y=cmd[i+1]
        l=Math.min(l,x); r=Math.max(r,x); t=Math.min(t,y); b=Math.max(b,y)
      }
    }
    if (!(l<r && t<b)) throw new Error('字形没有有效轮廓')
    return {l,t,r,b,w:r-l,h:b-t}
  }

  // Horizontal OpenType glyphs use an upward y axis. Mapping (x,y) to (y,x)
  // rotates the entire connected Mongolian run clockwise into page coordinates.
  function move(path,x,y,rotate=false) {
    return path.map(cmd => {
      const out=[cmd[0]]
      for (let i=1; i<cmd.length; i+=2) {
        if (rotate) out.push(x+cmd[i+1], y+cmd[i])
        else out.push(x+cmd[i], y-cmd[i+1])
      }
      return out
    })
  }
  function place(path,bounds,scale,x,y) {
    const tx=x-scale*(bounds.l+bounds.r)/2, ty=y-scale*(bounds.t+bounds.b)/2
    return path.map(cmd => cmd.map((v,i)=>i===0?v:v*scale+(i%2?tx:ty)))
  }
  function mongolian(data,text,cx,cy,width,height) {
    const words=data.runs[text].map(segment =>
      segment.flatMap(([id,x,y])=>move(data.glyphs[id],y,x,true)))
    // Split only at existing word boundaries. New columns read left to right.
    const single=words.flat(), box=bounds(single)
    let best={scale:Math.min(width/box.w,height/box.h),parts:[[single,box]]}
    if (best.scale*1000<width*.68) {
      for (let i=1; i<words.length; i++) {
        const parts=[words.slice(0,i).flat(),words.slice(i).flat()].map(p=>[p,bounds(p)])
        const [left,right]=parts.map(p=>p[1])
        const scale=Math.min(width/(left.w+right.w+360),height/Math.max(left.h,right.h))
        if (scale>best.scale*(best.parts.length===1?1.28:1)) best={scale,parts}
      }
    }
    const {scale,parts}=best
    if (parts.length===1) return place(single,box,scale,cx,cy)
    const [[a,l],[b,r]]=parts
    const left=cx-(l.w+r.w+360)*scale/2, top=cy-Math.max(l.h,r.h)*scale/2
    return place(a,l,scale,left+l.w*scale/2,top+l.h*scale/2)
      .concat(place(b,r,scale,left+(l.w+360+r.w/2)*scale,top+r.h*scale/2))
  }
  function chinese(data,text,cx,cy,width,height) {
    // Keep each Han glyph upright and use uniform em spacing, including 一.
    const col=[...text].flatMap((ch,i)=>move(data.han[ch],0,1190*i))
    const box=bounds(col)
    return place(col,box,Math.min(width/Math.max(box.w,920),height/box.h),cx,cy)
  }
  function polygon(points) {
    return points.map(([x,y],i)=>[i?'L':'M',x,y]).concat([['Z']])
  }
  function design(data,row,size,theme,frame) {
    if (!row || row.reason || !row.mn || !row.url) throw new Error('缺少可排版的公开用例')
    const [w,h]=sizes[size], [bg,ink,accent]=palettes[theme]
    const paths=[], u=w/100
    function add(role,points,color,stroke=0) { paths.push({role,points,color,stroke}) }
    add('plate',polygon([[0,0],[w,0],[w,h],[0,h]]),bg)
    if (frame) {
      const a=u*2.6,b=u*5.3,d=u*9
      add('rim',polygon([[a,a],[w-a,a],[w-a,h-a],[a,h-a]]),accent,u*.56)
      add('border',polygon([
        [d,b],[w-d,b],[w-d,d],[w-b,d],[w-b,h-d],[w-d,h-d],[w-d,h-b],
        [d,h-b],[d,h-d],[b,h-d],[b,d],[d,d]
      ]),accent,u*.22)
      for (const cx of [u*6.1,w-u*6.1]) for (const cy of [u*6.1,h-u*6.1]) {
        add('corner',polygon([[cx,cy-1.6*u],[cx+1.6*u,cy],[cx,cy+1.6*u],[cx-1.6*u,cy]]),accent)
      }
      const center=w/2,mid=h/2
      add('line',[['M',center,mid-.285*h],['L',center,mid-6*u],
                  ['M',center,mid+6*u],['L',center,mid+.285*h]],accent,.24*u)
      const rhombus=k=>polygon([[center,mid-k*3.7*u],[center+k*1.9*u,mid],
                              [center,mid+k*3.7*u],[center-k*1.9*u,mid]])
      add('diamond',rhombus(1),accent,.34*u)
      add('gem',rhombus(.5),accent)
    }
    add('mn',mongolian(data,row.mn,.302*w,h/2,.31*w,.785*h),ink)
    add('zh',chinese(data,row.zh,.698*w,h/2,.237*w,.753*h),ink)
    return {w,h,paths,row}
  }
  function fmt(n) {return String(Number(n.toFixed(5)))}
  function xml(s) {
    return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  }
  function credit(scene,version) {
    const r=scene.row
    return [r.parents.join(' / '),r.zh,r.mn,r.code,r.form,r.source,r.url,r.published,
            '内蒙古蒙汉地名 v'+version+' · 排版样稿，请核实最新归属与用字。'].filter(Boolean).join(' · ')
  }
  function svg(scene,version) {
    const {w,h,row,paths}=scene
    const elements=paths.map(({role,points,color,stroke},index)=>{
      const d=points.map(([op,...coords])=>op+coords.map(fmt).join(' ')).join('')
      const paint=stroke?'fill="none" stroke="'+color+'" stroke-width="'+fmt(stroke)+'"':'fill="'+color+'"'
      return '<path id="plate-'+role+'-'+index+'" '+paint+' d="'+d+'"/>'
    })
    return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'mm" height="'+h+
      'mm" viewBox="0 0 '+w+' '+h+'" role="img"><title>'+xml(row.zh+' · '+row.mn)+
      '</title><desc>'+xml(credit(scene,version))+'</desc>'+elements.join('')+'</svg>'
  }
  function pdf(scene,version) {
    // Everything outside metadata is ASCII, so string indices are byte offsets.
    // Unicode PDF strings use UTF-16BE (including surrogate pairs), with a BOM.
    function metadata(s) {
      let out='FEFF'
      for (let i=0;i<s.length;i++) out+=s.charCodeAt(i).toString(16).padStart(4,'0')
      return '<'+out+'>'
    }
    const {w,h,row,paths}=scene, k=72/25.4
    const ops={M:'m',L:'l',C:'c',Z:'h'}
    let stream='q\n'+k.toFixed(10)+' 0 0 -'+k.toFixed(10)+' 0 '+fmt(k*h)+' cm\n'
    for (const {points,color,stroke} of paths) {
      const rgb=color.slice(1).match(/../g).map(c=>fmt(parseInt(c,16)/255)).join(' ')
      stream+=rgb+(stroke?' RG\n'+fmt(stroke)+' w\n':' rg\n')
      for (const [op,...coords] of points) stream+=coords.map(fmt).concat(ops[op]).join(' ')+'\n'
      stream+=stroke?'S\n':'f\n'
    }
    stream+='Q\n'
    const objects=[
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+fmt(w*k)+' '+fmt(h*k)+
        '] /Resources << >> /Contents 4 0 R >>',
      '<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream',
      '<< /Title '+metadata(row.zh+' · '+row.mn)+' /Subject '+metadata(credit(scene,version))+' >>'
    ]
    let out='%PDF-1.4\n'
    const offsets=[]
    objects.forEach((body,i)=>{
      offsets.push(out.length)
      out+=(i+1)+' 0 obj\n'+body+'\nendobj\n'
    })
    const start=out.length, size=objects.length+1
    out+='xref\n0 '+size+'\n0000000000 65535 f \n'
    for (const offset of offsets) out+=String(offset).padStart(10,'0')+' 00000 n \n'
    out+='trailer\n<< /Size '+size+' /Root 1 0 R /Info 5 0 R >>\nstartxref\n'+start+'\n%%EOF\n'
    return out
  }
  return {bounds,design,svg,pdf,palettes,sizes}
})()
if (typeof module==='object' && module.exports) module.exports=SignVectors
