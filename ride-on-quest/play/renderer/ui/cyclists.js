// Montréal Free Ride. Local axes are +Y up, +Z forward. Dimensions in metres.
(function (RQ) {
  const names = RQ.i18n?.lang === 'fr' ? {
    uni: 'Monocycliste', single: 'Vélo monovitesse',
    cargo: 'Maman à vélo cargo', office: 'Trajet au bureau'
  } : {
    uni: 'Unicyclist', single: 'Single-speed rider',
    cargo: 'Cargo bike mom', office: 'Business commuter'
  };

  function create(T, id, shared) {
    if (!Object.hasOwn(names, id)) return null;
    const uni = id === 'uni', sport = id === 'single', cargo = id === 'cargo', office = id === 'office';
    const ink = 0x202336, steel = 0xb4cad2, cream = 0xfff4d6, leather = 0x984d2e;
    const skin = sport ? 0x914c34 : office ? 0xbe7452 : 0xf3ac78;
    const coat = uni ? 0x9545cd : sport ? 0xf34438 : cargo ? 0xffb42a : 0x344c71;
    const paint = uni ? 0xffbc27 : sport ? 0x29dfc4 : cargo ? 0x13948e : 0x722e41;
    const helmet = uni ? 0x37dacf : sport ? cream : cargo ? 0xc64143 : ink;
    const group = new T.Group(), V = T.Vector3, up = new V(0,1,0);
    const material = new T.MeshLambertMaterial({vertexColors:true, flatShading:true});
    // Batch rigid parts by joint so details like spokes cost no extra draws.
    function batch(name) {
      const node = new T.Group();
      node.name = name;
      group.add(node);
      return node;
    }
    const frame = batch('frame'), torso = batch('torso');
    let body = frame;
    function part(parent, geometry, color, x,y,z) {
      const mesh = new T.Mesh(geometry, material);
      mesh.position.set(x,y,z);
      mesh.userData.tint = new T.Color(color);
      parent.add(mesh);
      return mesh;
    }
    const box = (c,x,y,z,w,h,d,parent=body) => part(parent,new T.BoxGeometry(w,h,d),c,x,y,z);
    function oval(c,x,y,z,w,h,d) {
      const m = part(body,new T.SphereGeometry(1,10,7),c,x,y,z);
      m.scale.set(w,h,d);
      return m;
    }
    function tube(parent,c,r,[x,y,z],[a,b,d]) {
      const v = new V(a-x,b-y,d-z);
      const m = part(parent,new T.CylinderGeometry(r,r,v.length(),7),c,(x+a)/2,(y+b)/2,(z+d)/2);
      m.quaternion.setFromUnitVectors(up,v.normalize());
    }
    const bar = (c,r,p,q) => tube(body,c,r,p,q);
    function bake(node, index) {
      if (shared?.[index]) {
        for (const m of node.children) m.geometry.dispose();
        node.clear();
        node.add(new T.Mesh(shared[index], material));
        return;
      }
      const pos=[], colors=[];
      for (const m of node.children) {
        m.updateMatrix();
        const g=m.geometry, attr=g.attributes.position, v=new V(), color=m.userData.tint;
        for (let i=0;i<(g.index ? g.index.count : attr.count);i++) {
          v.fromBufferAttribute(attr,g.index ? g.index.getX(i) : i).applyMatrix4(m.matrix);
          pos.push(v.x,v.y,v.z);
          colors.push(color.r,color.g,color.b);
        }
        g.dispose();
      }
      node.clear();
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geometry.computeVertexNormals();
      if (shared) shared[index] = geometry;
      node.add(new T.Mesh(geometry,material));
    }

    const radius = uni ? .39 : cargo ? .29 : .34;
    const rear = uni ? 0 : cargo ? -.84 : -.48, front = cargo ? .72 : .59;
    const axle = uni ? radius : .31, hip = uni ? 1.08 : 1.0, seat = uni ? 0 : -.13;
    const wheels=[];
    function wheel(z) {
      const w=batch('wheel');
      w.position.set(0,radius,z);
      wheels.push(w);
      for (const [r,t,c] of [[radius-.026,.026,ink],[radius-.055,.012,sport?paint:steel]]) {
        part(w,new T.TorusGeometry(r,t,6,32),c,0,0,0).rotation.y=Math.PI/2;
      }
      tube(w,steel,.04,[-.07,0,0],[.07,0,0]);
      for(let i=0;i<12;i++) {
        const a=i*Math.PI/6;
        tube(w,steel,.005,[0,0,0],[0,(radius-.055)*Math.sin(a),(radius-.055)*Math.cos(a)]);
      }
      box(0xffa52b,0,radius-.09,0,.025,.045,.025,w);
    }
    wheel(rear);
    const saddle=[0,hip-.08,seat], crank=[0,axle,0];
    const grip=[0,sport ? .96:1.10,sport ? .59:.46];
    if (!uni) {
      wheel(front);
      const stem=[0,.85,front-.13];
      bar(paint,.036,crank,stem);
      bar(paint,.024,stem,[0,cargo ? .48:.83,seat]);
      bar(paint,.03,crank,saddle);
      bar(steel,.023,stem,grip);
      bar(ink,.022,[-.29,grip[1],grip[2]],[.29,grip[1],grip[2]]);
      for (const s of [-1,1]) {
        const hub=[.07*s,radius,rear];
        bar(paint,.018,hub,crank);
        bar(paint,.018,hub,saddle);
        bar(paint,.019,stem,[s*.066,radius,front]);
      }
      for(const s of [-1,1]) bar(ink,.009,[.082,axle+s*.09,0],[.082,radius+s*.04,rear]);
      part(body,new T.TorusGeometry(.09,.011,5,20),steel,.082,axle,0).rotation.y=Math.PI/2;
      if (office || cargo) {
        box(leather,0,.725,rear,.24,.045,cargo ? .78:.43);
        for (const s of [-1,1]) bar(steel,.015,[s*.08,radius,rear],[s*.08,.72,rear-.14]);
      }
    } else {
      for(const s of [-1,1]) bar(paint,.023,[s*.07,radius,0],[s*.07,.81,0]);
      bar(steel,.035,[0,.8,0],saddle);
    }
    oval(ink,0,hip-.073,seat,.115,.047,.15);
    const lean = sport ? .31:office ? .11:cargo ? .08:0;
    const shoulder = hip+(sport ? .37:.46), z = seat+lean;
    oval(ink,0,hip,seat,.17,.119,.14);
    body = torso;
    box(coat,0,(hip+shoulder)/2,seat+lean/2,.36,Math.hypot(lean,shoulder-hip),.23).rotation.x=Math.atan2(lean,shoulder-hip);
    bar(skin,.078,[0,shoulder-.03,z],[0,shoulder+.13,z+.035]);
    function head(x,y,z,hue,k) {
      oval(skin,x,y,z,.145*k,.17*k,.143*k);
      oval(ink,x,y+.016*k,z-.054*k,.153*k,.155*k,.119*k);
      oval(hue,x,y+.11*k,z,.176*k,.132*k,.197*k);
      box(hue,x,y+.07*k,z+.15*k,.27*k,.03*k,.15*k);
      for(const s of [-1,1]) {
        box(ink,x+s*.055*k,y,z+.135*k,.026*k,.042*k,.016*k);
        box(ink,x+s*.063*k,y+.225*k,z,.028*k,.012*k,.11*k);
      }
      box(cream,x,y+.11*k,z-.195*k,.124*k,.035*k,.012*k);
    }
    head(0,shoulder+.19,z+.04,helmet,1);
    const legs=[];
    for(const s of [-1,1]) {
      const hand=uni?[s*.71,1.42,.04]:[s*.254,grip[1],grip[2]];
      const elbow=uni?[s*.45,1.44,-.05]:[s*.249,shoulder-.27,z+.12];
      oval(coat,...elbow,.072,.072,.072);
      oval(coat,s*.155,shoulder-.06,z,.087,.086,.09);
      bar(coat,.085,[s*.145,shoulder-.06,z],elbow);
      // The grips anchor the forearms. The unicyclist balances with free arms.
      if (!uni) body = frame;
      bar(sport?skin:coat,.061,elbow,hand);
      oval(sport?ink:skin,...hand,.066,.069,.07);
      body = torso;
      const thigh=batch('thigh'), shin=batch('shin'), shoe=batch('pedal'), arm=batch('crank');
      tube(thigh,office?coat:ink,.083,[0,0,0],[0,.43,0]);
      part(thigh,new T.SphereGeometry(.073,8,6),office?coat:ink,0,.43,0);
      tube(shin,sport?skin:office?coat:ink,.059,[0,0,0],[0,.43,0]);
      box(office?leather:cream,0,0,.035,.123,.092,.235,shoe);
      box(ink,0,-.052,.035,.135,.025,.24,shoe);
      box(ink,0,-.075,.055,.14,.026,.087,shoe);
      box(steel,0,.077,0,.027,.16,.03,arm);
      arm.position.set(s*.095,axle,0);
      legs.push({s,thigh,shin,shoe,arm});
    }
    if (uni) {
      for (const y of [1.23,1.32,1.41]) box(cream,0,y,0,.368,.036,.238);
      oval(0xffb72a,0,1.51,-.12,.162,.112,.09);
    } else if (sport) {
      bar(ink,.037,[-.16,1.36,.031],[.16,1.08,-.22]);
      box(ink,0,1.18,-.175,.425,.235,.135).rotation.x=.68;
      box(paint,0,1.22,-.245,.35,.051,.034).rotation.x=.68;
    } else if (cargo) {
      oval(0x643326,.064,1.65,-.175,.091,.078,.098);
      oval(0x643326,.106,1.57,-.24,.075,.18,.073).rotation.z=.35;
      body = frame;
      box(0x225269,0,.91,rear-.13,.33,.41,.082);
      box(0x46a8bc,0,.975,rear,.285,.36,.216);
      head(0,1.25,rear,0xf78629,.81);
      for(const s of [-1,1]) {
        bar(0x46a8bc,.047,[s*.095,1.065,rear],[s*.155,.99,rear+.143]);
        oval(skin,s*.155,.99,rear+.143,.04,.042,.044);
        bar(ink,.026,[s*.176,.75,rear-.2],[s*.176,1.01,rear-.2]);
        bar(ink,.024,[s*.176,1.01,rear-.2],[s*.176,1.01,rear+.2]);
        box(paint,s*.24,.57,rear,.208,.34,.58);
        box(cream,s*.24,.62,rear-.294,.17,.043,.016);
        bar(0x244c70,.052,[s*.083,.82,rear],[s*.135,.76,rear+.19]);
        oval(cream,s*.145,.74,rear+.21,.058,.045,.091);
      }
      box(0xff4848,0,.78,rear-.38,.117,.06,.035);
    } else {
      box(0x22314b,0,1.218,-.188,.012,.39,.019).rotation.x=.235;
      box(cream,0,1.415,.078,.133,.123,.04);
      box(0xc93548,0,1.36,.107,.043,.17,.022).rotation.x=.19;
      box(cream,0,1.46,-.126,.248,.046,.05);
      body = frame;
      box(leather,-.19,.575,rear,.154,.352,.438);
      box(0xca8049,-.19,.69,rear,.16,.122,.45);
      box(0xffcf68,-.273,.63,rear,.019,.062,.058);
      box(0xff4232,0,.73,rear-.222,.105,.055,.023);
    }
    group.children.forEach(bake);
    // Roll around the seated hips in rider space, independent of road pitch and yaw.
    torso.position.y = hip;
    torso.children[0].position.y = -hip;
    const maxLean = T.MathUtils.degToRad(uni ? 3.5 : sport ? 2.8 : office ? 2 : 1.7);
    let effort = 0;

    // The unicycle is direct drive. Freewheels can coast while the pedals stop.
    let phase=0;
    function update(dt,speed,cadence,grade=0) {
      const travel=Math.abs(speed)*dt/radius;
      for(const w of wheels) w.rotation.x=(w.rotation.x+travel)%(2*Math.PI);
      const rpm=Number.isFinite(cadence)?Math.max(0,cadence):Math.min(95,speed*15);
      phase=(phase+(uni?travel:speed>0?rpm*dt*Math.PI/30:0))%(2*Math.PI);
      // Shift toward each descending pedal. Ease out at rest and soften fast spins.
      const spin = uni ? Math.abs(speed) / radius * 30 / Math.PI : rpm;
      const target = speed > 0 ? Math.min(1, spin / 35, 110 / Math.max(1, spin)) : 0;
      effort += (target - effort) * (1 - Math.exp(-dt / .15));
      // Local +Z is forward. Keep the hips seated and hands on the grips.
      // The unicyclist stays upright relative to the wheel.
      const slope = Number.isFinite(grade) ? Math.min(1, Math.abs(grade) / .10) : 0;
      const tuck = uni ? 0 : slope * (grade < 0 ? .145 : .095) * Math.min(1, Math.abs(speed));
      torso.rotation.x += (tuck - torso.rotation.x) * -Math.expm1(-dt / .45);
      torso.rotation.z = -maxLean * effort * Math.sin(phase);
      for (const {s,thigh,shin,shoe,arm} of legs) {
        const a=phase+(s<0?Math.PI:0);
        arm.rotation.x=a;
        const y=axle+.155*Math.cos(a)+.075, foot=.155*Math.sin(a)-.055;
        shoe.position.set(s*.131,y,foot);
        // Two equal-length leg segments. Choose the forward knee solution.
        const dy=y-hip, dz=foot-seat, d=Math.hypot(dy,dz);
        const k=Math.sqrt(Math.max(0,.43**2-d*d/4))/d;
        const ky=(hip+y)/2+dz*k, kz=(seat+foot)/2-dy*k;
        thigh.position.set(s*.131,hip,seat);
        thigh.rotation.x=Math.atan2(kz-seat,ky-hip);
        shin.position.set(s*.131,ky,kz);
        shin.rotation.x=Math.atan2(foot-kz,y-ky);
      }
    }
    update(0,0,0);
    return {group,update,material};
  }
  // Existing records, training plans and shared ghosts use these stable keys.
  const slots = {single:'warrior', uni:'wizard', cargo:'monk', office:'priest'};
  const legacy = {warrior:'single', wizard:'uni', monk:'cargo', priest:'office',
    valkyrie:'single', elf:'uni', samurai:'cargo', mercenary:'office'};
  function resolve(id, savedKey) {
    return rider(id) || rider(legacy[id]) || rider(legacy[savedKey]) || rider('single');
  }
  function select(settings, id) {
    settings.cyclist = resolve(id, settings.rideHero).id;
    settings.rideHero = slots[settings.cyclist];
  }
  for (const [key, profile] of Object.entries(RQ.data?.HEROES || {})) {
    profile.n = resolve(key).name;
  }
  const poses = ['ready', 'step', 'swing', 'hurt'];
  function rider(id) {
    return Object.hasOwn(names, id) ? {id, name: names[id], sprite: 'cyclist-' + id} : null;
  }
  function sprite(key, view, frame) {
    if (!key?.startsWith('cyclist-')) return null;
    const who = rider(key.slice(8));
    if (!who) return null;
    const pose = view === 'guard' ? 'guard' : view === 'battle' ? poses[frame] : 'ready';
    return { url: '../assets/hero/cyclists/' + who.id + '-' + (pose || 'ready') + '.webp',
      w: 144, h: 144, scale: (view === 'front' ? 28 : 36) / 144 };
  }
  RQ.cyclists={names,create,rider,sprite,resolve,select};
})(window.RQ);
