import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const worlds=[
{id:'mechanics-test',name:'Mechanics Test',desc:'Test movement, jumping, camera controls, and 3D movement.',type:'CLIENT TEST',icon:'M'},
{id:'world-obby',name:'World Obby',desc:'Jump across floating platforms and reach the glowing goal.',type:'OBBY',icon:'180'},
{id:'spleef',name:'Spleef Arena',desc:'Explore the arena and test the movement prototype.',type:'ARENA',icon:'S'},
{id:'hide-and-seek',name:'Hide & Seek',desc:'Explore a small hide-and-seek test map.',type:'SOCIAL',icon:'H'}
];
const $=id=>document.getElementById(id);
const savedKey='worldforge.client.saved.v1';
let saved=new Set(JSON.parse(localStorage.getItem(savedKey)||'[]'));
let deferredInstall=null,engine=null;
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.classList.remove('show'),2400)}
function card(w){return `<article class="card"><div class="art">${w.icon}</div><h3>${w.name}</h3><p class="muted">${w.desc}</p><div class="row"><button class="btn primary" data-play="${w.id}">Play</button><button class="btn" data-save="${w.id}">${saved.has(w.id)?'Saved ✓':'☆ Save'}</button></div></article>`}
function draw(){ $('worldGrid').innerHTML=worlds.map(card).join('');const picks=worlds.filter(w=>saved.has(w.id));$('libraryGrid').innerHTML=picks.length?picks.map(card).join(''):'<p class="muted">Your library is empty. Save a world from Home to add it here.</p>'}
function showScreen(id){document.querySelectorAll('.screen').forEach(x=>x.classList.toggle('active',x.id===id));document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x.dataset.screen===id));window.scrollTo(0,0)}
function install(){if(deferredInstall){deferredInstall.prompt();deferredInstall.userChoice.then(()=>{deferredInstall=null});return}if(/iphone|ipad|ipod/i.test(navigator.userAgent)&&!window.navigator.standalone){toast('In Safari, tap Share, then “Add to Home Screen”.');return}if(window.matchMedia('(display-mode: standalone)').matches){toast('WorldForge Client is already installed.');return}toast('Open your browser menu and choose Install app or Add to Home Screen.')}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;$('installButton').textContent='Install App';$('installButtonHero').textContent='Install App'});
$('installButton').addEventListener('click',install);$('installButtonHero').addEventListener('click',install);
document.addEventListener('click',e=>{
 const tab=e.target.closest('[data-screen]');if(tab){showScreen(tab.dataset.screen);return}
 const save=e.target.closest('[data-save]');if(save){let id=save.dataset.save;saved.has(id)?saved.delete(id):saved.add(id);localStorage.setItem(savedKey,JSON.stringify([...saved]));draw();toast(saved.has(id)?'Added to Library':'Removed from Library');return}
 const play=e.target.closest('[data-play]');if(play){startWorld(play.dataset.play);return}
});
$('exitGame').addEventListener('click',()=>{if(engine){engine.dispose();engine=null}showScreen('homeScreen')});
draw();
const query=new URLSearchParams(location.search);if(query.has('game'))startWorld(query.get('game'));
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

function startWorld(id){
 const world=worlds.find(w=>w.id===id)||worlds[0];
 showScreen('playScreen');$('gameTitle').textContent=world.name;$('worldLabel').textContent=world.type;$('gameState').textContent='Starting…';
 if(engine)engine.dispose();
 try{engine=new WorldRuntime($('gameCanvas'),world);$('gameState').textContent='PLAYING'}catch(err){console.error(err);$('gameState').textContent='Could not start';toast('The 3D engine could not start. Check your connection and reload.')}
}

class WorldRuntime{
 constructor(canvas,world){
  this.canvas=canvas;this.world=world;this.keys={};this.move={x:0,y:0};this.yaw=0;this.pitch=0;this.vy=0;this.grounded=true;this.jumpQueued=false;this.last=performance.now();this.disposed=false;this.platforms=[];
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x101a35);this.scene.fog=new THREE.Fog(0x101a35,22,85);
  this.camera=new THREE.PerspectiveCamera(68,1,.1,120);this.camera.position.set(0,5,8);
  this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.scene.add(new THREE.HemisphereLight(0xbfdcff,0x26304e,2));
  const sun=new THREE.DirectionalLight(0xffffff,2.1);sun.position.set(-8,15,8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);this.scene.add(sun);
  this.player=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.75,4,8),new THREE.MeshStandardMaterial({color:0x8b7cff,roughness:.55}));body.position.y=.9;body.castShadow=true;this.player.add(body);
  const visor=new THREE.Mesh(new THREE.BoxGeometry(.43,.16,.08),new THREE.MeshStandardMaterial({color:0x53d7e8,emissive:0x123344}));visor.position.set(0,1.08,-.36);this.player.add(visor);this.scene.add(this.player);
  this.buildWorld();this.player.position.set(0,0,5);this.bind();this.resize();this.resizeHandler=()=>this.resize();window.addEventListener('resize',this.resizeHandler);this.loop();
 }
 box(x,y,z,w,h,d,color,opts={}){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.75,metalness:.05}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;this.scene.add(m);if(opts.solid!==false)this.platforms.push({x,z,w,d,top:y+h/2});return m}
 buildWorld(){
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
 bind(){
  this.keydown=e=>{this.keys[e.code]=true;if(e.code==='Space'){e.preventDefault();this.jumpQueued=true}};this.keyup=e=>{this.keys[e.code]=false};window.addEventListener('keydown',this.keydown);window.addEventListener('keyup',this.keyup);
  this.drag=false;this.pointerDown=e=>{if(e.target.closest('.touch-controls'))return;this.drag=true;this.px=e.clientX;this.py=e.clientY};this.pointerMove=e=>{if(!this.drag)return;this.yaw-=(e.clientX-this.px)*.006;this.pitch=Math.max(-.25,Math.min(.65,this.pitch+(e.clientY-this.py)*.004));this.px=e.clientX;this.py=e.clientY};this.pointerUp=()=>this.drag=false;
  this.canvas.addEventListener('pointerdown',this.pointerDown);window.addEventListener('pointermove',this.pointerMove);window.addEventListener('pointerup',this.pointerUp);
  const stick=$('stick'),nub=$('nub');let active=false;this.stickStart=e=>{active=true;stick.setPointerCapture(e.pointerId);this.stickMove(e)};this.stickMove=e=>{if(!active)return;const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,len=Math.max(1,Math.hypot(dx,dy)),scale=Math.min(1,44/len);this.move.x=dx/44*scale;this.move.y=dy/44*scale;nub.style.transform=`translate(${this.move.x*34}px,${this.move.y*34}px)`};this.stickEnd=()=>{active=false;this.move.x=this.move.y=0;nub.style.transform=''};stick.addEventListener('pointerdown',this.stickStart);stick.addEventListener('pointermove',this.stickMove);stick.addEventListener('pointerup',this.stickEnd);stick.addEventListener('pointercancel',this.stickEnd);
  this.jump=()=>{this.jumpQueued=true};$('jumpButton').addEventListener('pointerdown',this.jump);
  this.stick=stick;
 }
 resize(){const w=this.canvas.clientWidth,h=this.canvas.clientHeight;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()}
 loop(){if(this.disposed)return;requestAnimationFrame(()=>this.loop());const now=performance.now(),dt=Math.min(.04,(now-this.last)/1000);this.last=now;this.update(dt);this.renderer.render(this.scene,this.camera)}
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
 dispose(){this.disposed=true;window.removeEventListener('resize',this.resizeHandler);window.removeEventListener('keydown',this.keydown);window.removeEventListener('keyup',this.keyup);this.canvas.removeEventListener('pointerdown',this.pointerDown);window.removeEventListener('pointermove',this.pointerMove);window.removeEventListener('pointerup',this.pointerUp);this.stick.removeEventListener('pointerdown',this.stickStart);this.stick.removeEventListener('pointermove',this.stickMove);this.stick.removeEventListener('pointerup',this.stickEnd);this.stick.removeEventListener('pointercancel',this.stickEnd);$('jumpButton').removeEventListener('pointerdown',this.jump);this.renderer.dispose()}
}
