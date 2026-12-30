// Montréal's two worlds have independent saves. Only carry the chosen rider and route between them.
(function (RQ) {
  const element = (tag, cls, label) => {
    const e = document.createElement(tag);
    e.className = cls;
    if (label != null) e.textContent = label;
    return e;
  };
  function button(label, action, cls = '') {
    const b = element('button', cls, label);
    b.onclick = action;
    return b;
  }

  RQ.monsterToggle = function (settings, save) {
    const toggle = button(RQ.i18n.t('hunt.off'), () => {
      settings.noMonsters = !settings.noMonsters;
      toggle.refresh();
      save();
    }, 'no-monsters');
    toggle.refresh = () => toggle.setAttribute('aria-pressed', !!settings.noMonsters);
    toggle.refresh();
    return toggle;
  };

  RQ.huntOptions = function (settings, save) {
    const hunts = element('div', 'mt-nav hunt-options');
    const frequency = element('select', '');
    frequency.setAttribute('aria-label', RQ.i18n.t('hunt.frequency'));
    for (const id of ['low', 'normal', 'high']) {
      frequency.add(new Option(RQ.i18n.t('hunt.' + id), id));
    }
    frequency.value = settings.huntFrequency || 'normal';
    frequency.disabled = !!settings.noMonsters;
    frequency.onchange = () => { settings.huntFrequency = frequency.value; save(); };
    hunts.append(RQ.monsterToggle(settings, () => {
      frequency.disabled = settings.noMonsters;
      save();
    }), frequency);
    return hunts;
  };

  RQ.montrealMenu = function ({host, settings, save, start, back, minutes, page, badges}) {
    const fr = RQ.i18n.lang === 'fr';
    const {tour, net} = RQ.montreal;
    const {courses} = RQ.mapData;
    const menu = element('section', 'mtl');
    host.replaceChildren(menu);
    function stage(name) {
      menu.className = 'mtl ' + name;
      menu.replaceChildren();
      menu.scrollTop = 0;
    }
    const port = {id:'old-port', name:fr ? 'Vieux-Port' : 'Old Port'};
    const island = tour ? courses : RQ.montreal.islandRoutes;
    const network = [island[0], tour ? port : courses[0], ...island.slice(1)];
    function openRoute(id) {
      const url = new URL(location.href);
      if (id === port.id) url.searchParams.delete('route');
      else url.searchParams.set('route', 'island');
      url.hash = new URLSearchParams({course:id, rider:settings.cyclist || settings.rideHero});
      location.assign(url.href);
    }
    function enterNetwork() {
      if (tour) return riders();
      const url = new URL(location.href);
      url.searchParams.set('route', 'island');
      url.hash = 'riders';
      location.assign(url.href);
    }
    function title() {
      stage('mt-title');
      const logo = element('h1', 'mt-logo', 'VÉLO ');
      logo.append(element('span', '', '514'));
      const actions = element('div', 'mt-actions');
      actions.append(button(fr ? `▶  Île de Montréal · ${network.length} parcours` : `▶  Island network · ${network.length} routes`, enterNetwork, 'gold'),
        button(RQ.i18n.t('hunt.book'), badges, 'mt-book'));
      menu.append(logo, element('div', 'mt-city', 'MONTRÉAL'), actions);
    }

    function riders(heroes = false) {
      stage('mt-riders');
      const grid = element('div', 'mt-grid');
      const roster = heroes ? RQ.data.HERO_PLAY.map(id => [id, RQ.data.HEROES[id].n])
        : Object.entries(RQ.cyclists.names);
      roster.forEach(([id, name], i) => {
        const card = button('', () => {
          settings.cyclist = heroes ? null : id;
          if (heroes) settings.rideHero = id;
          save();
          routes();
        }, 'mt-card');
        const art = element(heroes ? 'img' : 'span', 'mt-art sprite-' + i);
        if (heroes) { art.alt = ''; RQ.ui.setSprite(art, id); }
        card.append(art, element('span', '', name));
        if (id === (settings.cyclist || settings.rideHero)) card.classList.add('chosen');
        grid.append(card);
      });
      const nav = element('div', 'mt-nav');
      nav.append(button((fr ? '‹ Accueil' : '‹ Title'), title), button(heroes ? (fr ? 'Cyclistes' : 'Cyclists') : (fr ? 'Héros' : 'RPG heroes'), () => riders(!heroes)));
      menu.append(element('h2', '', (fr ? 'Choisissez votre cycliste' : 'Choose your rider')), grid, nav);
    }

    function routes() {
      stage('mt-routes');
      let selected = courses.find(c => c.id === settings.courseId) || courses[0];
      let side = settings.courseSide === 'left' ? 'left' : 'right';
      const coast = net.roads.filter(r => !r.kind);
      let area = coast.findIndex(r => r.id === settings.tourStart);
      if (area < 0) area = 0;
      const left = element('div', 'mt-left'), panel = element('div', 'mt-panel');
      const map = element('canvas', 'mt-map');
      map.setAttribute('aria-label', (fr ? 'Carte des parcours de Montréal' : 'Montréal route map'));
      const list = element('div', 'mt-index');
      const details = element('div', 'mt-details');
      details.setAttribute('aria-live', 'polite');
      const directions = element('div', 'mt-nav');
      const starts = element('div', 'mt-nav');
      const district = element('span', 'mt-area');
      const move = n => { area = (area + n + coast.length) % coast.length; refresh(); };
      starts.append(button('‹', () => move(-1)), district, button('›', () => move(1)));
      const choose = (c, index) => {
        selected = c;
        if (index != null) area = index;
        refresh();
      };
      const atlas = drawAtlas(map, net, courses, tour, choose);
      // An active ride can only switch within its loaded road graph.
      const entries = back ? courses : network;
      for (const c of entries) {
        const label = c.id === port.id ? port.name + ' · ' + RQ.units.dist(5.2145).replace('.', fr ? ',' : '.') : c.name;
        list.append(button(label, () => courses.includes(c) ? choose(c) : openRoute(c.id)));
      }
      for (const id of ['right', 'left']) {
        directions.append(button('', () => { side = id; refresh(); }, 'side-btn ' + id[0]));
      }
      function refresh() {
        const c = selected;
        settings.courseId = c.id;
        settings.courseSide = side;
        if (tour) settings.tourStart = coast[area].id;
        save();
        [...list.children].forEach((b,i) => b.setAttribute('aria-pressed', entries[i] === c));
        starts.hidden = !(tour && c.loop);
        if (tour) district.textContent = coast[area].name;
        [...directions.children].forEach((b,i) => {
          b.textContent = c.loop ? [(fr ? 'Sens horaire' : 'Clockwise'),(fr ? 'Sens antihoraire' : 'Counterclockwise')][i] : (fr ? 'Départ : ' : 'From ') + c.labels.at(i ? -1 : 0);
          b.setAttribute('aria-pressed', side === (i ? 'left' : 'right'));
        });
        const climb = side === 'left' && c.down != null ? c.down : c.up;
        details.replaceChildren(element('strong', '', c.name),
          element('span', '', RQ.units.dist(c.dist/1000) + ' · ↑ ' + RQ.units.elev(climb) + ' · ' + c.maxGrade + '% max'));
        atlas(c, side, coast[area]);
      }
      const footer = element('div', 'mt-nav course-foot');
      footer.append(button(back ? (fr ? '‹ Retour' : '‹ Back') : (fr ? '‹ Cyclistes' : '‹ Riders'), back || (() => riders())),
        button(back ? (fr ? 'Changer' : 'Switch route') : (fr ? 'Partir ▶' : 'Start ride ▶'), () => start(selected.id, side), 'gold go-btn'));
      left.append(map, details, directions, starts, footer);
      panel.append(element('h2', '', fr ? 'Choisissez un parcours' : 'Choose a route'), list);
      if (!back) {
        const options = element('details', 'mt-options');
        const summary = element('summary', '');
        const loads = element('div', 'mt-nav');
        for (const mode of ['grade','erg']) loads.append(button(mode === 'erg' ? 'ERG' : (fr ? 'Pente' : 'Grade'), () => {
          settings.rideMode = mode; save(); update();
        }));
        function update() {
          summary.textContent = (tour && settings.fullLap !== false ? (fr ? 'Parcours complet' : 'Full route') : settings.minutes + ' min') +
            ' · ' + (settings.rideMode === 'erg' ? 'ERG' : (fr ? 'Pente' : 'Grade'));
          [...loads.children].forEach((b,i) => b.setAttribute('aria-pressed', settings.rideMode === (i ? 'erg' : 'grade')));
        }
        options.append(summary, minutes(), loads);
        options.addEventListener('click', update);
        update();
        panel.prepend(options, RQ.huntOptions(settings, save));
      }
      menu.append(left, panel);
      refresh();
    }
    const incoming = new URLSearchParams(location.hash.slice(1));
    const target = courses.find(c => c.id === incoming.get('course'));
    if (page === 'routes') routes();
    else if (target) {
      history.replaceState(history.state, '', location.pathname + location.search);
      const rider = incoming.get('rider');
      if (Object.hasOwn(RQ.cyclists.names, rider)) settings.cyclist = rider;
      else if (RQ.data.HERO_PLAY.includes(rider)) {
        settings.cyclist = null;
        settings.rideHero = rider;
      }
      settings.courseId = target.id;
      routes();
    }
    else if (location.hash === '#riders') {
      history.replaceState(history.state, '', location.pathname + location.search);
      riders();
    } else title();
  };

  // Rotate the game grid into the long, west-to-east axis of the island.
  function drawAtlas(canvas, net, courses, tour, choose) {
    const w = canvas.width = 400, h = canvas.height = 180;
    const g = canvas.getContext('2d');
    const roads = courses.map(c => c.roads.map(key => net.roads[net.byName.get(key)]));
    const raw = roads[0].flatMap(r => r.grid);
    const extent = k => {
      const values = raw.map(p => p[k]);
      return [Math.min(...values), Math.max(...values)];
    };
    const [top,bottom] = extent(0), [west,east] = extent(1);
    const scale = Math.min(360/(east-west), 140/(bottom-top));
    const xy = ([r,c]) => tour ? [(.6*c-.45*r+610)/4, (.45*c+.6*r-650)/4]
      : [200+(c-(west+east)/2)*scale,90+(r-(top+bottom)/2)*scale];
    const lines = roads.map(route => route.map(road => road.grid.filter((_,i,a) => !tour || i%5===0 || i===a.length-1).map(xy)));
    const box = (x,y,a,b,color) => { g.fillStyle=color; g.fillRect(Math.round(x),Math.round(y),a,b); };
    let seed = 43;
    const rand = n => Math.floor((seed=seed*16807%2147483647)/2147483647*n);
    box(0,0,w,h,'#195580');
    for (let i=0;i<550;i++) box(rand(w),rand(h),2+rand(6),1,rand(2)?'#26799b':'#1d638e');
    g.beginPath();
    if (tour) {
      for (const line of lines[0]) for (const p of line) g.lineTo(...p);
      g.closePath();
    } else {
      // The Old Port loop is inland. Use its terrain mask for the shoreline.
      const {water} = RQ.montreal.grid;
      for (let r=0;r<241;r++) for (let c=0;c<241;c++) {
        if (water[r*241+c]) continue;
        const [x,y]=xy([r-.5,c-.5]);
        g.rect(x,y,scale+.1,scale+.1);
      }
    }
    if (tour) for (const [color,size] of [['#36a5af',16],['#f6cf84',9],['#548558',5]]) {
      g.strokeStyle=color; g.lineWidth=size; g.stroke();
    }
    g.fillStyle='#84b957'; g.fill();
    g.save(); g.clip();
    for (let i=0;i<1350;i++) {
      const x=rand(w),y=rand(h);
      box(x,y,rand(7)+2,2,rand(2)?'#92c360':'#76aa50');
    }
    for (let y=2;y<h;y+=5) for(let x=rand(9);x<w;x+=8) {
      const city = !tour || Math.hypot(x-248,y-112)<50;
      if (rand(5)> (city?3:1)) continue;
      const a=x+rand(5);
      if (city || !rand(7)) {
        const height=4+rand(city?11:3);
        box(a,y-height,6,height,'#414262'); box(a,y-height,4,height-1,'#f0ba80');
        box(a-1,y-height,7,2,rand(2)?'#aa4252':'#714265');
        for(let b=4;b<height;b+=3) box(a+1,y-b,2,2,'#5c5573');
      } else {
        box(a+2,y-3,2,4,'#503246'); box(a,y-6,6,5,'#1d5e49');
        box(a+1,y-8,4,5,'#278152'); box(a+1,y-7,2,3,'#59a34e');
      }
    }
    g.restore();
    function trace(route, width, color) {
      g.beginPath();
      for (const line of route) { g.moveTo(...line[0]); for (const p of line) g.lineTo(...p); }
      g.lineWidth=width; g.strokeStyle=color; g.stroke();
    }
    for (const route of lines) { trace(route,3,'#47344b'); trace(route,1.6,'#ffe3aa'); }
    if (tour) {
      // Landmark miniatures sit beside the mountain, stadium and waterfront.
      const stamp = (x,y,rows) => rows.forEach((row,j) => [...row].forEach((key,i) => {
        const color = {w:'#fff6cc',d:'#27234a',s:'#9486a8',g:'#23654e',m:'#55a04d',r:'#fc6948'}[key];
        if (color) box(x+i,y+j,1,1,color);
      }));
      stamp(210,79,[
        '      dwd','      dwd','    ddwwwdd','      dwd','      dwd',
        '     ggggg','    gmmmggg','   gmmmmgggg','  gmmmmgggggg',' gmmmmgggggggg'
      ]);
      stamp(301,72,[
        '          ww','         wws','        wws','       wws','      wwws',
        '     wwws','    wwws','   wwwss','  wwwss',' wwwss',
        ' wwws  wwwwwww',' www wwwsssswww',' ww wwwddddddwww','  wwwwsssssswwww','   ssssssssssss'
      ]);
      stamp(261,129,[
        '    rwwr','  rw    wr',' w   ww   w',' r w ww w r','w   wwww   w',
        'wwwwwrrwwwww','w   wwww   w',' r w ww w r',' w  w  w  w','  rw    wr',
        '   wrwwrw','  ww    ww',' www    www'
      ]);
    }
    const base = g.getImageData(0,0,w,h);
    canvas.onclick = e => {
      const rect=canvas.getBoundingClientRect();
      const x=(e.clientX-rect.left)*w/rect.width,y=(e.clientY-rect.top)*h/rect.height;
      let best=12, match;
      lines.forEach((route,i) => route.forEach(line => {
        for (const [a,b] of line) {
          const d=Math.hypot(x-a,y-b);
          if (d<best) { best=d; match=i; }
        }
      }));
      if (match == null) return;
      const dist = ([[a,b]]) => Math.hypot(x-a,y-b);
      const nearest = lines[0].reduce((j,line,i) => dist(line)<dist(lines[0][j]) ? i : j,0);
      choose(courses[match], tour && match===0 ? nearest : undefined);
    };
    return (course,side,area) => {
      g.putImageData(base,0,0);
      const path=lines[courses.indexOf(course)];
      trace(path,5,'#55223f'); trace(path,3,'#ff6348'); trace(path,1,'#ffed82');
      const node = tour && course.loop ? area.a : side==='right'?course.start:course.end;
      const [x,y]=xy(RQ.mapData.roads.nodes[node]);
      if (y<16) {
        box(x-1,y,3,16,'#211831'); box(x,y,1,15,'#fff6c5');
        box(x+1,y+7,12,9,'#211831'); box(x+1,y+8,11,7,'#ffcb48');
      } else {
      box(x-1,y-15,3,16,'#211831'); box(x,y-14,1,14,'#fff6c5');
      box(x+1,y-15,12,9,'#211831'); box(x+1,y-14,11,7,'#ffcb48');
      }
      box(x-2,y-2,5,5,'#251d43'); box(x-1,y-1,3,3,'#fffbd5');
    };
  }
})(window.RQ);
