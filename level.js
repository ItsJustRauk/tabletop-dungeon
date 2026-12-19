/* The Ogre's Cellar: map, rooms, loot and set dressing.
   Kept apart from index.html so the dungeon can change without touching game logic.

   Map key
   #  wall           .  floor          +  door          H  hero start
   g  skeleton minion  a  skeleton archer  B  skeleton warrior  s  skeleton mage
   o  orc            O  Grukk (boss)
   $  treasure chest G  altar with the Holy Grail
   T  throne         P  pillar (blocks sight)   k  sarcophagus
   t  table          c  crates and barrels      b  brazier
*/
window.LEVEL=(()=>{
const map=[
"####################################",
"#.....$.####..........###.........$#",
"#.......####..g.....a.###...s......#",
"#.HH....+..+..........###..P....P..#",
"#.HH....+..+....tt....+.+..........#",
"#.......+..+..........+.+....kk....#",
"#.......####.......g..+.+..........#",
"#cc....c####.........c###..P..B.P..#",
"############c........c###.g......s.#",
"#########################..........#",
"#############################+++####",
"#############################...####",
"#................a..#########+++####",
"#.G.................####...........#",
"#.....P....P....P...####.........a.#",
"#.......g.........b.####...o.......#",
"#...................+..+...........#",
"#.T.O...............+..+....tt.....#",
"#...................+..+...........#",
"#.......g.........b.####.......o...#",
"#.....P....P....P...####...........#",
"#.$.................####.g........c#",
"#...................####$........cc#",
"####################################"];

// Rooms in the order the party walks through them. r = [x0,y0,x1,y1] inclusive.
const rooms=[
 {id:'R1',name:'The Cellar Stairs',r:[1,1,7,7],floor:[.78,.72,.64],intro:'Damp steps lead down into the dark. Something glints in the corner.'},
 {id:'R2',name:'The Guardroom',r:[12,1,21,8],floor:[.72,.68,.62],intro:'Bones rattle over a dice game that never ended.'},
 {id:'R3',name:'The Bone Crypt',r:[25,1,34,9],floor:[.6,.66,.7],intro:'Cold green light. The dead here do not rest.'},
 {id:'R4',name:'The Orc Barracks',r:[24,13,34,22],floor:[.74,.64,.54],intro:'Sour ale and old blood. Grukk\'s orcs sleep with their axes.'},
 {id:'R5',name:'The Ogre\'s Throne',r:[1,12,19,22],floor:[.7,.6,.56],intro:'Grukk the Ogre Chief rises from his throne. Behind him, a golden light.'}];

// Loot. Fixed values, no dice, so online games stay in sync.
// fx: ac = armour class bonus, hp = max HP bonus (also heals that much),
//     healAll = heal every hero, fullHeal = heal and revive everyone, rest = extra short rest
const loot={
 '6,1':{gold:25,item:'Garnet Locket',desc:'+5 max HP',fx:{hp:5}},
 '34,1':{gold:90,item:'Ruby Ring of Protection',desc:'+1 AC',fx:{ac:1}},
 '24,22':{gold:60,item:'Emerald Brooch and a crate of healing potions',desc:'+6 max HP, the party heals 10 HP and gains a short rest',fx:{hp:6,healAll:10,rest:1}},
 '2,21':{gold:300,item:'Grukk\'s Golden Crown',desc:'+1 AC',fx:{ac:1}},
 '2,13':{gold:0,item:'The Holy Grail',desc:'The party is fully healed',fx:{fullHeal:1},grail:1}};

const BLOCK='$GTktcb';   // can't stand here, can see past
const SOLID='#P';        // walls and pillars block sight and movement

/* ---------- set dressing ---------- */
function decorate(A){
 const {THREE,props,scene,mat,wx,wz,W,H,torchLights}=A;
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647; // same props for everyone
 const at=(x,y)=>map[y]&&map[y][x];
 const floorAt=(x,y)=>{const c=at(x,y);return c&&!SOLID.includes(c)};
 // painted-miniature palette: muted, matte, drybrushed stone and dark wood
 const sm=(h,map,k=.03)=>{const m=mat(h,{r:.92,map});if(map){m.bumpMap=map;m.bumpScale=k}return m};
 const M={wood:mat('#5a3b24',{r:.9}),dark:mat('#2e2118',{r:.92}),iron:mat('#4a4a4c',{m:.55,r:.55}),gold:mat('#c99a3e',{m:.85,r:.35}),
  stone:sm('#a8a298',A.stoneMap),pale:sm('#c4bdb0',A.slabMap,.02),bone:mat('#d9cfb4',{r:.8}),red:mat('#6e1818',{r:.95,side:THREE.DoubleSide}),
  rug:mat('#5a1414',{r:.98}),rugT:mat('#b08a3e',{r:.7,m:.2}),web:mat('#d8d8d8',{t:1,o:.22,side:THREE.DoubleSide})};
 M.web.depthWrite=false;
 const box=(w,h,d,m,x,y,z,p=props)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o};
 const cyl=(rt,rb,h,m,x,y,z,seg=14,p=props)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o};
 const light=(hex,i,dist,x,y,z,flame)=>{const L=new THREE.PointLight(hex,i,dist,2);L.position.set(x,y,z);scene.add(L);if(flame)torchLights.push({L,fl:flame,b:i,ph:rnd()*9});return L};
 const flame=(x,y,z,s=1,hex='#ffb040',e='#ff8a20')=>{const f=new THREE.Mesh(new THREE.ConeGeometry(.07*s,.2*s,8),mat(hex,{e,ei:2.4}));f.position.set(x,y,z);props.add(f);return f};

 // wall torch: tile x,y is a floor tile next to a wall in direction dx,dz
 function torch(x,y,dx,dz,hex=0xff9a40,fh='#ffb040',fe='#ff8a20'){const g=new THREE.Group();
  const st=new THREE.Mesh(new THREE.CylinderGeometry(.03,.02,.25,6),M.dark);st.rotation.z=-.35*dx;st.rotation.x=.35*dz;g.add(st);
  const cup=new THREE.Mesh(new THREE.CylinderGeometry(.05,.03,.06,8),M.iron);cup.position.y=.12;g.add(cup);
  g.position.set(wx(x)+dx*.42,.75,wz(y)+dz*.42);props.add(g);
  const f=flame(wx(x)+dx*.42,.96,wz(y)+dz*.42,1,fh,fe);light(hex,1.5,8,wx(x)+dx*.2,1.1,wz(y)+dz*.2,f)}
 function barrel(x,z,s=1){cyl(.17*s,.15*s,.42*s,M.wood,x,.24*s,z);for(const yy of[.08,.34]){const r=new THREE.Mesh(new THREE.TorusGeometry(.165*s,.012,6,20),M.iron);r.rotation.x=Math.PI/2;r.position.set(x,yy*s+.03,z);props.add(r)}}
 function crate(x,z,s=1,ry=0){const c=box(.38*s,.38*s,.38*s,M.wood,x,.22*s,z);c.rotation.y=ry;const b=box(.4*s,.05*s,.05*s,M.dark,x,.22*s,z);b.rotation.y=ry;return c}
 function skull(x,z,ry=0){const g=new THREE.Group();const h=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),M.bone);h.scale.set(1,.9,1.1);h.position.y=.1;g.add(h);
  const j=new THREE.Mesh(new THREE.BoxGeometry(.08,.04,.06),M.bone);j.position.set(0,.05,.03);g.add(j);
  for(const sx of[-.025,.025]){const e=new THREE.Mesh(new THREE.SphereGeometry(.018,6,5),mat('#111'));e.position.set(sx,.11,.065);g.add(e)}
  g.position.set(x,0,z);g.rotation.y=ry;g.traverse(o=>o.castShadow=true);props.add(g)}
 function bones(x,z){for(let i=0;i<3;i++){const b=cyl(.012,.012,.22,M.bone,x+(rnd()-.5)*.2,.075,z+(rnd()-.5)*.2,6);b.rotation.set(Math.PI/2,0,rnd()*3)}}
 function web(x,y,dx,dz){const s=new THREE.Mesh(new THREE.CircleGeometry(.4,3,0,Math.PI/2),M.web);s.position.set(wx(x)+dx*.46,.62,wz(y)+dz*.46);s.rotation.y=Math.atan2(dx,dz)+Math.PI;props.add(s)}
 function banner(x,y,dx,dz,hex='#8a1a1a'){const g=new THREE.Group();const m=mat(hex,{r:.9,side:THREE.DoubleSide});
  const cl=new THREE.Mesh(new THREE.PlaneGeometry(.42,.62),m);cl.position.y=-.31;g.add(cl);
  const tip=new THREE.Mesh(new THREE.CircleGeometry(.21,3),m);tip.rotation.z=-Math.PI/2;tip.position.y=-.62;tip.scale.y=1;g.add(tip);
  const em=new THREE.Mesh(new THREE.CircleGeometry(.09,16),M.gold);em.position.set(0,-.3,.005);g.add(em);
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.5,6),M.gold);rod.rotation.z=Math.PI/2;g.add(rod);
  g.position.set(wx(x)+dx*.47,.95,wz(y)+dz*.47);g.rotation.y=Math.atan2(dx,dz)+Math.PI;g.traverse(o=>o.castShadow=true);props.add(g)}
 function candles(x,z,n=3){for(let i=0;i<n;i++){const cx=x+(rnd()-.5)*.25,cz=z+(rnd()-.5)*.25,h=.08+rnd()*.12;cyl(.025,.028,h,mat('#efe6cf',{r:.5}),cx,h/2,cz,8);flame(cx,h+.03,cz,.35,'#ffd070','#ffb040')}}

 // doorways: a stone arch over each run of door tiles, with big double doors swung open against the walls
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(at(x,y)!=='+')continue;
  const wl=c=>c==='+'||SOLID.includes(c||'#');const ew=wl(at(x-1,y))&&wl(at(x+1,y)); // the wall (and the door run) goes east-west
  const ax=ew?1:0,az=ew?0:1;if(at(x-ax,y-az)==='+')continue; // only start a run once
  let n=1;while(at(x+ax*n,y+az*n)==='+')n++;
  const cx=wx(x)+ax*(n-1)/2,cz=wz(y)+az*(n-1)/2,half=n/2;
  for(const s of[-1,1]){box(.2,1.0,.2,M.stone,cx+ax*s*(half+.02),.5,cz+az*s*(half+.02));box(.26,.08,.26,M.stone,cx+ax*s*(half+.02),1.02,cz+az*s*(half+.02))}
  box(ax?n+.5:.24,.16,az?n+.5:.24,M.stone,cx,1.1,cz);
  const len=Math.min(half,1.1);
  for(const s of[-1,1]){const px=cx+ax*s*(half-.06),pz=cz+az*s*(half-.06);const lx=px+az*len/2,lz=pz+ax*len/2; // folded back along the passage
   box(ax?.07:len,.82,az?.07:len,M.wood,lx,.43,lz);for(const yy of[.18,.68])box(ax?.09:len,.05,az?.09:len,M.iron,lx,yy,lz)}}

 // per-tile furniture
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const ch=at(x,y),X=wx(x),Z=wz(y);
  if(ch==='P'){cyl(.3,.34,.12,M.stone,X,.06,Z,16);cyl(.22,.24,1.05,M.pale,X,.6,Z,12);cyl(.32,.28,.12,M.stone,X,1.15,Z,16)}
  if(ch==='t'){box(.92,.06,.7,M.wood,X,.42,Z);for(const [a,b] of[[-.38,-.28],[.38,-.28],[-.38,.28],[.38,.28]])box(.06,.4,.06,M.dark,X+a,.2,Z+b);
   if(at(x+1,y)==='t'){const mug=cyl(.04,.035,.09,M.iron,X+.2,.5,Z-.1,8);skull(X-.15,Z+.12,.5);candles(X+.4,Z+.1,2)}else{for(let i=0;i<3;i++){const dd=box(.06,.06,.06,M.bone,X-.2+i*.12,.48,Z+(rnd()-.5)*.3);dd.rotation.y=rnd()*3}}}
  if(ch==='c'){if((x+y)%2){barrel(X-.17,Z-.15);barrel(X+.16,Z+.12,.85);crate(X+.18,Z-.2,.7,.4)}else{crate(X-.12,Z-.1,1,.2);crate(X+.18,Z+.18,.8,-.3);crate(X-.12,Z-.1+.0,.65,.9).position.y=.5}}
  if(ch==='k'){box(.86,.36,.72,M.pale,X,.18,Z);const lid=box(.9,.08,.76,M.stone,X,.4,Z);lid.rotation.y=(x%2?.08:-.06);
   if(at(x+1,y)!=='k')skull(X+.25,Z-.3,1);candles(X,Z+.42,2)}
  if(ch==='b'){cyl(.06,.1,.5,M.iron,X,.25,Z,8);cyl(.24,.14,.14,M.iron,X,.55,Z,12);const f=flame(X,.72,Z,2.2,'#ffa040','#ff5a10');light(0xff6a2a,1.8,9,X,1.1,Z,f)}
  if(ch==='T'){const st=mat('#4a2a20',{r:.7});box(.9,.12,.9,M.stone,X,.06,Z);box(.7,.36,.6,st,X+.05,.3,Z);box(.12,1.3,.7,st,X-.32,.75,Z);
   for(const s of[-1,1])box(.6,.12,.1,st,X+.05,.55,Z+s*.33);box(.14,.16,.8,M.gold,X-.32,1.45,Z);
   for(const s of[-1,0,1]){const sp=new THREE.Mesh(new THREE.ConeGeometry(.04,.18,6),M.gold);sp.position.set(X-.32,1.6,Z+s*.28);props.add(sp)}
   box(.5,.06,.5,mat('#7a1a1a',{r:.9}),X+.08,.5,Z)}
  if(ch==='G'){box(.9,.5,.6,M.pale,X,.25,Z);box(.98,.07,.68,M.stone,X,.53,Z);const cloth=box(.36,.012,.7,mat('#7a1a1a',{r:.9}),X,.57,Z);
   const gm=M.gold;const cup=new THREE.Group();const b=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,.03,14),gm);cup.add(b);
   const s=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.12,8),gm);s.position.y=.07;cup.add(s);
   const bowl=new THREE.Mesh(new THREE.SphereGeometry(.09,16,10,0,Math.PI*2,Math.PI/2,Math.PI/2),gm);bowl.rotation.x=Math.PI;bowl.position.y=.22;cup.add(bowl);
   const rim=new THREE.Mesh(new THREE.TorusGeometry(.09,.01,6,20),gm);rim.rotation.x=Math.PI/2;rim.position.y=.22;cup.add(rim);
   for(const c of['#c81e3a','#2a6ad0','#20a050'])for(let k=0;k<1;k++){const g=new THREE.Mesh(new THREE.OctahedronGeometry(.018),mat(c,{r:.15,m:.2,e:c,ei:.5}));const a=['#c81e3a','#2a6ad0','#20a050'].indexOf(c)*2.1;g.position.set(Math.cos(a)*.075,.17,Math.sin(a)*.075);cup.add(g)}
   cup.scale.setScalar(1.8);cup.position.set(X,.57,Z);cup.traverse(o=>o.castShadow=true);props.add(cup);
   const glow=new THREE.Mesh(new THREE.SphereGeometry(.2,16,12),mat('#ffe9a0',{e:'#ffd060',ei:2,t:1,o:.18}));glow.position.set(X,.78,Z);glow.material.depthWrite=false;props.add(glow);
   const L=light(0xffd070,1.6,6,X,1.2,Z);torchLights.push({L,fl:glow,b:1.6,ph:1});candles(X-.32,Z+.2,2);candles(X+.32,Z-.2,2);A.grail={cup,glow,L}}}

 // treasure chests: A.chests['x,y'] = {g, lid} so the game can open them
 // Rauk's painted wood and stone photos on the props (flat colours above until they load)
 {const TL=new THREE.TextureLoader();
  TL.load('tex/wood.jpg',t=>{t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(.5,.5);
   for(const [m,c] of [[M.wood,'#e0d6cc'],[M.dark,'#8a7a6a'],[chestWood,'#ffffff'],[lidWood,'#ffffff']]){m.map=t;m.color.set(c);m.needsUpdate=true}});
  TL.load('tex/wall.jpg',t=>{t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(.6,.6);
   for(const [m,c] of [[M.stone,'#d6d2cc'],[M.pale,'#eeeae2']]){m.map=t;m.bumpMap=t;m.bumpScale=.03;m.color.set(c);m.needsUpdate=true}})}
 A.chests={};A.cards=[];const chestWood=mat('#5e3c22',{r:.85}),lidWood=mat('#6a4428',{r:.85});
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(at(x,y)!=='$')continue;const g=new THREE.Group();
  const wd=chestWood,band=M.iron;
  const b=new THREE.Mesh(new THREE.BoxGeometry(.56,.3,.36),wd);b.position.y=.17;g.add(b);
  for(const s of[-1,1]){const st=new THREE.Mesh(new THREE.BoxGeometry(.04,.31,.37),band);st.position.set(s*.2,.17,0);g.add(st)}
  const lid=new THREE.Group();lid.position.set(0,.32,-.18);g.add(lid);
  const top=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.56,14,1,false,0,Math.PI),lidWood);top.rotation.z=Math.PI/2;top.position.z=.18;lid.add(top);
  for(const s of[-1,1]){const st=new THREE.Mesh(new THREE.CylinderGeometry(.185,.185,.04,14,1,false,0,Math.PI),band);st.rotation.z=Math.PI/2;st.position.set(s*.2,0,.18);lid.add(st)}
  const lock=new THREE.Mesh(new THREE.BoxGeometry(.08,.1,.03),band);lock.position.set(0,.3,.19);g.add(lock);
  const coins=new THREE.Mesh(new THREE.CylinderGeometry(.2,.24,.08,12),mat('#f0c050',{m:.9,r:.25,e:'#a06a10',ei:.4}));coins.scale.z=.6;coins.position.y=.3;coins.visible=false;g.add(coins);
  g.traverse(o=>{o.castShadow=true;o.receiveShadow=true});
  // face away from the nearest wall
  const face=SOLID.includes(at(x,y-1)||'#')?0:SOLID.includes(at(x,y+1)||'#')?Math.PI:SOLID.includes(at(x-1,y)||'#')?Math.PI/2:-Math.PI/2;
  g.rotation.y=face;g.position.set(wx(x),.06,wz(y));props.add(g);
  // once opened, the chest becomes Rauk's painted open-chest standee (billboard like the figures)
  const card=new THREE.Group();card.position.set(wx(x),.06,wz(y));card.visible=false;props.add(card);A.cards.push(card);
  A.chests[x+','+y]={g,lid,coins,lock,card}}
 new THREE.TextureLoader().load('tex/chest_open.webp',t=>{t.encoding=THREE.sRGBEncoding;const h=.85,w=h*t.image.width/t.image.height;const geo=new THREE.PlaneGeometry(w,h);geo.translate(0,h/2-.06,0);
  const m=new THREE.MeshStandardMaterial({map:t,alphaTest:.5,side:THREE.DoubleSide,roughness:.85,emissive:new THREE.Color(.22,.22,.22),emissiveMap:t});
  for(const c of A.cards){const me=new THREE.Mesh(geo,m);me.castShadow=true;me.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:t,alphaTest:.5});c.add(me)}})

 // static-grass tufts and moss, like the miniature bases: along the foot of walls and in corners
 {const blade=new THREE.ConeGeometry(.012,.09,4);blade.translate(0,.045,0);const tufts=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const ch=at(x,y);if(!floorAt(x,y)||ch==='+'||'$GTkb'.includes(ch))continue;
   const nb=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>SOLID.includes(at(x+dx,y+dy)||'#'));if(!nb.length&&rnd()>.06)continue;if(rnd()>(nb.length?.42:1))continue;
   const [dx,dy]=nb.length?nb[Math.floor(rnd()*nb.length)]:[0,0];const n=1+Math.floor(rnd()*2);
   for(let i=0;i<n;i++){const ox=dx?dx*.38:(rnd()-.5)*.8,oz=dy?dy*.38:(rnd()-.5)*.8;tufts.push([wx(x)+ox,wz(y)+oz])}}
  const per=9,tm=new THREE.InstancedMesh(blade,mat('#ffffff',{r:.95}),tufts.length*per);const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),p=new THREE.Vector3();let k=0;
  const greens=[[.55,.58,.30],[.45,.52,.24],[.66,.64,.38],[.38,.44,.2]];
  for(const [tx,tz] of tufts){const g=greens[Math.floor(rnd()*greens.length)];for(let i=0;i<per;i++){const a=rnd()*6.28,r=rnd()*.045;e.set((rnd()-.5)*.9,rnd()*6,(rnd()-.5)*.9);q.setFromEuler(e);const sc=.6+rnd()*.7;s.set(sc,sc,sc);p.set(tx+Math.cos(a)*r,.06,tz+Math.sin(a)*r);m4.compose(p,q,s);tm.setMatrixAt(k,m4);const v=.85+rnd()*.3;tm.setColorAt(k++,new THREE.Color(g[0]*v,g[1]*v,g[2]*v))}}
  tm.castShadow=true;props.add(tm);
  const mossM=mat('#4f5a2c',{r:1,t:1,o:.55});mossM.depthWrite=false;
  for(let i=0;i<tufts.length/2;i++){const [tx,tz]=tufts[Math.floor(rnd()*tufts.length)];const d=new THREE.Mesh(new THREE.CircleGeometry(.08+rnd()*.12,7),mossM);d.rotation.x=-Math.PI/2;d.position.set(tx+(rnd()-.5)*.2,.062,tz+(rnd()-.5)*.2);props.add(d)}}

 // red carpet up to the throne
 {const r=rooms[4].r;const z0=wz(16)-.5,z1=wz(18)+.5;const x0=wx(3)-.1,x1=wx(18)+.5;
  const rug=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,.012,z1-z0-.7),M.rug);rug.position.set((x0+x1)/2,.067,(z0+z1)/2);rug.receiveShadow=true;props.add(rug);
  for(const s of[-1,1]){const tr=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,.014,.07),M.rugT);tr.position.set((x0+x1)/2,.068,(z0+z1)/2+s*((z1-z0-.7)/2-.08));props.add(tr)}}

 // wall dressing, placed by hand so it reads well from the default camera
 torch(1,3,-1,0);torch(4,1,0,-1);
 torch(12,3,-1,0);torch(21,3,1,0);
 torch(25,1,0,-1,0x6affb0,'#9affd0','#30e0a0');torch(34,9,0,1,0x6affb0,'#9affd0','#30e0a0');
 torch(27,13,0,-1);torch(34,17,1,0);
 for(const [x,y] of[[4,12],[9,12],[14,12],[4,22],[9,22],[14,22]])banner(x,y,0,y===12?-1:1);
 banner(1,15,-1,0,'#2a2a6a');banner(1,19,-1,0,'#2a2a6a');
 for(const [x,y] of[[1,1],[7,1],[12,1],[34,1],[25,9],[34,13],[24,13],[19,12]]){const dx=at(x-1,y)==='#'?-1:1,dz=at(x,y-1)==='#'?-1:1;web(x,y,dx,0);web(x,y,0,dz)}
 // bones and skulls on the floor (decor only)
 for(const [x,y] of[[13,7],[20,7],[25,2],[33,5],[26,6],[31,1],[29,9],[12,5],[3,19],[5,15],[18,13],[25,14],[33,16],[1,20]]){const X=wx(x)+(rnd()-.5)*.4,Z=wz(y)+(rnd()-.5)*.4;rnd()<.5?skull(X,Z,rnd()*6):bones(X,Z)}
 barrel(wx(5)+.2,wz(7)+.2,.9);crate(wx(1)-.15,wz(5)+.0,.8,.3);
}

return {name:"The Ogre's Cellar",map,rooms,loot,BLOCK,SOLID,decorate};
})();
