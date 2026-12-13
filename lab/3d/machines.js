'use strict';
// Local right-handed frame, y up, z toward the viewer. All examples use normalized drawing units.
const {PI,sin,cos,sqrt,hypot,atan2,acos,asin,tan,min,max,abs,floor,round}=Math;
const TAU=2*PI,rad=PI/180,vec=(...v)=>new T.Vector3(...v);
const repeat=(n,f)=>{for(let i=0;i<n;i++)f(TAU*i/n,i)};
const ease=u=>(1-cos(PI*max(0,min(1,u))))/2,fmt=(x,d=1)=>Number(x.toFixed(d)).toString();
const blue=0x1762dc,gold=0xf29b24,green=0x009985,steel=0xa5b2c6,silver=0xd4dde9,ink=0x24334a,black=0x111c2b,light=0xe4ebf3,red=0xf35c34;
const machines=[];
function kit(){
 const root=new T.Group(),parts=[],colors=new Map();
 function plane(role,shift=[0,0,0],cover=false){
  const p=group(root);p.userData={role,shift:vec(...shift),cover};parts.push(p);return p
 }
 function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
 function add(p,g,c,x=0,y=0,z=0){
  if(!colors.has(c)){
   const painted=[blue,green,gold,red].includes(c);
   colors.set(c,new T.MeshStandardMaterial({color:c,roughness:painted?.29:.335,metalness:painted?.32:(c===ink||c===black)?.48:.66,side:T.DoubleSide}))
  }
  const a=new T.Mesh(g,colors.get(c));a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;p.add(a);return a
 }
 function box(p,c,x,y,z,w,h,d,r=.055){return add(p,new T.RoundedBoxGeometry(w,h,d,1,r),c,x,y,z)}
 function cyl(p,c,x,y,z,r,d,axis='z',n=48){
  const a=add(p,new T.CylinderGeometry(r,r,d,r>1.5&&n===48?80:n),c,x,y,z);
  if(axis==='z')a.rotation.x=PI/2;if(axis==='x')a.rotation.z=-PI/2;return a
 }
 function orb(p,c,x,y,z,r){return add(p,new T.SphereGeometry(r,28,18),c,x,y,z)}
 function path(points,Type=T.Shape){
  const s=new Type();s.moveTo(...points[0]);for(const pt of points.slice(1))s.lineTo(...pt);s.closePath();return s
 }
 const hole=(shape,x,y,r)=>{const h=new T.Path();h.absarc(x,y,r,0,TAU,true);shape.holes.push(h)};
 function cut(p,c,x,y,z,s,d,bevel=.022){
  const g=new T.ExtrudeGeometry(s,{depth:d-2*bevel,curveSegments:48,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2});
  return add(p,g,c,x,y,z-d/2+bevel)
 }
 function ring(p,c,x,y,z,r,b,d,bev=.018){
  const s=new T.Shape();s.absarc(0,0,r,0,TAU,false);if(b>0)hole(s,0,0,b);return cut(p,c,x,y,z,s,d,bev)
 }
 function rim(p,c,x,y,z,r,t=.03){return add(p,new T.TorusGeometry(r,t,10,64),c,x,y,z)}
 function bolt(p,x,y,z,r=.115,c=silver){
  cyl(p,c,x,y,z,r,.08,'z',20);cyl(p,black,x,y,z+.042,r*.5,.006,'z',6)
 }
 function line(p,c,a,b,r){
  const v=vec(...a),w=vec(...b),l=v.distanceTo(w),mid=v.clone().lerp(w,.5);
  const f=cyl(p,c,mid.x,mid.y,mid.z,r,l,'y',24);f.quaternion.setFromUnitVectors(vec(0,1,0),w.sub(v).normalize());return f
 }
 function tube(p,c,pts,r,closed=false){
  return add(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>vec(...v)),closed),max(20,pts.length*2),r,8,closed),c)
 }
 function helix(p,c,x,y,z,r,h,turns,thick){
  const pts=Array.from({length:Math.ceil(turns*16)+1},(_,i,a)=>i);
  const data=pts.map(i=>{const u=i/(pts.length-1),a=-u*TAU*turns;return [x+r*cos(a),y+u*h,z+r*sin(a)]});
  return tube(p,c,data,thick)
 }
 function gear(p,c,x,y,z,n,m,d,bore,internal=false){
  const r=n*m/2,rb=r*cos(20*rad),ra=r+(internal?-1:1)*m,rf=r+(internal?1.23:-1.23)*m;
  const inv=r=>{const a=acos(min(1,rb/r));return tan(a)-a};
  const flank=v=>PI/(2*n)+(internal?-1:1)*(inv(r)-inv(v))-.008*m/r;
  const points=[];
  repeat(n,a=>{
   function pt(radius,t){points.push([radius*cos(a+t),radius*sin(a+t)])}
   pt(rf,-PI/n);pt(rf,-flank(rf));
   for(let i=0;i<=5;i++){let v=rf+(ra-rf)*i/5;pt(v,-flank(v))}
   for(let i=5;i>=0;i--){let v=rf+(ra-rf)*i/5;pt(v,flank(v))}
  });
  let s;
  if(internal){s=new T.Shape();s.absarc(0,0,rf+.245,0,TAU,false);s.holes.push(path(points.reverse(),T.Path))}
  else{s=path(points);hole(s,0,0,bore);if(r>1.12)repeat(6,a=>hole(s,r*.61*cos(a),r*.61*sin(a),r*.133))}
  return cut(p,c,x,y,z,s,d,.003)
 }
 function plate(p,c,x,y,z,w,h,thick=.25){
  box(p,c,x,y,z,w,h,thick,.105);
  for(const i of [-1,1])for(const j of [-1,1])bolt(p,x+i*(w/2-.25),y+j*(h/2-.25),z+thick/2+.03,.1)
 }
 return {root,parts,plane,group,box,cyl,orb,path,hole,cut,ring,rim,bolt,line,tube,helix,gear,plate}
}
// 1 — wheel hub bearing. Pitch radius R, ball radius b. Two no-slip contact conditions.
machines.push({
 key:'bearing',name:'轮毂轴承',topic:'滚动连接',task:'内圈转一周，钢球会跟着绕一周吗？',
 trick:'盯住带标记的钢球。它一边自转，一边沿滚道公转。保持架把相邻的球隔开。',
 roles:['旋转内圈','滚动体','保持架'],details:['内圈随轮轴旋转，外圈固定。','接触理想无滑动。钢球上的黑点表示自转。','保持架跟随球心公转，速度低于内圈。'],
 adjust:['钢球数','8 颗','10 颗'],read:'保持架转角',start:.18,size:5.8,view:[.52,.31],floor:-2.42,seconds:6,
 build(k,alt){
  const {plane,group,ring,rim,orb,cyl,bolt}=k,n=alt?10:8,R=1.55,b=.395;
  const stat=plane(-1,[0,0,-1.4]),input=group(plane(0,[0,0,1.7])),cage=group(plane(2,[0,0,.91],true)),train=group(plane(1)),balls=[];
  ring(stat,steel,0,0,0,2.4,R+b+.012,.95,.012);rim(stat,silver,0,0,.475,2.33,.023);rim(stat,ink,0,0,.475,2.1,.021);
  ring(stat,ink,0,0,-.44,2.17,1.952,.11);
  ring(input,blue,0,0,0,R-b-.012,.69,1.12,.012);ring(input,silver,0,0,0,.77,.64,1.15);
  rim(input,ink,0,0,.56,1.068,.017);cyl(input,light,0,.91,.575,.064,.05);
  for(const sign of [-1,1])ring(cage,green,0,0,.435*sign,1.66,1.44,.069);
  repeat(n,a=>{
   const q=group(train,R*cos(a),R*sin(a),0);balls.push(q);orb(q,gold,0,0,0,b);cyl(q,ink,.25,0,.297,.061,.046);
   const v=a+PI/n,x=R*cos(v),y=R*sin(v);
   cyl(cage,green,x,y,0,.121,.916);bolt(cage,x,y,.48,.088)
  });
  return t=>{const w=t*(R-b)/(2*R);input.rotation.z=t;train.rotation.z=cage.rotation.z=w;for(const q of balls)q.rotation.z=-t*(R-b)/(2*b)-w;return fmt(w/rad)+'°'}
 }
});
// 2 — sliding jaw / screw. One local length unit = 20 mm.
machines.push({
 key:'vise',name:'平口台钳',topic:'螺旋进给',task:'同样转动手柄两圈，活动钳口能前进多远？',
 trick:'手柄带动丝杠旋转。丝杠穿过固定螺母，前端推着活动钳口沿两条平行导轨移动。',
 roles:['横向手柄','进给丝杠','活动钳口'],details:['手柄会随丝杠一起前进和后退。','金色螺纹在支座内转动。导程是每转一圈的轴向位移。','导轨限制钳口旋转，使它只沿夹紧方向移动。'],
 adjust:['丝杠导程','4 mm','8 mm'],read:'钳口前进',start:.26,size:6.2,view:[.68,.49],floor:-1.55,seconds:9,
 build(k,alt){
  const {plane,group,cyl,helix,box,bolt,orb}=k,L=alt?.4:.2;
  const stat=plane(-1,[0,-.46,0]),jaw=plane(2,[0,1.3,0]),drive=group(plane(0,[1.56,0,0])),shaft=group(plane(1,[.4,0,0]));
  box(stat,ink,-.59,-1.08,0,6.32,.48,2.75,.12);
  for(const s of [-1,1]){
   box(stat,steel,-.62,-.74,.89*s,5.82,.31,.38);
   for(const x of [-3.35,2.18]){
    cyl(stat,silver,x,-.79,1.14*s,.13,.14,'y',6);
    cyl(stat,black,x,-1.42,1.065*s,.233,.215,'y')
   }
  }
  box(stat,steel,-3,.04,0,.78,1.99,2.32,.13);
  box(stat,ink,-2.56,.74,0,.16,.67,2.35,.03);
  box(stat,steel,1.83,-.33,0,.86,1.25,1.54,.13);cyl(stat,ink,1.84,-.08,0,.38,1.04,'x');
  box(jaw,green,0,.12,0,.83,1.81,2.28,.12);box(jaw,ink,-.47,.74,0,.15,.67,2.33,.03);
  for(const x of [-3,0])for(const z of [-.75,.75])cyl(x?stat:jaw,silver,x,1.05,z,.108,.1,'y',6);
  for(let i=0;i<2;i++)bolt(jaw,0,.24-i*.55,1.17);
  for(let i=0;i<=20;i++){const x=-1.963+i*.1;box(stat,silver,x,-1.01,1.377,.014,i%5?.063:.143,.012,.003)}
  box(jaw,green,0,-.89,1.191,.151,.296,.273,.034);
  cyl(shaft,gold,2.35,0,0,.208,4.2,'x');
  const thread=group(shaft,.4,0,0);thread.rotation.z=-PI/2;helix(thread,gold,0,0,0,.231,3.88,3.88/L,.049);
  cyl(drive,blue,0,0,0,.36,.69,'x');cyl(drive,steel,0,0,0,.079,2.56,'y');
  for(const y of [-1.3,1.3])orb(drive,blue,0,y,0,.16);
  return t=>{const turns=1-cos(t),dx=-turns*L;
   jaw.position.x=dx;shaft.position.set(dx,-.08,0);drive.position.set(dx+4.54,-.08,0);
   shaft.rotation.x=drive.rotation.x=-TAU*turns;
   return fmt(-20*dx)+' mm'}
 }
});
// 3 — open belt. Belt points follow the common external tangents and the two wrap arcs.
machines.push({
 key:'belt',name:'台钻带轮',topic:'带传动',task:'换一个更大的从动带轮，钻轴转得更快还是更慢？',
 trick:'看带面标记经过上下两条直边。忽略打滑时，两轮的轮缘线速度一致，直径大的轮每秒转过的角度更小。',
 roles:['电机带轮','传动带','钻轴带轮'],details:['小带轮与电机输出轴同轴。','开口带绕过两轮，两段直边都是外公切线。','从动带轮带着钻轴转动。白色刻线方便数圈。'],
 adjust:['大轮直径','小轮的 2 倍','小轮的 1.5 倍'],read:'钻轴转角',start:.13,size:5.85,view:[.22,.45],floor:-1.92,seconds:5.6,
 build(k,alt){
  const {plane,group,cyl,ring,box,rim,bolt,tube,plate}=k;
  const a=.84,b=a*(alt?1.5:2),D=4.55,A=-2.63,B=A+D;
  const left=group(plane(0,[0,0,.83]),A,0,0),right=group(plane(2,[0,0,.83]),B,0,0),belt=plane(1,[0,0,1.64]),back=plane(-1,[0,0,-.82]);
  plate(back,steel,0,0,-1,7.7,3.14,.26);
  for(const [p,r,x,c] of [[left,a,A,blue],[right,b,B,green]]){
   cyl(back,ink,x,0,-.58,.6,.6);cyl(p,silver,0,0,-.27,.245,1.79);
   ring(p,c,0,0,0,r-.04,.26,.46);
   for(const s of [-1,1])ring(p,c,0,0,.238*s,r+.055,.24,.056,.009);
   ring(p,steel,0,0,.31,.49,.25,.18);rim(p,ink,0,0,.27,r*.8,.017);
   box(p,light,0,r*.73,.28,.068,r*.42,.044,.01);bolt(p,0,0,.65,.17);
   repeat(3,t=>bolt(p,.372*cos(t),.372*sin(t),.42,.065))
  }
  const h=acos((a-b)/D),l=sqrt(D*D-(b-a)**2),L=2*l+2*a*(PI-h)+2*b*h;
  const point=(v,z=0)=>{
   v=((v%L)+L)%L;
   if(v<l)return [A+a*cos(h)+v*sin(h),a*sin(h)-v*cos(h),z];v-=l;
   if(v<2*b*h)return [B+b*cos(h-v/b),b*sin(h-v/b),z];v-=2*b*h;
   if(v<l)return [B+b*cos(h)-v*sin(h),-b*sin(h)-v*cos(h),z];v-=l;
   return [A+a*cos(-h-v/a),a*sin(-h-v/a),z]
  };
  for(const z of [-.144,-.048,.048,.144])tube(belt,ink,Array.from({length:108},(_,i)=>point(i*L/108,z)),.071,true);
  const marks=Array.from({length:13},()=>cyl(belt,gold,0,0,0,.083,.39,'z',10));
  return t=>{left.rotation.z=-t;right.rotation.z=-t*a/b;marks.forEach((q,i)=>q.position.set(...point(i*L/marks.length+t*a)));return fmt(t*a/b/rad)+'°'}
 }
});

// 4 — overhead cam and spring-loaded valve. Eccentric circle and a translating roller.
machines.push({
 key:'valve',name:'气门配气',topic:'凸轮与从动件',task:'凸轮轴的中心没动，为什么气门会上下移动？',
 trick:'轴心和圆盘的几何中心错开了一段距离。圆盘下压滚子，回转时弹簧推动气门复位。选更大的偏心距再看最大开度。',
 roles:['偏心凸轮','滚子挺柱','气门与弹簧'],details:['蓝盘绕银色轴心旋转，白点标出偏心方向。','金色滚子始终与圆盘外切，挺柱只能上下移动。','弹簧上端跟随挺柱，下端支承在固定座上。气门向下打开。'],
 adjust:['偏心距','3 mm','6 mm'],read:'气门升程',start:.24,size:6.85,view:[.41,.14],floor:-2.93,seconds:5.5,
 build(k,alt){
  const {plane,group,box,cyl,ring,rim,bolt,helix,plate}=k;
  const e=alt?.36:.18,r=1.03,b=.285,Y=1.51,back=plane(-1,[0,0,-1.26]),cam=group(plane(0,[0,0,.94]),0,Y,0),follower=group(plane(1,[0,.32,0])),valve=group(plane(2,[0,-.93,0]));
  plate(back,steel,0,-.04,-.99,2.48,5.63,.25);cyl(back,ink,0,Y,-.62,.64,.58);
  const disk=group(cam,0,e,0);
  cyl(disk,blue,0,0,0,r,.63);rim(disk,silver,0,0,.32,.94,.015);cyl(cam,steel,0,0,0,.34,1.14);bolt(cam,0,0,.604,.21);cyl(disk,light,0,.813,.33,.076,.05);
  const roller=group(follower);
  cyl(roller,gold,0,0,0,b,.58);cyl(roller,ink,.153,0,.292,.032,.012);
  for(const z of [-.34,.34])box(follower,gold,0,-.211,z,.39,.74,.105,.05);
  bolt(follower,0,0,.435,.143);
  cyl(follower,gold,0,-.535,0,.51,.117,'y');
  cyl(valve,green,0,-1.52,0,.133,2.1,'y');cyl(valve,green,0,-2.58,0,.63,.155,'y');
  const spring=group(plane(2,[.98,0,0]),0,-1.615,0);
  helix(spring,steel,0,0,0,.375,1,6,.052);
  box(back,ink,0,-1.715,-.67,1.23,.18,.735);
  const guide=group(back,0,-1.714,0);guide.rotation.x=PI/2;ring(guide,silver,0,0,0,.585,.16,.184);
  const seat=group(back,0,Y+e-r-b-2.414,0);seat.rotation.x=PI/2;ring(seat,ink,0,0,0,.79,.41,.17);box(back,ink,0,Y+e-r-b-2.414,-.78,.8,.15,.35);
  const ref=Y+e-r-b;
  return t=>{
   cam.rotation.z=t;
   const y=Y+e*cos(t)-sqrt((r+b)**2-e**2*sin(t)**2);
   const alpha=asin(e*sin(t)/(r+b));
   roller.rotation.z=-(t*r-(r+b)*alpha)/b;
   follower.position.y=valve.position.y=y;spring.scale.y=y-.59+1.615;
   return fmt((ref-y)/.06)+' mm'
  }
 }
});
// 5 — pinion and translating rack. The straight flank matches the 20-degree pressure angle.
machines.push({
 key:'rack',name:'齿条转向器',topic:'齿轮齿条',task:'方向轴左右转动，横拉杆如何改变移动方向？',
 trick:'看小齿轮下方的啮合处。转动相同的角度，换用齿数更多、模数相同的齿轮，齿条移动的距离更大。',
 roles:['输入轴','小齿轮','齿条与拉杆'],details:['手轮和小齿轮刚性相连，同角度转动。','齿轮的分度圆与齿条的分度线作纯滚动。','齿条沿导轨左右滑动。这里单独展示转向器内部，省略车轮和转向节。'],
 adjust:['齿轮齿数','18 齿','24 齿'],read:'齿条位移',start:.13,size:6.25,view:[.28,.36],floor:-1.98,seconds:7,
 build(k,alt){
  const {plane,group,cyl,box,gear,path,cut,ring,bolt,plate}=k,m=.134,n=alt?24:18,r=n*m/2,y=-.88;
  const stat=plane(-1,[0,0,-1.15]),g=group(plane(1,[0,.95,0]),0,y+r,0),rack=group(plane(2,[0,-.72,0])),hub=group(plane(0,[0,0,1.25]),0,y+r,0);
  plate(stat,steel,0,-.15,-.78,6.9,3.39,.22);
  gear(g,gold,0,0,0,n,m,.69,.318);cyl(hub,blue,0,0,.25,.312,1.91);
  ring(hub,blue,0,0,.94,.86,.74,.136);
  repeat(3,a=>{const b=group(hub);b.rotation.z=a;box(b,blue,.48,0,.94,.635,.124,.116)});
  bolt(hub,0,0,1.235,.222);cyl(hub,silver,0,.798,1.019,.048,.027);
  const pts=[],P=PI*m;
  for(let i=-7;i<7;i++){
   const x=P*(i+.5),v=P/4+m*1.22*tan(20*rad),w=P/4-m*tan(20*rad);
   pts.push([x-v,y-1.22*m],[x-w,y+m],[x+w,y+m],[x+v,y-1.22*m]);
  }
  pts.push([7*P,y-.56],[-7*P,y-.56]);cut(rack,green,0,0,0,path(pts),.64,.004);
  cyl(rack,steel,0,y-.36,0,.164,7.07,'x');
  for(let s of [-1,1]){
   box(stat,ink,s*2.22,y-.655,-.05,.66,.171,.998);box(stat,silver,s*2.22,y-.381,.41,.66,.531,.166);bolt(stat,s*2.22,y-.38,.536,.115);
   cyl(rack,green,s*3.42,y-.34,0,.247,.22,'x')
  }
  for(let i=-12;i<=12;i++){box(stat,i===0?red:light,i*.18,y-.767,-.54,.013,i%4?.074:.144,.053,.004)}
  box(rack,ink,0,y-.455,.342,.089,.217,.042,.011);
  const a0=(n%4?PI/n:0);
  return t=>{const theta=.66*sin(t);g.rotation.z=theta+a0;hub.rotation.z=theta;rack.position.x=r*theta;return fmt(20*r*theta)+' mm'}
 }
});
// 6 — fixed annulus. The three planet axes are evenly spaced. All three meshes share module m.
machines.push({
 key:'planet',name:'行星减速器',topic:'轮系与减速',task:'三个行星轮都在自转，谁把它们的公转传到输出轴？',
 trick:'观察绿色行星架上的轴销。齿圈锁在机壳上，行星架把三根销轴的运动汇合到中心输出轴。试着拆开前后两层。',
 roles:['太阳轮','行星轮组','行星架'],details:['内侧蓝色太阳轮由背后的输入轴驱动。灰色内齿圈固定。','金色行星轮同时与太阳轮、内齿圈啮合，在自转的同时绕中心公转。','三个销轴的位置由绿色行星架保持。中央短轴就是减速后的输出端。'],
 adjust:['太阳轮 / 行星轮','18 / 18 齿','24 / 15 齿'],read:'行星架转角 · 减速比',start:.21,size:6.24,view:[.46,.32],floor:-2.75,seconds:5.6,
 build(k,alt){
  const {plane,group,gear,ring,rim,cyl,bolt,box}=k,S=alt?24:18,P=alt?15:18,R=54,m=.078,dist=(S+P)*m/2;
  const stat=plane(-1,[0,0,-1.3]),sun=group(plane(0,[0,0,-.37])),orbit=group(plane(1,[0,0,.54])),arm=group(plane(2,[0,0,1.67],true)),wheels=[];
  gear(stat,steel,0,0,0,R,m,.65,0,true).rotation.z=P%2?PI/R:0;
  ring(stat,ink,0,0,-.478,2.615,1.98,.31);ring(stat,ink,0,0,.039,2.615,2.442,.692);
  rim(stat,silver,0,0,.39,2.573,.031);rim(stat,ink,0,0,.339,2.326,.016);
  repeat(12,a=>bolt(stat,2.329*cos(a),2.329*sin(a),.358,.079,ink));
  gear(sun,blue,0,0,0,S,m,.573,.27);
  cyl(sun,blue,0,0,-.48,.263,1.67);bolt(sun,0,0,.369,.166);
  cyl(sun,light,0,S*m*.34,.309,.046,.041);
  repeat(3,a=>{
   const x=dist*cos(a),y=dist*sin(a),wheel=group(orbit,x,y,0);
   wheels.push([wheel,a]);gear(wheel,gold,0,0,0,P,m,.568,.172);ring(wheel,ink,0,0,.225,.237,.155,.146,.008);rim(wheel,gold,0,0,.285,P*m*.317,.014);
   cyl(wheel,ink,0,P*m*.338,.298,.053,.021);
   const beam=group(arm);beam.rotation.z=a;
   box(beam,green,dist/2,0,.541,dist+.23,.273,.194,.085);
   cyl(beam,green,dist,0,.54,.251,.226);cyl(beam,silver,dist,0,.142,.144,1.117);bolt(beam,dist,0,.721,.125);
  });
  cyl(arm,green,0,0,.573,.405,.315);cyl(arm,green,0,0,1.004,.252,.623);box(arm,silver,.24,0,1.108,.05,.085,.39,.012);
  ring(arm,silver,0,0,.79,.293,.244,.118,.008);bolt(arm,0,0,1.326,.147);
  const H=1+R/S;
  return t=>{
   const h=t/H;sun.rotation.z=t;arm.rotation.z=orbit.rotation.z=h;
   for(const [wheel,a] of wheels)wheel.rotation.z=(PI+P*PI+(P+S)*a-S*(t-h))/P;
   return fmt(h/rad)+'° · '+fmt(H,2)+' ∶ 1'
  }
 }
});
// 7 — external Geneva drive. The radial slot follows the pin during engagement only.
machines.push({
 key:'geneva',name:'槽轮分度台',topic:'间歇定位',task:'电机一直转，为什么工作台会停下来等下一件工件？',
 trick:'金色拨销进入槽后才推动工作台。拨销退出时，锁止盘的圆弧对准槽间凹面，工作台保持位置。',
 roles:['主动拨盘','拨销','槽轮工作台'],details:['蓝色圆盘连续转动。正面锁止弧的缺口给槽轮让位。','拨销沿径向槽滑动，进入和退出的瞬间，工作台的角速度为零。','每次驱动只前进一个工位。改变槽数，比较一步的角度。'],
 adjust:['工位数','4 工位','6 工位'],read:'单次分度',start:.44,size:5.68,view:[.08,.53],floor:-2.17,seconds:6.2,
 build(k,alt){
  const {plane,group,cut,path,cyl,plate,ring,bolt,box}=k,n=alt?6:4,a=PI/n,D=2.97,R=D*cos(a),r=D*sin(a),gap=.139,left=-1.75,right=left+D,lock=.72*r;
  const base=plane(-1,[0,0,-1.22]),drive=group(plane(0,[0,0,-.47]),left,0,0),pin=group(plane(1,[0,0,.511]),left,0,0),wheel=group(plane(2,[0,0,1.41]),right,0,0);
  plate(base,steel,0,0,-.704,7.97,4.47,.24);
  cyl(drive,blue,0,0,-.332,r+.21,.267);cyl(drive,ink,0,0,-.59,.53,.28);for(let i=-1;i<=1;i++){const b=group(drive);b.rotation.z=PI+i*.59;bolt(b,r+.007,0,-.168,.094)}
  const arc=[];for(let i=0;i<=76;i++){const t=PI/2-a+acos((D*D+lock*lock-R*R)/(2*D*lock))+.035;const phi=t+(TAU-2*t)*i/76;arc.push([lock*cos(phi),lock*sin(phi)])}
  arc.push([.074,0]);cut(drive,blue,0,0,.057,path(arc),.46,.012);
  cyl(drive,silver,0,0,.165,.245,.396);bolt(drive,0,0,.406,.157);
  cyl(pin,gold,r,0,.072,gap-.021,.563);cyl(pin,gold,r,0,.352,.149,.068);
  const pts=[];
  // Arc centered halfway between slots. Intersect it with the outer circle.
  const rho=lock+.043,edge=acos(min(1,(D*D+R*R-rho*rho)/(2*D*R))),beta=asin(gap/R);
  repeat(n,v=>{
   const xy=(x,y)=>[x*cos(v)-y*sin(v),x*sin(v)+y*cos(v)];
   const radial=(rr,t)=>xy(rr*cos(t),rr*sin(t));
   for(let i=0;i<=10;i++){const t=PI/2-PI*i/10;pts.push(xy(D-r-.04-gap*cos(t),-gap*sin(t)))}
   pts.push(radial(R,beta));
   for(let j=1;j<=10;j++)pts.push(radial(R,beta+(a-edge-beta)*j/10));
   for(let j=1;j<=40;j++){const q=-edge+2*edge*j/40,rr=D*cos(q)-sqrt(max(0,rho*rho-(D*sin(q))**2));pts.push(radial(rr,a+q))}
   for(let j=1;j<=10;j++)pts.push(radial(R,a+edge+(a-edge-beta)*j/10))
  });
  cut(wheel,green,0,0,.057,path(pts),.389,.009);
  repeat(n,(v,i)=>{
   const u=v+a,x=R*.638*cos(u),y=R*.638*sin(u);
   cyl(wheel,ink,x,y,.27,.229,.064);cyl(wheel,i===0?gold:silver,x,y,.35,.18,.116);bolt(wheel,x,y,.422,.094)
  });
  cyl(wheel,ink,0,0,-.1,.442,.912);ring(wheel,silver,0,0,.319,.414,.168,.163);bolt(wheel,0,0,.424,.176);
  return t=>{
   const f=t/TAU,q=t-TAU*floor(f)-PI,lim=PI/2-a,v=max(-lim,min(lim,q));
   drive.rotation.z=pin.rotation.z=q;
   wheel.rotation.z=PI-atan2(r*sin(v),D-r*cos(v))-floor(f)*2*a;
   return 360/n+'° · '+(abs(q)<lim?'拨动':'停歇')
  }
 }
});

// 8 — universal joint. A is the driving trunnion, B is perpendicular to A and to the driven axis.
machines.push({
 key:'joint',name:'十字轴万向节',topic:'空间传动',task:'两根轴不在一条直线上，转动怎样跨过折角？',
 trick:'把观察角度转到正面，看十字轴的两对轴颈如何分别在两个叉头里摆动。增大轴夹角，输出转速的波动也会更明显。',
 roles:['输入叉','十字轴','输出叉'],details:['蓝色叉头绕水平轴匀速转动。','十字轴两对轴颈始终相互垂直。两对轴颈分别允许叉头相对摆动。','绿色叉头只绕倾斜的输出轴转动。单个万向节两端平均转速相同，瞬时转速会不同。'],
 adjust:['两轴夹角','15°','32°'],read:'输出 / 输入转速',start:.12,size:6.8,view:[.33,.36],floor:-2.79,seconds:7,
 build(k,alt){
  const {plane,group,box,cyl,bolt,ring}=k,beta=(alt?32:15)*rad;
  const input=group(plane(0,[-1.83,0,0])),mount=group(plane(2,[1.83*cos(beta),1.83*sin(beta),0])),out=group(mount),center=group(plane(1));
  mount.rotation.z=beta;
  for(const [p,s,c] of [[input,-1,blue],[out,1,green]]){
   cyl(p,steel,s*2.831,0,0,.445,2.47,'x');cyl(p,c,s*2.112,0,0,.664,.837,'x');
   cyl(p,ink,s*2.58,0,0,.543,.155,'x');cyl(p,c,s*3.62,0,0,.523,.231,'x');
   box(p,silver,s*3.36,.431,0,1.193,.135,.166);
   box(p,c,s*1.68,0,0,.56,2.454,.957,.228);
   for(const j of [-1,1]){
    box(p,c,s*.847,j*.989,0,1.76,.483,.896,.15);
    cyl(p,c,0,j*.989,0,.487,.512,'y');cyl(p,ink,0,j*1.244,0,.364,.123,'y');
    cyl(p,silver,0,j*1.311,0,.283,.074,'y');cyl(p,black,0,j*1.352,0,.104,.022,'y',6);
   }
  }
  box(center,gold,0,0,0,.649,.77,.77,.174);
  for(const axis of ['y','z'])cyl(center,gold,0,0,0,.257,2.37,axis);
  for(const j of [-1,1]){cyl(center,gold,0,j*.56,0,.346,.224,'y');cyl(center,gold,0,0,j*.56,.346,.224)}
  cyl(center,silver,0,0,0,.205,.718,'x');
  const matrix=new T.Matrix4();
  return t=>{
   const A=vec(0,cos(t),sin(t)),B=vec(cos(beta),sin(beta),0).cross(A).normalize(),X=A.clone().cross(B);
   center.quaternion.setFromRotationMatrix(matrix.makeBasis(X,A,B));
   input.rotation.x=t;out.rotation.x=atan2(sin(t),cos(beta)*cos(t))+PI/2;
   return fmt(cos(beta)/(1-(sin(beta)*cos(t))**2),3)
  }
 }
});
// 9 — SCARA with two planar revolute joints, one vertical prismatic joint, and a suction tool.
machines.push({
 key:'robot',name:'SCARA 机械臂',topic:'自动取放',task:'让工件沿直线移动，两节臂需要同时转动吗？',
 trick:'先看吸盘下降和拾取，再从上方观察肘关节。切换搬运路径，比较末端直线插补和两个关节各自插补的差别。',
 roles:['肩关节','肘关节','升降吸盘'],details:['第一轴固定在立柱上，带动蓝色大臂在水平面内转动。','第二轴随大臂移动。两轴协同决定末端的水平位置。','吸盘负责竖直升降。到达工位后才放下工件，吸附状态按动作顺序给定。'],
 adjust:['搬运路径','末端直线','关节插补'],read:'当前动作',start:.246,size:6.75,view:[.64,.48],floor:-1.81,seconds:13,
 build(k,alt){
  const {plane,group,box,cyl,orb,ring,line}=k;
  const base=plane(-1,[0,-.93,0]),shoulder=group(plane(0,[0,.354,0]),-1.73,.655,-.64),elbow=group(plane(1,[0,1.05,0])),wrist=group(plane(2,[0,1.34,0])),part=group(plane(2,[0,0,.52]));
  const L=2.18,H=1.91,p=[-.27,1.59],q=[2.04,-.618];
  box(base,ink,0,-1.633,0,6.03,.313,4.993,.142);
  box(base,steel,0,-1.472,0,5.768,.075,4.739);
  for(const [x,z] of [p,q]){
   cyl(base,ink,x,-1.327,z,.656,.219,'y');cyl(base,steel,x,-1.221,z,.55,.076,'y');
   for(const s of [-1,1])cyl(base,red,x+.503*s,-1.117,z,.046,.162,'y')
  }
  cyl(base,ink,-1.73,-1.244,-.64,.751,.365,'y');cyl(base,silver,-1.73,-.35,-.64,.474,1.581,'y');cyl(base,ink,-1.73,.34,-.64,.495,.246,'y');
  for(const [p,l,c,r] of [[shoulder,L,blue,.424],[elbow,H,gold,.346]]){
   box(p,c,l/2,0,0,l,.51,2*r,.097);cyl(p,c,0,0,0,r+.049,.548,'y');cyl(p,c,l,0,0,r,.518,'y');
   cyl(p,ink,0,.296,0,r-.047,.11,'y');cyl(p,silver,0,.37,0,r-.156,.082,'y');
   box(p,ink,l*.515,.257,0,l*.438,.038,.22,.016);
   for(const z of [-1,1])box(p,light,l*.58,-.052,z*(r+.008),l*.536,.05,.016,.004)
  }
  cyl(shoulder,ink,L,.36,0,.346,.33,'y');cyl(elbow,green,H,0,0,.317,.831,'y');
  cyl(wrist,steel,0,1.492,0,.111,2.717,'y');cyl(wrist,green,0,.186,0,.192,.256,'y');
  cyl(wrist,ink,0,.053,0,.231,.097,'y');cyl(wrist,green,0,2.817,0,.14,.12,'y');
  cyl(part,green,0,0,0,.388,.332,'y');cyl(part,silver,0,.113,0,.407,.077,'y');
  const solve=([x,z])=>{
   x+=1.73;z+=.64;
   const b=acos((x*x+z*z-L*L-H*H)/(2*L*H)),a=atan2(z,x)-atan2(H*sin(b),L+H*cos(b));
   return [a,a+b]
  };
  const begin=solve(p),end=solve(q);
  const coord=(s)=>{const lerp=(x,y)=>x+(y-x)*s;
   const [a,b]=alt?[lerp(begin[0],end[0]),lerp(begin[1],end[1])]:solve([lerp(p[0],q[0]),lerp(p[1],q[1])]);
   const ex=-1.73+L*cos(a),ez=-.64+L*sin(a);
   return {a,b,ex,ez,x:ex+H*cos(b),z:ez+H*sin(b)}
  };
  for(let i=1;i<27;i++){const {x,z}=coord(i/27);cyl(base,green,x,-1.418,z,.037,.025,'y',12)}
  return t=>{
   const phase=t/PI,u=phase-floor(phase),back=floor(phase)%2!==0;
   const h=ease((u-.055)/.105)-ease((u-.72)/.16),s=ease((u-.16)/.56),{a,b,ex,ez,x,z}=coord(back?1-s:s);
   shoulder.rotation.y=-a;elbow.position.set(ex,1.342,ez);elbow.rotation.y=-b;
   part.position.set(x,-1.014+h*.978,z);
   const retreat=.17*(1-ease(u/.055))+ease((u-.905)/.095)*.17;
   wrist.position.set(x,part.position.y+.166+retreat,z);
   return u<.055?'吸取':u<.16?'提起':u<.72?'搬运':u<.88?'下降':'释放'
  }
 }
});
