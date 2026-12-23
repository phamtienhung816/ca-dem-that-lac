/* Cảnh bến xe. Đơn vị mét, +Z đi từ phòng chờ vào kho. */
window.Station3D = (() => {
  const T = THREE, pi = Math.PI;
  function canvas(w,h,paint) {
    const el=document.createElement('canvas'); el.width=w; el.height=h;
    paint(el.getContext('2d'),w,h);
    const map=new T.CanvasTexture(el);
    map.colorSpace=T.SRGBColorSpace; map.anisotropy=4;
    return map;
  }
  function surface(kind) {
    return canvas(1024,512,(c,w,h)=>{
      c.fillStyle={wall:'#a0aba0',wood:'#643f2c',floor:'#5b6864',rust:'#8c3229'}[kind]; c.fillRect(0,0,w,h);
      if(kind==='wall') {
        c.fillStyle='#29635b'; c.fillRect(0,275,w,237);
        c.fillStyle='#103f39';c.fillRect(0,264,w,5);c.fillRect(0,490,w,22);
      }
      const wood=kind==='wood';
      for(let i=0;i<3500;i++) {
        c.fillStyle=i%3?'#040f0e12':'#fff7d615';
        const x=Math.random()*w, y=Math.random()*h;
        if(wood)c.fillRect(x,y,Math.random()*600,Math.random()*3);
        else if(kind!=='floor')c.fillRect(x,y,Math.random()*6,Math.random()*130);
        else c.fillRect(x,y,Math.random()*60,2);
      }
      if(kind==='floor'||wood) {
        for(let i=0;i<h;i+=128){c.fillStyle='#08181d99'; c.fillRect(0,i,w,4); c.fillStyle='#c9e4d480'; c.fillRect(0,i+4,w,1);}
        if(!wood)for(let i=0;i<w;i+=128){c.fillStyle='#051c1eb0';c.fillRect(i,0,4,h);c.fillStyle='#c9e4d480';c.fillRect(i+4,0,1,h);}
      }
      const pixels=c.getImageData(0,0,w,h), d=pixels.data;
      for(let y=0;y<h;y++) for(let x=0;x<w;x++){
        const v=(Math.random()-.5)*34 + 7*Math.sin(x*.031+y*.047)*Math.cos(y*.066-x*.051)
            + 5*Math.sin(y*.011-x*.012) - (kind==='wall'? Math.pow(Math.abs(y/h-.5)*2,4)*64:0);
        for(let k=0;k<3;k++) d[(y*w+x)*4+k]+=v;
      }
      c.putImageData(pixels,0,0);
      if(kind==='wall'||kind==='rust')for(let i=0;i<165;i++) {
        let x=Math.random()*w,y=Math.random()*h;
        c.fillStyle=i%3?'#18191445':'#e4d4b68a';
        for(let j=0;j<45;j++){c.fillRect(x,y,Math.random()*4,Math.random()*5);x+=Math.random()*6-3;y+=Math.random()*4-1.8;}
      }
    });
  }
  // Gộp nhiều khối thành một lưới, màu ghi vào đỉnh. parts: [{geo,matrix,color}]
  function merge(parts) {
    let n=0,o=0;
    for(const {geo} of parts)n+=(geo.index||geo.attributes.position).count;
    const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);
    const v=new T.Vector3(),turn=new T.Matrix3(),tint=new T.Color();
    for(const {geo,matrix,color} of parts) {
      const {position,normal}=geo.attributes,count=(geo.index||position).count,flip=matrix.determinant()<0;
      turn.getNormalMatrix(matrix);tint.set(color);
      for(let i=0;i<count;i++,o+=3) {
        const j=flip?i-i%3+2-i%3:i,k=geo.index?geo.index.getX(j):j;
        v.fromBufferAttribute(position,k).applyMatrix4(matrix).toArray(pos,o);
        v.fromBufferAttribute(normal,k).applyMatrix3(turn).normalize().toArray(nor,o);
        tint.toArray(col,o);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    g.setAttribute('normal',new T.BufferAttribute(nor,3));
    g.setAttribute('color',new T.BufferAttribute(col,3));
    return g;
  }
  function build(scene) {
    const base=new T.Group(), street=new T.Group(), boxes=new Map(), materials=new Map();
    scene.add(base,street);
    const cube=new T.BoxGeometry(), flat=new T.PlaneGeometry();
    const mat=(color,basic=false)=>{
      if(color?.isMaterial)return color;
      const id=(color?.uuid||color)+String(basic);
      if(!materials.has(id))materials.set(id,new (basic?T.MeshBasicMaterial:T.MeshLambertMaterial)(color?.isTexture?{map:color}:{color}));
      return materials.get(id);
    };
    function box(x,y,z,w,h,d,color,parent=base,angle=0) {
      const m=mat(color), key=parent.uuid+m.uuid;
      if(!boxes.has(key))boxes.set(key,{parent,m,items:[]});
      const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=angle;o.updateMatrix();
      boxes.get(key).items.push(o.matrix);
    }
    function card(x,y,z,w,h,m,rot=pi,parent=street) {
      const a=new T.Mesh(flat,m);a.scale.set(w,h,1);a.position.set(x,y,z);a.rotation.y=rot;parent.add(a);return a;
    }
    function light(color,x,y,z,power,range,parent=base) {
      const l=new T.PointLight(color,power,range,1.65);l.position.set(x,y,z);parent.add(l);return l;
    }
    function wire(a,b,drop,r=.008,parent=street) {
      const p=new T.CatmullRomCurve3([new T.Vector3(...a),new T.Vector3((a[0]+b[0])/2,(a[1]+b[1])/2-drop,(a[2]+b[2])/2),new T.Vector3(...b)]);
      parent.add(new T.Mesh(new T.TubeGeometry(p,14,r,5),mat(0x101914)));
    }
    const glow=canvas(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      for(const [p,a] of [[0,.82],[.2,.46],[.55,.12],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    const halo=(x,y,z,w,h,color,rot=pi,parent=street)=>card(x,y,z,w,h,new T.MeshBasicMaterial({map:glow,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),rot,parent);
    const wall=surface('wall'),wood=surface('wood'),floor=surface('floor'),red=surface('rust');
    const iron=0x21312e, dark=0x0c1719, bronze=0x936742;
    floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(6,12);
    const floorMat=new T.MeshPhongMaterial({map:floor,specular:0x688e86,shininess:18});
    const ground=card(0,0,0,24,24,floorMat,0,base);ground.rotation.x=-pi/2;
    scene.background=new T.Color(0x09191e);scene.fog=new T.FogExp2(0x0b2023,.087);
    const hemi=new T.HemisphereLight(0xc0e4ef,0x624432,.68);scene.add(hemi);
    box(0,3.74,1,17,.14,9,iron);
    for(let x=-7;x<=7;x+=2)box(x,3.6,0,.13,.25,9,dark);
    // Fenêtre du guichet
    box(0,.43,.69,3.72,.9,.34,wall);
    box(0,.912,.82,3.88,.096,.92,wood);
    box(0,.889,.35,3.87,.052,.018,bronze);
    box(0,.882,1.285,3.87,.046,.022,bronze);
    box(0,.15,.48,3.7,.15,.06,iron);
    for(const x of [-1.78,1.78]){
      box(x,1.79,.60,.19,3.65,.34,iron);
      box(x,1.77,.4,.1,3.6,.07,red);
      for(let y=.5;y<3.2;y+=.44)box(x,y,.36,.034,.034,.026,bronze);
      box(Math.sign(x)*4.35,1.85,.68,4.94,3.7,.27,wall);
      box(Math.sign(x)*4.35,1.85,3.88,4.94,3.7,.27,wall);
    }
    box(0,3.04,.66,3.6,1.33,.3,iron);
    for(let i=0;i<15;i++){
      const y=2.39+i*.08;
      box(0,y,.45,3.46,.074,.12,red);
      box(0,y-.032,.38,3.46,.016,.035,0x4c1715);
    }
    for(const x of [-1.48,1.48])box(x,1.69,.55,.033,1.46,.09,bronze);
    box(0,2.32,.62,3.55,.057,.34,dark);
    // Kho đồ, sau lưng người chơi
    box(0,1.9,5.07,12,4,.25,wall);
    for(const side of [-1,1])box(side*3,1.8,3.1,.22,3.6,4.8,wall);
    for(let i=0;i<5;i++) {
      const x=(i-2)*1.12;
      for(const dx of [-.54,.54])box(x+dx,1.36,4.13,.04,2.72,.065,iron);
      for(let j=0;j<6;j++){
        const y=.17+j*.48;box(x,y,4.43,1.12,.052,.68,wood);
        // 18 ô giữa kệ dành cho đồ thất lạc, hộp ở đó chỉ hiện ở trang bìa.
        const on=i>0&&i<4&&(j===2||j===3)?street:base;
        for(let k=-1;k<=1;k++) {
          if(Math.random()<.15)continue;
          const cx=x+k*.344,h=.13+Math.random()*.26;
          box(cx,y+.03+h/2,4.42,.32,h,.50,[0x564433,0x8b704f,0x39453c,0x93694d,0x674737][(i+j+k+1)%5],on);
          box(cx,y+.03+h/2,4.165,.026,h,.009,0xbaa88b,on);
          box(cx+.078,y+.03+h/2,4.16,.094,.046,.01,j===1&&k===0?0xac3c2c:0xefe5bc,on);
        }
      }
    }
    const cold=mat(0xcefff1,true);
    box(0,2.96,2.55,1.42,.065,.15,iron);
    box(0,2.907,2.55,1.32,.042,.09,cold);
    halo(0,2.85,2.5,3.6,.86,0x62ddd0);
    for(const x of [-.58,.58])box(x,3.3,2.55,.015,.68,.015,dark);
    const tube=light(0x87eee2,0,2.69,2.6,4.6,4.6);
    const warm=light(0xffc589,-.97,1.4,.91,1.45,2.55);
    const key=light(0xffddb2,-.64,2.04,.96,2.45,3.8);
    const rim=light(0x85ebee,1.3,2,-1,4.5,4);
    const overhead=light(0xff3418,0,2.84,-.22,4.3,3,street);
    const neon=canvas(1024,256,(c,w,h)=>{
      c.fillStyle='#271011';c.fillRect(0,0,w,h);
      for(let i=0;i<3200;i++){c.fillStyle='#fdf3b51a';c.fillRect(Math.random()*w,Math.random()*h,Math.random()*13,Math.random()*2);}
      c.strokeStyle='#ff4936';c.lineWidth=4;c.shadowColor='#ff1900';c.shadowBlur=20;c.strokeRect(12,12,w-24,h-24);
      c.font='bold 166px Arial';c.textAlign='center';
      c.lineWidth=10;c.lineJoin='round';
      for(let j=0;j<5;j++){c.shadowBlur=20+j*7;c.strokeText('THẤT LẠC',512,198,899);}
      c.shadowBlur=0;c.fillStyle='#ff7253';c.fillText('THẤT LẠC',512,198,899);
      c.strokeStyle='#ffe3bb';c.lineWidth=3;c.strokeText('THẤT LẠC',512,198,899);
    });
    box(0,2.95,.33,3.65,.95,.17,dark,street);
    const litSign=card(0,2.95,.233,3.55,.88,mat(neon,true));
    const bloom=halo(0,2.91,.19,6.8,2.7,0xff2816);
    for(let i=0;i<6;i++)wire([5,3.72-i*.045,.25],[-4,3.7,.24],.1+Math.random()*.26);
    wire([2.3,3.7,.13],[1.87,2.5,.13],.67,.018);
    wire([-1.75,3.5,.05],[-2.3,2.6,.08],.6,.015);
    for(const side of [-1,1]){
      const x=side*3.9;
      box(x,1.57,.48,2.58,3.21,.2,iron,street);
      for(let i=0;i<39;i++)box(x,.04+i*.08,.362,2.4,.068,.05,0x363f39,street);
      box(x,3.36,.35,2.62,.32,.18,dark,street);
      box(x,3.36,.20,1.75,.043,.046,cold,street);
      halo(x,3.33,.13,4,.66,0x7fefe1);
      light(0x50d8db,x,2.98,-.41,4.6,4.75,street);
    }
    for(let i=0;i<5;i++) {
      const x=i%2===0?2.16:-2.2;
      const flyer=canvas(200,280,(c,w,h)=>{
        c.fillStyle=i===0?'#ead293':'#d0d0b4';c.fillRect(0,0,w,h);
        c.fillStyle='#812921';c.font='bold 21px Arial';c.textAlign='center';c.fillText(['TUYỂN GẤP','BẾN XE','THÔNG BÁO','CẦN TÌM','NỘI QUY'][i],100,33);
        c.fillStyle='#393d39';for(let k=0;k<12;k++)c.fillRect(14,48+k*17,130+Math.random()*47,5);
        c.fillStyle='#8d3028';c.fillRect(97,249,90,19);
      });
      const a=card(x+(i===4?.18:0),1.88-Math.floor(i/2)*.39,.51,.28,.385,mat(flyer));a.rotation.z=(i%2?1:-1)*.11;
    }
    // Quầy số 0 và ghế chờ bằng sắt
    const plaque=canvas(512,128,c=>{c.fillStyle='#1f4844';c.fillRect(0,0,512,128);c.strokeStyle='#dfdfbb';c.lineWidth=4;c.strokeRect(9,9,494,110);c.fillStyle='#f2ebc4';c.font='bold 64px Arial';c.textAlign='center';c.fillText('QUẦY  0',256,90);});
    card(0,.58,.51,1.25,.31,mat(plaque));
    for(let j=0;j<2;j++){
      const x=j?-3.56:3.42,z=j?-1.7:-.55;
      for(let i=-1;i<=1;i++){
        box(x+i*.57,.46,z,.52,.065,.52,0x48716b,street);
        box(x+i*.57,.76,z+.24,.52,.6,.065,0x48716b,street);
        box(x+i*.57,.73,z+.20,.47,.045,.018,0x293f3e,street);
        for(const k of [-1,1])box(x+i*.57+k*.28,.57,z,.032,.22,.035,iron,street);
      }
      box(x,.365,z,1.78,.084,.13,iron,street);
      for(const dx of [-.56,.56]){box(x+dx,.2,z,.068,.39,.1,iron,street);box(x+dx,.04,z,.09,.08,.61,iron,street);}
    }
    // Chỉ ghép các khối dùng chung chất liệu, giữ riêng nguồn sáng động.
    for(const {parent,m,items} of boxes.values()){
      const batch=new T.InstancedMesh(cube,m,items.length);
      items.forEach((p,i)=>batch.setMatrixAt(i,p));parent.add(batch);
    }
    const rain=new Float32Array(1200*6);
    for(let i=0;i<rain.length;i+=6){
      rain[i]=Math.random()*18-9;rain[i+1]=Math.random()*4;rain[i+2]=-Math.random()*7-.9;
      rain[i+3]=rain[i]-.017;rain[i+4]=rain[i+1]-.17;rain[i+5]=rain[i+2];
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(rain,3));
    const drops=new T.LineSegments(g,new T.LineBasicMaterial({color:0xb8f2ff,opacity:.19,transparent:true,depthWrite:false}));
    drops.frustumCulled=false;scene.add(drops);
    const waiting=window.People3D?.create(Story.LOOK.me,{relaxed:true,prop:'lunch'});
    if(waiting){waiting.group.position.set(-.42,0,-.57);waiting.group.rotation.y=.14;street.add(waiting.group);}
    const shadow=card(-.42,.003,-.65,1.2,2,new T.MeshBasicMaterial({map:glow,color:0x050607,transparent:true,depthWrite:false}));shadow.rotation.set(-pi/2,0,0);
    const mirror=new T.WebGLRenderTarget(768,432);
    const wet=new T.ShaderMaterial({
      uniforms:{image:{value:mirror.texture},clock:{value:0}},
      vertexShader:'varying vec4 screen;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);screen=gl_Position;}',
      fragmentShader:`uniform sampler2D image;uniform float clock;varying vec4 screen;
      void main(){
        vec2 uv=screen.xy/screen.w*.5+.5;
        float y=uv.y;
        float d=sin(y*587.+clock*1.4+uv.x*53.)*.007+sin(y*1765.-clock*1.7+uv.x*32.)*.008;
        vec3 reflected=texture2D(image,vec2(uv.x+d,1.-y+d)).rgb;
        gl_FragColor=vec4(reflected,.22+abs(d)*8.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,transparent:true,depthWrite:false
    });
    const pool=card(0,.007,-4,18,9,wet);pool.rotation.set(-pi/2,0,0);
    const reflectedCamera=new T.PerspectiveCamera();
    let lastReflection=-1;
    function reflect(renderer,camera,time) {
      if(time-lastReflection<.28)return;
      lastReflection=time;
      reflectedCamera.copy(camera);reflectedCamera.position.y*=-1;
      const dir=camera.getWorldDirection(new T.Vector3());dir.y*=-1;
      reflectedCamera.lookAt(dir.add(reflectedCamera.position));
      ground.visible=pool.visible=drops.visible=false;
      renderer.setRenderTarget(mirror);renderer.render(scene,reflectedCamera);renderer.setRenderTarget(null);
      ground.visible=pool.visible=drops.visible=true;
    }
    // Trong ca, đèn dời về đúng chỗ có bóng đèn: đèn bàn bên trái, máng tuýp ngoài sảnh.
    let title=true;
    function place(menu) {
      if(menu){key.position.set(-.64,2.04,.96);warm.position.set(-.97,1.4,.91);rim.position.set(1.3,2,-1);tube.position.set(0,2.69,2.6);tube.color.set(0x87eee2);key.color.set(0xffddb2);rim.color.set(0x85ebee);rim.distance=4;}
      else {key.position.set(-.46,1.96,1.12);warm.position.set(-.72,1.27,.86);rim.position.set(2.1,2.66,-.8);tube.position.set(0,2.62,2.92);tube.color.set(0xc6e8d8);key.color.set(0xffe2c0);rim.color.set(0xa9dccb);rim.distance=6;}
    }
    function update(t,dt,menu,calm){
      street.visible=menu;
      const hum=Math.sin(t*8);
      if(menu) {
        hemi.intensity=.68;key.intensity=.8;warm.intensity=1.45;rim.intensity=1.1;tube.intensity=4.6+hum*.12;
      } else {
        hemi.intensity=.25;key.intensity=3;warm.intensity=1.15;rim.intensity=2.8;tube.intensity=5.2+hum*.12;
      }
      if(menu!==title)place(title=menu);
      const on=calm||t%11>0.36||Math.sin(t*45)>0?1:.22;
      litSign.material.color.setScalar(on);overhead.intensity=on*5.2;bloom.material.opacity=on*.57;
      wet.uniforms.clock.value=t;
      if(menu)waiting?.update(t,dt,{walk:0,talking:false,demon:0,lit:false});
      for(let i=0;i<rain.length;i+=6){
        let y=rain[i+1]-dt*(3.3+i%11*.19);if(y<0)y+=4;rain[i+1]=y;rain[i+4]=y-.17;
      }
      g.attributes.position.needsUpdate=true;
      drops.position.z=menu?0:-2.7; // trong ca: chỉ rơi ngoài hiên
    }
    return {update,reflect,warm,street,card,halo,maps:{wall,wood,floor,rust:red,glow},lights:{hemi,tube,warm,key,rim}};
  }
  return {build,canvas,merge};
})();
