import * as THREE from '/vendor/three.module.js';
const $=id=>document.getElementById(id);
const agents=await fetch('/api/agents').then(r=>r.json());
let active=null,phase='idle',controller=null;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x050910);scene.fog=new THREE.FogExp2(0x050910,.035);
const camera=new THREE.PerspectiveCamera(45,1,.1,100);
const renderer=new THREE.WebGLRenderer({canvas:$('scene'),antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
scene.add(new THREE.AmbientLight(0x7799cc,1.5));
const light=new THREE.PointLight(0x66ccff,25,30);light.position.set(0,5,0);scene.add(light);
const grid=new THREE.GridHelper(40,40,0x263e59,0x142333);grid.position.y=-1;scene.add(grid);
function mesh(geo,color,wireframe=false){return new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.28,wireframe,metalness:.6,roughness:.3}));}
function ring(radius,color){const m=mesh(new THREE.TorusGeometry(radius,.025,8,96),color);m.rotation.x=Math.PI/2;return m;}
const core=mesh(new THREE.IcosahedronGeometry(1.05,2),0x51b9ff,true);core.position.y=1.5;scene.add(core);
const inner=mesh(new THREE.OctahedronGeometry(.65),0x4168bb);core.add(inner);
for(let i=0;i<4;i++){const r=ring(1.5+i*.48,0x285b81);r.position.y=-.8;scene.add(r);}
const stars=new Float32Array(900);for(let i=0;i<stars.length;i++)stars[i]=(Math.random()-.5)*45;
const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(stars,3));scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0x729fc9,size:.045,transparent:true,opacity:.7})));
const entities=agents.map((a,i)=>{
 const angle=i*Math.PI/2+Math.PI/4,color=new THREE.Color(a.color),group=new THREE.Group();
 group.position.set(Math.cos(angle)*4.2,0,Math.sin(angle)*4.2);scene.add(group);
 const base=mesh(new THREE.CylinderGeometry(.8,1,.25,48),0x203347);base.position.y=-.65;group.add(base);
 const halo=ring(.95,color);halo.position.y=-.48;group.add(halo);
 const avatar=new THREE.Group();avatar.position.y=1;group.add(avatar);
 const shapes=[new THREE.IcosahedronGeometry(.7,1),new THREE.TorusKnotGeometry(.45,.16,100,12),new THREE.OctahedronGeometry(.85,0),new THREE.DodecahedronGeometry(.72,0)];
 const body=mesh(shapes[i],color,true);avatar.add(body);
 const nucleus=mesh(new THREE.SphereGeometry(.23,24,16),color);avatar.add(nucleus);
 const orbit=ring(1,color);orbit.rotation.x=.8;avatar.add(orbit);
 const beam=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(group.position.x,1,group.position.z),new THREE.Vector3(0,1.5,0)]),new THREE.LineBasicMaterial({color,transparent:true,opacity:.12}));scene.add(beam);
 const packets=Array.from({length:6},()=>{const p=mesh(new THREE.SphereGeometry(.07,10,8),color);scene.add(p);return p;});
 const label=document.createElement('div');label.className='agent';label.style.color=a.color;label.textContent=a.name+' / '+a.role;$('legend').append(label);
 return {a,group,avatar,body,orbit,halo,beam,packets,label};
});
let drag=false,lastX=0,offset=0;
renderer.domElement.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId)});
renderer.domElement.addEventListener('pointermove',e=>{if(drag){offset+=(e.clientX-lastX)*.008;lastX=e.clientX}});
renderer.domElement.addEventListener('pointerup',()=>drag=false);renderer.domElement.addEventListener('pointercancel',()=>drag=false);
const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{
 const t=clock.getElapsedTime(),w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight;
 if(!w||!h)return;
 if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio())){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 const angle=t*.065+offset;const distance=camera.aspect<1?17:13;
 camera.position.set(Math.sin(angle)*distance,7,Math.cos(angle)*distance);camera.lookAt(0,.5,0);
 core.rotation.y=t*.3;core.rotation.z=t*.12;inner.rotation.x=-t*.8;
 for(const [i,e] of entities.entries()){
 const on=e.a.id===active;e.avatar.position.y=1+Math.sin(t*1.6+i)*.15;e.body.rotation.set(t*.2,t*(on?1.1:.35),i);e.orbit.rotation.z=t*.45;
 const scale=on?1.15+Math.sin(t*5)*.1:1;e.avatar.scale.lerp(new THREE.Vector3(scale,scale,scale),.07);
 e.body.material.emissiveIntensity=on?1.5:.28;e.halo.scale.setScalar(on?1+Math.sin(t*4)*.12:1);e.beam.material.opacity=on?.8:.1;
 e.label.classList.toggle('active',on);
 for(const [j,p] of e.packets.entries()){p.visible=on;const f=(t*1.2+j/6)%1;p.position.set(e.group.position.x*(1-f),e.avatar.position.y*(1-f)+1.5*f,e.group.position.z*(1-f));}
 }
 renderer.render(scene,camera);
});
function status(text){$('status').textContent='● '+text;}
function event(data){
 const a=agents.find(a=>a.id===data.agent);
 if(data.type==='thinking'){active=data.agent;phase='thinking';status(a.name+' THINKING');$('round').textContent='ROUND '+data.round+' / 3';}
 if(data.type==='message'){active=data.agent;phase='speaking';status(a.name+' TRANSMITTING');const el=document.createElement('article');el.className='message';el.style.setProperty('--agent',a.color);const name=document.createElement('strong');name.textContent=a.name+' / '+a.role;const p=document.createElement('p');p.textContent=data.text;el.append(name,p);$('messages').append(el);$('messages').scrollTop=$('messages').scrollHeight;}
 if(data.type==='done'){active=null;phase='idle';status('SESSION COMPLETE');}
 if(data.type==='error')throw new Error(data.error);
}
$('form').addEventListener('submit',async e=>{
 e.preventDefault();if(controller)return;const topic=$('topic').value.trim();if(!topic)return;
 controller=new AbortController();$('start').disabled=true;$('stop').disabled=false;$('messages').replaceChildren();status('CONNECTING');
 try{
 const response=await fetch('/api/discuss',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({topic}),signal:controller.signal});
 if(!response.ok)throw new Error((await response.json()).error||'Request failed');
 const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',finished=false;
 for(;;){const {done,value}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});let index;while((index=buffer.indexOf('\n\n'))>=0){const block=buffer.slice(0,index);buffer=buffer.slice(index+2);if(block.startsWith('data: ')){const data=JSON.parse(block.slice(6));event(data);if(data.type==='done')finished=true;}}}
 if(!finished)throw new Error('Connection closed before completion.');
 }catch(err){active=null;status(controller.signal.aborted?'SESSION STOPPED':'ERROR');if(!controller.signal.aborted){const p=document.createElement('p');p.textContent=err.message;$('messages').append(p);}}
 finally{controller=null;active=null;$('start').disabled=false;$('stop').disabled=true;}
});
$('stop').onclick=()=>controller?.abort();
