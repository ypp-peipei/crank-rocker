'use strict';
// Right-handed plane, y up. All views share the same 720 × 400 design space.
const B='#275ff0',G='#009c86',O='#ed8327',I='#334964',V='#8059d8',E='#d94356',F='#91a4bc',W='#fff',mid=[360,193],palette=[B,G,O,V,I,E];
let vis={names:1,guide:1,path:1,dim:1,vel:1,acc:1,force:1,contact:1,limits:1,axes:0,detail:3},cam3={yaw:-.57,tilt:.46,zoom:1,ortho:true,alpha:false,cut:false,spread:0,follow:false},zone=[],hoverPart='';
const fix=n=>Number(n.toFixed(2)),xy=p=>p.map(fix).join(',');
const line=(a,b,col=I,w=2,d='')=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col}" stroke-width="${w}" stroke-dasharray="${d}" stroke-linecap="round"/>`;
const C=(o,r,fill='none',c=I,w=2,d='')=>`<circle cx="${o[0]}" cy="${o[1]}" r="${max(0,r)}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d}"/>`;
const rect=(o,w,h,c='none',stroke=I,r=5)=>`<rect x="${o[0]-w/2}" y="${o[1]-h/2}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${stroke}" stroke-width="1.6"/>`;
const T=(p,label,c=I,size=17,anchor='middle')=>`<text transform="translate(${xy(p)}) scale(1 -1)" y="${size*.34}" text-anchor="${anchor}" font-size="${size}" font-weight="580" fill="${c}" stroke="#f8fbff" stroke-width="3.4" stroke-linejoin="round" paint-order="stroke">${esc(label)}</text>`;
const poly=(pts,col=I,w=2,fill='none',dash='')=>`<polyline points="${pts.map(xy).join(' ')}" stroke="${col}" stroke-width="${w}" stroke-dasharray="${dash}" fill="${fill}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape=(pts,col=I,fill=W,w=1.5)=>poly([...pts,pts[0]],col,w,fill);
const group=(s,p=[0,0],a=0,k=1)=>`<g transform="translate(${xy(p)}) rotate(${a/D}) scale(${k})">${s}</g>`;
function arrow(a,b,col=E,w=3,label=''){
 const l=len(S(b,a));if(l<.002)return '';
 const q=K(unit(S(b,a)),min(12,l*.4)),u=S(b,q),v=K(normal(q),.42);
 return line(a,u,col,w)+shape([b,A(u,v),S(u,v)],col,col)+ (label?T(A(b,K(unit(q),16)),label,col,16):'')
}
const arc=(o,r,t1,t2,c=F,w=2,d='')=>poly(seq(61,(_,u)=>ray(o,r,t1+(t2-t1)*u)),c,w,'none',d);
function turn(o,r,t,dir=1,c=B){return arc(o,r,t,t+dir*.98,c,3)+arrow(ray(o,r,t+dir*.95),ray(o,r,t+dir*1.19),c,3)}
function pin(p,r=12,col=I){return C(p,r,'url(#washer)',col,1.5)+C(p,r*.77,'#f5f9ff',F,1.2)+shape(seq(6,i=>ray(p,r*.39,PI*i/3+.5)),I,I,.5)}
function bar(a,b,c=B,w=23){return machined(a,b,c,w)}
function base([x,y],size=1){return group(shape([[-22,-22],[0,10],[22,-22]],I,'#d9e2ee')+line([-26,-22],[26,-22],I,3)+seq(8,i=>line([i*6-18,-24],[i*6-23,-29],F,1.5)).join(''),[x,y],0,size)}
function wheel(o,r,c,t=0){
 return C(o,r,c+'16',c,3)+seq(5,i=>line(o,ray(o,r*.88,t+TAU*i/5),c,5)).join('')+C(ray(o,r*.76,t),5,W,c)+pin(o,min(12,r/4))
}
function guide(a,b,c=F){return vis.guide?line(a,b,c,1.6,'6 6'):''}
function dimension(a,b,label,c=I){
 if(!vis.dim)return '';
 const q=K(unit(normal(S(b,a))),6);return line(a,b,c,1.35)+line(A(a,q),S(a,q),c,1.5)+line(A(b,q),S(b,q),c,1.5)+T(mix(a,b),label,c,16)
}
function tag(o,label,delta=[0,26],c=I){return vis.names?T(A(o,delta),label,c):''}
function hit(o,fn,r=27,tip='拖动调节'){
 const n=zone.push(fn)-1;return `<g data-grab="${n}" style="cursor:grab"><title>${esc(tip)}</title>${C(o,r,'transparent','transparent',0)}</g>`
}
function turnHit(o,pt,offset=0,f=1){return hit(pt,q=>({u:mod((ang(S(q,o))-offset)/f)/TAU}))}
const part=(name,s,tip)=>`<g data-part="${esc(name)}" style="cursor:pointer;opacity:${hoverPart&&hoverPart!==name?.33:1}"><title>${esc(tip||name)}</title>${s}</g>`;
function fit(pts,center=mid,w=545,h=260){
 const X=pts.map(a=>a[0]),Y=pts.map(a=>a[1]),o=[(min(...X)+max(...X))/2,(min(...Y)+max(...Y))/2],k=min(w/(max(...X)-min(...X)||1),h/(max(...Y)-min(...Y)||1));
 return Object.assign(p=>A(center,K(S(p,o),k)),{k})
}
function frame(content,scale=1){
 return `<g transform="translate(0 400) scale(1 -1)" font-family="system-ui, sans-serif">${vis.axes?arrow([40,40],[100,40],F,2,'x')+arrow([40,40],[40,100],F,2,'y'):''}${content}</g>`
}
function timeline(rows,u,x=172,y=165,w=456,h=33){
 let s='';
 rows.forEach(([label,start,span,c],i)=>{
  let Y=y-i*h;
  s+=T([x-14,Y],label,I,15,'end')+rect([x+w/2,Y],w,h*.52,'#e4ebf5','none');
  for(let a of [start,start-360]){let b=max(a,0),e=min(a+span,360);if(e>b)s+=rect([x+(b+e)/720*w,Y],(e-b)/360*w,h*.52,c,'none',3)}
 });
 for(let i=0;i<=4;i++)s+=T([x+w*i/4,y+26],i*90+'°',I,14);
 return s+line([x+u*w,y+12],[x+u*w,y-(rows.length-.5)*h],E,2)
}
function projector(o,spin=0){
 let a=cam3.yaw-(cam3.follow?spin:0),b=cam3.tilt;
 return ([x,y,z])=>{let X=x*cos(a)-y*sin(a),Y=x*sin(a)+y*cos(a);
 let k=cam3.zoom*(cam3.ortho?1:850/max(300,850+Y*cos(b)-z*sin(b)));
 return A(o,[X*k,(Y*sin(b)+z*cos(b))*k])}
}
function solid(P,pos,r1,r2,h,c,n=36,axis=2,twist=0){
 function loop(r,z,t){
  return seq(n+1,i=>{let a=TAU*i/n+t,x=r*cos(a),y=r*sin(a);
   return P((axis===2?[x,y,z]:axis===0?[z,y,x]:[x,z,y]).map((v,j)=>v+pos[j]))})
 }
 const a=loop(r1,-h/2,0),b=loop(r2,h/2,twist),end=cam3.cut?floor(n*.74):n;
 let out=shape(a.slice(0,end+1),c,c+'50');
 for(let i=0;i<end;i++)out+=shape([a[i],a[i+1],b[i+1],b[i]],c,c+(i%2?'88':'bc'),.65);
 return `<g opacity="${cam3.alpha?.42:1}">${out+shape(b.slice(0,end+1),c,c+'65')+line(P(pos),b[0],c,3)}</g>`
}
function triad(){const p=projector([72,70]);return ['x','y','z'].map((k,i)=>arrow(p([0,0,0]),p([0,1,2].map(j=>j===i?42:0)),palette[i],2,'+'+k)).join('')}

// Machined faces share one set of local gradients, also included in exported SVG.
const metalDefs=[B,G,O,V,I,E,F].map(c=>`<linearGradient id="alloy${c.slice(1)}" x1="0" x2="0" y1="0" y2="1">
<stop stop-color="#142a49"/><stop offset=".09" stop-color="${c}"/><stop offset=".82" stop-color="${c}"/><stop offset=".96" stop-color="#ffffff"/><stop offset="1" stop-color="${c}"/></linearGradient>
<linearGradient id="wheel${c.slice(1)}" x1="0" x2=".18" y1=".07" y2="1">
<stop stop-color="${c}" stop-opacity=".52"/><stop offset=".55" stop-color="${c}" stop-opacity=".18"/><stop offset="1" stop-color="${c}" stop-opacity=".38"/></linearGradient>`).join('')+
`<linearGradient id="washer" x1=".25" y1="0" x2=".73" y2="1"><stop stop-color="#707f97"/><stop offset=".33" stop-color="#e5ebf5"/><stop offset=".57" stop-color="#c6d7e6"/><stop offset="1" stop-color="#fff"/></linearGradient>`;
function machined(a,b,c,w){
 const n=len(S(b,a)),h=w*.5,l=min(n*.25,w*.81);
 if(!n||w<10||![B,G,O,V,I,E,F].includes(c))return line(a,b,c,w);
 return group(`<rect x="${-h}" y="${-h-1.6}" width="${n+w}" height="${w}" rx="${h}" fill="#213854aa"/>
 <rect x="${-h}" y="${-h}" width="${n+w}" height="${w}" rx="${h}" fill="url(#alloy${c.slice(1)})" stroke="${c}" stroke-width="1.4"/>`+
 (n>w*1.8?line([l,-1],[n-l,-1],'#ffffff85',w*.37)+line([l,.5],[n-l,.5],'#10396355',w*.32):''),a,ang(S(b,a)))
}
