/* Một WebGL context dùng chung qua các màn. Hỏng WebGL vẫn chơi được với tranh gốc. */
window.World = (() => {
  const T=window.THREE, canvas=document.getElementById('world');
  const root=document.documentElement;
  let renderer,scene,camera,station,desk,view='title',then=0,scrollX=0,scrollY=0,width,height;
  let detail=1,slow=0,count=0; // máy yếu thì giảm độ nét chứ không để giật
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
    canvas.hidden=!title&&!desk;
    if(!canvas.hidden&&!then) {then=performance.now();requestAnimationFrame(frame);}
  }
  function frame(now) {
    if(!renderer||canvas.hidden){then=0;return;}
    if(now-then<(view==='game'?13:view==='title'?31:90)){requestAnimationFrame(frame);return;}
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
        camera.position.set(2.04+breathe+scrollX,1.20+scrollY,-6.32-Math.max(0,1.43-aspect)*1.85);
        camera.lookAt(.81*aspect,1.44,.12);
        camera.updateProjectionMatrix();
        station.reflect(renderer,camera,t);
      }else{desk.draw(t,dt);if(dt<.1)pace(dt*1000);}
      renderer.render(scene,camera);
    }catch(e){return fallback(e);}
    requestAnimationFrame(frame);
  }
  function pace(ms){
    slow+=ms;if(++count<45)return;
    const average=slow/count;slow=count=0;
    if(average>27&&detail>.55){detail=Math.max(.55,detail*.8);resize();}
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
      addEventListener('pointermove',e=>{
        if(view!=='title'||quiet.matches)return;
        scrollX=(e.clientX/innerWidth-.5)*.1;
        scrollY=(e.clientY/innerHeight-.5)*.06;
      });
      screen(view);
    } catch(e){fallback(e);}
  }
  start();
  return {screen,get desk(){return renderer&&desk;},get enabled(){return !!renderer;},get stats(){return renderer?.info.render;}};
})();
