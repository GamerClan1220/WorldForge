import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {OnlineServices} from './online-services.js';
const $=id=>document.getElementById(id);
const services=new OnlineServices();
const localWorlds=[
{id:'mechanics-test',name:'Mechanics Test',desc:'Test movement, jumping, camera controls, and 3D movement.',type:'CLIENT TEST',icon:'M'},
{id:'world-obby',name:'World Obby',desc:'Jump across floating platforms and reach the glowing goal.',type:'OBBY',icon:'180'},
{id:'spleef',name:'Spleef Arena',desc:'Explore the arena and test the movement prototype.',type:'ARENA',icon:'S'},
{id:'hide-and-seek',name:'Hide & Seek',desc:'Explore a small hide-and-seek test map.',type:'SOCIAL',icon:'H'}
];
let worlds=[...localWorlds],saved=new Set(JSON.parse(localStorage.getItem('worldforge.client.saved.v1')||'[]'));
let deferredInstall=null,engine=null,currentWorld=null;
const catalogItems=[
{id:'hair-midnight',name:'Midnight Hair',category:'Hair',icon:'💇',description:'A clean dark hairstyle.',kind:'hair',color:0x38271e},
{id:'hair-sunrise',name:'Sunrise Hair',category:'Hair',icon:'🟠',description:'Bright orange hair.',kind:'hair',color:0xd97706},
{id:'cap-blue',name:'Blue Street Cap',category:'Hats',icon:'🧢',description:'A classic blue cap.',kind:'hat',color:0x2563eb},
{id:'crown-gold',name:'Builder Crown',category:'Hats',icon:'👑',description:'A golden builder crown.',kind:'crown',color:0xfbbf24},
{id:'shirt-blue',name:'Blue Classic Shirt',category:'Shirts',icon:'👕',description:'The WorldForge blue shirt.',kind:'shirt',color:0x2563eb},
{id:'shirt-red',name:'Red Classic Shirt',category:'Shirts',icon:'🟥',description:'A bold red shirt.',kind:'shirt',color:0xdc2626},
{id:'pants-dark',name:'Dark Jeans',category:'Pants',icon:'👖',description:'Everyday dark trousers.',kind:'pants',color:0x334155},
{id:'pants-sand',name:'Sand Pants',category:'Pants',icon:'🟫',description:'Warm neutral trousers.',kind:'pants',color:0xa16207},
{id:'face-smile',name:'Friendly Face',category:'Faces',icon:'😀',description:'A friendly player expression.',kind:'face',color:0x1f2937},
{id:'face-cool',name:'Cool Face',category:'Faces',icon:'😎',description:'A cool player expression.',kind:'face',color:0x1f2937},
{id:'backpack',name:'Explorer Backpack',category:'Accessories',icon:'🎒',description:'Ready for your next adventure.',kind:'backpack',color:0x0f766e},
{id:'wings',name:'Sky Wings',category:'Accessories',icon:'🪽',description:'A decorative pair of wings.',kind:'wings',color:0x93c5fd}
];
let equipped=JSON.parse(localStorage.getItem('worldforge.avatar.v1')||'{"hair":"hair-midnight","hat":"","shirt":"shirt-blue","pants":"pants-dark","face":"face-smile","backpack":"","wings":""}');
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.classList.remove('show'),2600)}
function card(w){const isSaved=saved.has(w.id);return `<article class="card"><div class="art">${w.icon||'W'}</div><h3>${escapeHtml(w.name)}</h3><p class="muted">${escapeHtml(w.desc||'Community world')}</p><div class="row"><button class="btn primary" data-play="${w.id}">Play</button><button class="btn" data-save="${w.id}">${isSaved?'Saved ✓':'☆ Save'}</button></div><small class="muted">${w.online?'COMMUNITY · ONLINE':'LOCAL DEMO'}</small></article>`}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderCatalog(){const grid=$('catalogGrid');if(!grid)return;grid.innerHTML=catalogItems.map(i=>{const active=equipped[i.kind]===i.id;return `<article class="catalog-card"><div class="catalog-art">${i.icon}</div><div class="row" style="justify-content:space-between;align-items:center"><span class="free-tag">FREE</span><small class="muted">${i.category}</small></div><h3>${i.name}</h3><p>${i.description}</p><button class="btn ${active?'':'primary'}" data-equip="${i.id}">${active?'✓ Equipped':'Get item · FREE'}</button></article>`}).join('');$('equippedSummary').textContent='Equipped: '+catalogItems.filter(i=>equipped[i.kind]===i.id).map(i=>i.name).join(' · ')}
function equipItem(id){const item=catalogItems.find(i=>i.id===id);if(!item)return;equipped[item.kind]=item.id;localStorage.setItem('worldforge.avatar.v1',JSON.stringify(equipped));renderCatalog();if(engine)engine.applyAvatar();toast(item.name+' equipped — free!')}
function makeFallingBlocks(){const host=$('fallingBlocks');if(!host||matchMedia('(prefers-reduced-motion: reduce)').matches)return;for(let i=0;i<24;i++){const b=document.createElement('i');b.className='falling-block';b.style.left=(Math.random()*100)+'%';b.style.setProperty('--drift',((Math.random()-.5)*160)+'px');b.style.animationDuration=(12+Math.random()*22)+'s';b.style.animationDelay=(-Math.random()*30)+'s';b.style.opacity=(.2+Math.random()*.5).toFixed(2);const size=7+Math.random()*13;b.style.width=size+'px';b.style.height=size+'px';host.appendChild(b)}}
function setLoading(world,subtitle='Preparing your adventure'){const cover=$('loadingCover'),icon=$('loadingIcon');$('loadingTitle').textContent=world.name;$('loadingSubtitle').textContent=subtitle;icon.innerHTML='';const src=world.icon_url||world.image_url||world.thumbnail_url;if(src){const img=document.createElement('img');img.src=src;img.alt=world.name+' game icon';img.onerror=()=>{icon.textContent=world.icon||'W'};icon.appendChild(img)}else icon.textContent=world.icon||'W';cover.classList.add('show')}
function hideLoading(){$('loadingCover').classList.remove('show')}

function draw(){ $('worldGrid').innerHTML=worlds.map(card).join('');const picks=worlds.filter(w=>saved.has(w.id));$('libraryGrid').innerHTML=picks.length?picks.map(card).join(''):'<p class="muted">Your library is empty. Save a world from Home to add it here.</p>'}
function showScreen(id){document.querySelectorAll('.screen').forEach(x=>x.classList.toggle('active',x.id===id));document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x.dataset.screen===id));window.scrollTo(0,0)}
function install(){if(deferredInstall){deferredInstall.prompt();deferredInstall.userChoice.then(()=>{deferredInstall=null});return}if(/iphone|ipad|ipod/i.test(navigator.userAgent)&&!window.navigator.standalone){toast('In Safari, tap Share, then “Add to Home Screen”.');return}if(window.matchMedia('(display-mode: standalone)').matches){toast('WorldForge Client is already installed.');return}toast('Open your browser menu and choose Install app or Add to Home Screen.')}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;$('installButton').textContent='Install App';$('installButtonHero').textContent='Install App'});
$('installButton').addEventListener('click',install);$('installButtonHero').addEventListener('click',install);
document.addEventListener('click',async e=>{
 const tab=e.target.closest('[data-screen]');if(tab){showScreen(tab.dataset.screen);return}
 const equip=e.target.closest('[data-equip]');if(equip){equipItem(equip.dataset.equip);return}
 const save=e.target.closest('[data-save]');if(save){const w=worlds.find(x=>x.id===save.dataset.save);try{if(w.online){if(!services.user)throw Error('Sign in to save community worlds to your cloud library.');await services.saveWorld(w);saved.add(w.id)}else{saved.has(w.id)?saved.delete(w.id):saved.add(w.id);localStorage.setItem('worldforge.client.saved.v1',JSON.stringify([...saved]))}draw();toast('Library updated')}catch(err){toast(err.message)}return}
 const play=e.target.closest('[data-play]');if(play){const w=worlds.find(x=>x.id===play.dataset.play);if(w)await startWorld(w);return}
});
$('exitGame').addEventListener('click',async()=>{if(engine){engine.dispose();engine=null}await services.leaveSession().catch(()=>{});currentWorld=null;showScreen('homeScreen')});
$('signInButton').addEventListener('click',async()=>{try{await services.signIn($('clientEmail').value.trim(),$('clientPassword').value);await refreshOnline();toast('Signed in')}catch(e){toast(e.message)}});
$('signUpButton').addEventListener('click',async()=>{try{const r=await services.signUp($('clientEmail').value.trim(),$('clientPassword').value,$('clientUsername').value.trim());toast(r.session?'Account created':'Check your email to confirm your account');}catch(e){toast(e.message)}});
$('refreshWorlds').addEventListener('click',()=>refreshOnline().catch(e=>toast(e.message)));
async function refreshOnline(){if(!services.ready()){$('connectionStatus').textContent='Supabase is not configured';return}try{const community=await services.loadCommunityWorlds();worlds=[...localWorlds,...community];if(services.user){const cloud=await services.refreshLibrary();saved=new Set([...saved,...cloud.map(w=>w.id)]);$('cloudLibraryStatus').textContent=`${cloud.length} cloud-saved worlds · synced`}else $('cloudLibraryStatus').textContent='Sign in to sync saved worlds across devices.';$('connectionStatus').textContent=`Connected · ${community.length} published community worlds`;draw()}catch(e){$('connectionStatus').textContent='Online services unavailable: '+e.message;console.error(e)}}
async function startWorld(world){
 if(engine){engine.dispose();engine=null}await services.leaveSession().catch(()=>{});currentWorld=world;showScreen('playScreen');setLoading(world,'Loading game assets and character…');$('gameTitle').textContent=world.name;$('worldLabel').textContent=world.online?'COMMUNITY · ONLINE':world.type;$('gameState').textContent='Starting…';
 try{engine=new WorldRuntime($('gameCanvas'),world);$('gameState').textContent=world.online?'Connecting multiplayer…':'PLAYING';if(world.online){const sid=await services.joinSession(world,engine);$('gameState').textContent='ONLINE · '+sid.slice(0,8);toast('Joined multiplayer session')}else $('gameState').textContent='PLAYING';hideLoading()}catch(err){console.error(err);$('gameState').textContent='Offline / connection failed';hideLoading();toast(err.message)}
}
draw();renderCatalog();makeFallingBlocks();const query=new URLSearchParams(location.search);services.init().then(async()=>{await refreshOnline();if(query.has('game')){const found=worlds.find(w=>w.id===query.get('game'));if(found)startWorld(found);else toast('That world could not be found or is not published.')}}).catch(console.warn);
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

class WorldRuntime{
 constructor(canvas,world){
  this.canvas=canvas;this.world=world;this.keys={};this.move={x:0,y:0};this.yaw=0;this.pitch=0;this.vy=0;this.grounded=true;this.jumpQueued=false;this.last=performance.now();this.disposed=false;this.platforms=[];this.remotePlayers=new Map();this.lastNetwork=0;
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x101a35);this.scene.fog=new THREE.Fog(0x101a35,22,85);
  this.camera=new THREE.PerspectiveCamera(68,1,.1,120);this.camera.position.set(0,5,8);
  this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.scene.add(new THREE.HemisphereLight(0xbfdcff,0x26304e,2));
  const sun=new THREE.DirectionalLight(0xffffff,2.1);sun.position.set(-8,15,8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);this.scene.add(sun);
  this.player=new THREE.Group();this.avatarParts={};this.buildAvatar();this.scene.add(this.player);
  this.player.position.set(0,0,5);this.buildWorld();this.bind();this.resize();this.resizeHandler=()=>this.resize();window.addEventListener('resize',this.resizeHandler);this.loop();
 }
 buildAvatar(){
  const mat=(color,roughness=.72)=>new THREE.MeshStandardMaterial({color,roughness});
  const part=(name,geo,color,x,y,z)=>{const m=new THREE.Mesh(geo,mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;this.player.add(m);this.avatarParts[name]=m;return m};
  const skin=0xe7b98d;
  part('torso',new THREE.BoxGeometry(.86,.9,.42),0x2563eb,0,1.12,0);
  part('head',new THREE.BoxGeometry(.66,.66,.62),skin,0,1.98,0);
  part('leftArm',new THREE.BoxGeometry(.28,.82,.3),skin,-.59,1.13,0);part('rightArm',new THREE.BoxGeometry(.28,.82,.3),skin,.59,1.13,0);
  part('leftLeg',new THREE.BoxGeometry(.34,.78,.36),0x334155,-.23,.39,0);part('rightLeg',new THREE.BoxGeometry(.34,.78,.36),0x334155,.23,.39,0);
  const eyeMat=mat(0x172033);part('eyeL',new THREE.SphereGeometry(.045,10,8),0x172033,-.13,2.05,-.318);part('eyeR',new THREE.SphereGeometry(.045,10,8),0x172033,.13,2.05,-.318);
  part('smile',new THREE.BoxGeometry(.16,.025,.025),0x8a3b36,0,1.86,-.323);
  this.applyAvatar();
 }
 applyAvatar(){if(!this.avatarParts)return;const item=id=>catalogItems.find(x=>x.id===id);const color=(id,fallback)=>item(id)?.color??fallback;
  this.avatarParts.torso.material.color.setHex(color(equipped.shirt,0x2563eb));this.avatarParts.leftLeg.material.color.setHex(color(equipped.pants,0x334155));this.avatarParts.rightLeg.material.color.setHex(color(equipped.pants,0x334155));
  const hair=item(equipped.hair);if(this.avatarParts.hair){this.player.remove(this.avatarParts.hair);this.avatarParts.hair.geometry.dispose();this.avatarParts.hair.material.dispose();delete this.avatarParts.hair}if(hair)this.avatarParts.hair=new THREE.Mesh(new THREE.BoxGeometry(.7,.2,.66),new THREE.MeshStandardMaterial({color:hair.color}));if(this.avatarParts.hair){this.avatarParts.hair.position.set(0,2.34,0);this.player.add(this.avatarParts.hair)}
  const hat=item(equipped.hat);if(this.avatarParts.hat){this.player.remove(this.avatarParts.hat);this.avatarParts.hat.geometry.dispose();this.avatarParts.hat.material.dispose();delete this.avatarParts.hat}if(hat){const geo=hat.kind==='crown'?new THREE.ConeGeometry(.42,.28,5):new THREE.CylinderGeometry(.38,.38,.16,12);this.avatarParts.hat=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:hat.color}));this.avatarParts.hat.position.set(0,2.42,0);this.player.add(this.avatarParts.hat)}
  const face=item(equipped.face);if(this.avatarParts.smile){this.avatarParts.smile.visible=face?.id!=='face-cool';this.avatarParts.eyeL.material.color.setHex(face?.id==='face-cool'?0x111827:0x172033);this.avatarParts.eyeR.material.color.copy(this.avatarParts.eyeL.material.color)}
  ['backpack','wings'].forEach(k=>{if(this.avatarParts[k]){this.player.remove(this.avatarParts[k]);this.avatarParts[k].geometry.dispose();this.avatarParts[k].material.dispose();delete this.avatarParts[k]}});const back=item(equipped.backpack);if(back){this.avatarParts.backpack=new THREE.Mesh(new THREE.BoxGeometry(.55,.62,.2),new THREE.MeshStandardMaterial({color:back.color}));this.avatarParts.backpack.position.set(0,1.2,.31);this.player.add(this.avatarParts.backpack)}const wings=item(equipped.wings);if(wings){this.avatarParts.wings=new THREE.Mesh(new THREE.BoxGeometry(1.35,.45,.12),new THREE.MeshStandardMaterial({color:wings.color}));this.avatarParts.wings.position.set(0,1.55,.25);this.player.add(this.avatarParts.wings)}
 }
 box(x,y,z,w,h,d,color,opts={}){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.75,metalness:.05}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;this.scene.add(m);if(opts.solid!==false)this.platforms.push({x,z,w,d,top:y+h/2});return m}
 buildWorld(){
  if(this.world.online&&this.world.content&&Array.isArray(this.world.content.objects)){this.buildCommunityWorld();return}
  const groundColor=this.world.id==='spleef'?0x35415f:0x1d5260;
  if(this.world.id==='world-obby'){
   this.box(0,-.4,6,10,.8,10,0x283e65);
   [[0,0,1],[2.5,.6,-2],[-1.7,1.2,-5],[1.4,1.8,-8],[-1,2.4,-11],[2,3,-14],[0,3.6,-17]].forEach((p,i)=>this.box(p[0],p[1],p[2],i===0?3.2:2.4,.45,2.5,[0x5b65c7,0x4d83be,0x4c9c9d,0x7a6dc8][i%4]));
   const goal=this.box(0,4.2,-20,3,.3,3,0x53d7e8,{solid:false});goal.material.emissive=new THREE.Color(0x1c7b88);
  }else if(this.world.id==='spleef'){
   this.box(0,-.4,0,18,.8,18,0x34496d);
   for(let x=-7;x<=7;x+=2)for(let z=-7;z<=7;z+=2)this.box(x,.04,z,1.9,.15,1.9,(x+z)%4?0x4b7d9b:0x5d6eaa);
   for(let i=0;i<12;i++){let a=i*Math.PI/6;this.box(Math.cos(a)*9,1.1,Math.sin(a)*9,.7,2.2,.7,0x8b7cff,{solid:false})}
  }else if(this.world.id==='hide-and-seek'){
   this.box(0,-.4,0,24,.8,24,0x294e54);
   for(let i=0;i<12;i++){let x=(i%4-1.5)*5,z=(Math.floor(i/4)-1)*5;this.box(x,1,z,2,2,2,i%2?0x4c668f:0x6c527f,{solid:false});this.box(x,2.1,z,2.4,.25,2.4,0x29405e,{solid:false})}
   for(let i=0;i<4;i++)this.box((i-1.5)*4,1.5,-9,2.2,3,1,0x3e6578,{solid:false});
  }else{
   this.box(0,-.4,0,22,.8,22,groundColor);
   for(let i=0;i<8;i++){const x=(i%4-1.5)*4.2,z=(Math.floor(i/4)-.5)*6;this.box(x,.55,z,2.4,1.1,2.4,0x536eaa)}
   this.box(0,1.2,-8,3,.25,3,0x53d7e8,{solid:false});
  }
  const grid=new THREE.GridHelper(50,50,0x385477,0x23344d);grid.position.y=-.02;this.scene.add(grid);
 }
 buildCommunityWorld(){
  const content=this.world.content||{},objects=content.objects||[];const floorColor=content.groundColor||0x1d5260;
  this.box(0,-.5,0,60,1,60,floorColor);
  for(const item of objects.slice(0,500)){
   if(!item||item.type==='spawn'||item.type!=='box')continue;
   const x=Number(item.x)||0,y=Number(item.y)||0,z=Number(item.z)||0;
   const w=Math.max(.2,Math.min(40,Number(item.width)||2)),h=Math.max(.2,Math.min(40,Number(item.height)||1)),d=Math.max(.2,Math.min(40,Number(item.depth)||2));
   const raw=typeof item.color==='number'?item.color:parseInt(String(item.color||'#536eaa').replace('#',''),16);
   const color=Number.isFinite(raw)?raw:0x536eaa;this.box(x,y,z,w,h,d,color,{solid:item.solid!==false});
  }
  const spawn=objects.find(o=>o.type==='spawn');if(spawn)this.player.position.set(Number(spawn.x)||0,Math.max(0,Number(spawn.y)||0),Number(spawn.z)||5);else this.player.position.set(0,0,5);
  const grid=new THREE.GridHelper(60,60,0x385477,0x23344d);grid.position.y=-.02;this.scene.add(grid);
 }
 ensureRemote(id,username){if(this.remotePlayers.has(id))return;const group=new THREE.Group();const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(.4,.7,4,8),new THREE.MeshStandardMaterial({color:0x53d7e8}));mesh.position.y=.85;group.add(mesh);this.scene.add(group);this.remotePlayers.set(id,{group,username:username||'Player',target:new THREE.Vector3()})}
 setRemote(id,username,pos,yaw){if(id===services.user?.id)return;this.ensureRemote(id,username);const r=this.remotePlayers.get(id);r.target.set(Number(pos?.x)||0,Number(pos?.y)||0,Number(pos?.z)||0);r.group.rotation.y=Number(yaw)||0}
 removeRemote(id){const r=this.remotePlayers.get(id);if(r){this.scene.remove(r.group);r.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});this.remotePlayers.delete(id)}}
 bind(){
  this.keydown=e=>{this.keys[e.code]=true;if(e.code==='Space'){e.preventDefault();this.jumpQueued=true}};this.keyup=e=>{this.keys[e.code]=false};window.addEventListener('keydown',this.keydown);window.addEventListener('keyup',this.keyup);
  this.drag=false;this.pointerDown=e=>{if(e.target.closest('.touch-controls'))return;this.drag=true;this.px=e.clientX;this.py=e.clientY};this.pointerMove=e=>{if(!this.drag)return;this.yaw-=(e.clientX-this.px)*.006;this.pitch=Math.max(-.25,Math.min(.65,this.pitch+(e.clientY-this.py)*.004));this.px=e.clientX;this.py=e.clientY};this.pointerUp=()=>this.drag=false;
  this.canvas.addEventListener('pointerdown',this.pointerDown);window.addEventListener('pointermove',this.pointerMove);window.addEventListener('pointerup',this.pointerUp);
  const stick=$('stick'),nub=$('nub');let active=false;this.stickStart=e=>{active=true;stick.setPointerCapture(e.pointerId);this.stickMove(e)};this.stickMove=e=>{if(!active)return;const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,len=Math.max(1,Math.hypot(dx,dy)),scale=Math.min(1,37/len);this.move.x=dx/37*scale;this.move.y=dy/37*scale;nub.style.transform=`translate(${this.move.x*37}px,${this.move.y*37}px)`};this.stickEnd=()=>{active=false;this.move.x=this.move.y=0;nub.style.transform=''};stick.addEventListener('pointerdown',this.stickStart);stick.addEventListener('pointermove',this.stickMove);stick.addEventListener('pointerup',this.stickEnd);stick.addEventListener('pointercancel',this.stickEnd);
  this.jump=e=>{e.preventDefault();this.jumpQueued=true};$('jumpButton').addEventListener('pointerdown',this.jump);
  this.stick=stick;
 }
 resize(){const w=this.canvas.clientWidth,h=this.canvas.clientHeight;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()}
 loop(){if(this.disposed)return;requestAnimationFrame(()=>this.loop());const now=performance.now(),dt=Math.min(.04,(now-this.last)/1000);this.last=now;this.update(dt);for(const r of this.remotePlayers.values())r.group.position.lerp(r.target,Math.min(1,dt*12));if(services.channel&&performance.now()-this.lastNetwork>100){this.lastNetwork=performance.now();services.sendPosition({x:this.player.position.x,y:this.player.position.y,z:this.player.position.z},this.yaw)}this.renderer.render(this.scene,this.camera)}
 update(dt){
  const forward=(this.keys.KeyW||this.keys.ArrowUp?1:0)-(this.keys.KeyS||this.keys.ArrowDown?1:0)-this.move.y;
  const side=(this.keys.KeyD||this.keys.ArrowRight?1:0)-(this.keys.KeyA||this.keys.ArrowLeft?1:0)+this.move.x;
  const len=Math.hypot(forward,side)||1, speed=5.6;const fx=-Math.sin(this.yaw),fz=-Math.cos(this.yaw),rx=Math.cos(this.yaw),rz=-Math.sin(this.yaw);
  this.player.position.x+=(fx*forward/len+rx*side/len)*speed*dt;this.player.position.z+=(fz*forward/len+rz*side/len)*speed*dt;
  if(this.jumpQueued&&this.grounded){this.vy=8.2;this.grounded=false}this.jumpQueued=false;this.vy-=22*dt;this.player.position.y+=this.vy*dt;this.grounded=false;
  let floor=-.01;for(const p of this.platforms){if(Math.abs(this.player.position.x-p.x)<p.w/2-.22&&Math.abs(this.player.position.z-p.z)<p.d/2-.22&&this.player.position.y<=p.top+.05&&this.player.position.y>=p.top-.55)floor=Math.max(floor,p.top)}
  if(this.player.position.y<=floor){this.player.position.y=floor;this.vy=0;this.grounded=true}
  if(this.player.position.y< -8){this.player.position.set(0,0,this.world.id==='world-obby'?6:5);this.vy=0;toast('Back to the start!')}
  this.player.rotation.y=this.yaw;const target=new THREE.Vector3(this.player.position.x, this.player.position.y+1.05,this.player.position.z);const offset=new THREE.Vector3(Math.sin(this.yaw)*7,3.2+this.pitch*3,Math.cos(this.yaw)*7);this.camera.position.lerp(target.clone().add(offset),Math.min(1,dt*7));this.camera.lookAt(target);
  $('positionLabel').textContent=`X ${this.player.position.x.toFixed(1)} · Z ${this.player.position.z.toFixed(1)}`;
 }
 dispose(){this.disposed=true;window.removeEventListener('resize',this.resizeHandler);window.removeEventListener('keydown',this.keydown);window.removeEventListener('keyup',this.keyup);this.canvas.removeEventListener('pointerdown',this.pointerDown);window.removeEventListener('pointermove',this.pointerMove);window.removeEventListener('pointerup',this.pointerUp);this.stick.removeEventListener('pointerdown',this.stickStart);this.stick.removeEventListener('pointermove',this.stickMove);this.stick.removeEventListener('pointerup',this.stickEnd);this.stick.removeEventListener('pointercancel',this.stickEnd);$('jumpButton').removeEventListener('pointerdown',this.jump);for(const id of [...this.remotePlayers.keys()])this.removeRemote(id);this.renderer.dispose()}
}
