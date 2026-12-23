/* Một WebGL context dùng chung qua các màn. Hỏng WebGL vẫn chơi được với tranh gốc. */
window.World = (() => {
  const T=window.THREE, canvas=document.getElementById('world');
  const root=document.documentElement;
  let renderer,scene,camera,station,desk,view='title',then=0,width,height;
  let detail=1,slow=0,times=[],before=0,settled=false; // máy yếu thì giảm độ nét chứ không để giật
  const quiet=matchMedia('(prefers-reduced-motion:reduce)');
  function fallback(e) {
    console.warn('Đang dùng tranh 2D.',e?.message || 'WebGL không khả dụng');
    root.classList.remove('depth','atDesk');
    canvas.hidden=true;
    renderer?.dispose();renderer=null;
  }
  function resize(){
    width=innerWidth;height=innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2050000/(width*height)))*detail);
    renderer.setSize(width,height,false);
    camera.aspect=width/height;camera.updateProjectionMatrix();
  }
  function screen(name) {
    view=name;root.dataset.view=name;
    if(!renderer)return;
    root.classList.toggle('atDesk',!!desk&&view==='game');
    const title=view!=='game';
    if(desk)desk.show(!title);
    canvas.hidden=view==='title'||(!title&&!desk); // trang bìa là cửa cuốn, không cần vẽ cảnh 3D
    if(!canvas.hidden&&!then) {then=performance.now();requestAnimationFrame(frame);}
  }
  function frame(now) {
    if(!renderer||canvas.hidden){then=0;return;}
    if(now-then<(view==='game'?7.5:90)){requestAnimationFrame(frame);return;}
    const dt=Math.min(.1,(now-then)/1000),t=now/1000;
    then=now;
    try {
      if(width!==innerWidth||height!==innerHeight)resize();
      const menu=view!=='game';
      station.update(t,dt,menu,quiet.matches);
      if(menu){
        const breathe=quiet.matches?0:Math.sin(t*.34)*.043;
        camera.fov=43;
        const aspect=camera.aspect;
        camera.position.set(2.04+breathe,1.20,-6.32-Math.max(0,1.43-aspect)*1.85);
        camera.lookAt(.81*aspect,1.44,.12);
        camera.updateProjectionMatrix();
        station.reflect(renderer,camera,t);
      }else{desk.draw(t,dt);pace(dt*1000);}
      renderer.render(scene,camera);
    }catch(e){return fallback(e);}
    requestAnimationFrame(frame);
  }
  function pace(ms){
    slow+=ms;times.push(ms);if(times.length<45&&(slow<1500||times.length<12))return;
    const average=times.sort((a,b)=>a-b)[times.length>>1];slow=0;times=[]; // lấy số giữa để một cú khựng lẻ không tính
    if(settled)return;
    if(before&&average>before*.92){detail=Math.min(1,detail/.8);settled=true;return resize();} // giảm nét mà không nhanh hơn thì trả lại
    before=0;
    if(average>21&&detail>.65){before=average;detail*=.8;resize();}
  }
  function start() {
    if(!T||!window.Station3D)return;
    try {
      const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
      if(!context)return;
      renderer=new T.WebGLRenderer({canvas,context,antialias:true});
      scene=new T.Scene();camera=new T.PerspectiveCamera(45,1,.025,38);
      resize();
      station=Station3D.build(scene);
      const props=new T.Group();scene.add(props);
      const items={};
      const prop=(id,x,z,a)=>{
        const model=Props3D.make(id);model.position.set(x,.961,z);
        model.rotation.y=a;props.add(model);items[id]=model;
      };
      prop('phone',-1.15,.65,.25);prop('light',-.89,.6,.32);
      prop('lamp',.67,1.03,-.32);prop('rules',.93,.86,-.16);
      prop('bell',.36,.61,-.18);prop('book',.03,1.01,-.09);prop('stub',-.32,.92,.11);
      prop('parcel',-.55,.56,.06);
      if(window.Counter3D)desk=Counter3D.build({scene,camera,renderer,station,canvas,props,items});
      root.classList.add('depth');
      canvas.addEventListener('webglcontextlost',()=>fallback());
      screen(view);
    } catch(e){fallback(e);}
  }
  start();
  return {screen,get desk(){return renderer&&desk;},get enabled(){return !!renderer;},get stats(){return renderer?.info.render;}};
})();
