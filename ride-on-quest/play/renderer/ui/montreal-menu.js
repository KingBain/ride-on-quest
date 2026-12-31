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

  RQ.riderPortrait = id => {
    const index = Object.keys(RQ.cyclists.names).indexOf(id);
    if (index < 0) return null;
    const portrait = element('span', 'mt-art sprite-' + index);
    portrait.setAttribute('role', 'img');
    portrait.setAttribute('aria-label', RQ.cyclists.names[id]);
    return portrait;
  };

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

  RQ.montrealMenu = function ({host, settings, save, start, back, minutes, page, badges, race, trial, history}) {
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
    const sync = RQ.fitnessSyncer;
    function syncSettings() {
      stage('mt-sync');
      const current = sync.status();
      const panel = element('div', 'mt-actions sync-panel');
      panel.append(element('strong', '', 'FitnessSyncer'));
      const note = element('div');
      note.setAttribute('role', 'status');
      if (current) {
        note.textContent = current.remember
          ? (fr ? 'Connexion mémorisée sur cet appareil.' : 'Remembered on this device.')
          : (fr ? 'Connexion pour cet onglet.' : 'Connected for this tab.');
        panel.append(button(fr ? 'Déconnecter' : 'Disconnect', async () => {
          try { await sync.disconnect(); title(); }
          catch {
            note.textContent = fr ? 'Connexion supprimée ici. Vérifiez les autorisations dans FitnessSyncer.'
              : 'Removed locally. Check permissions in FitnessSyncer.';
          }
        }));
      } else {
        const remember = element('input');
        remember.type = 'checkbox';
        const label = element('label');
        label.append(remember, fr ? ' Mémoriser sur cet appareil personnel' : ' Remember on this personal device');
        const login = button(fr ? 'Connecter et synchroniser' : 'Connect and sync', async () => {
          login.disabled = true;
          try {
            const url = await sync.connect(remember.checked);
            if (!url) return;
            const link = element('a', '', fr ? '1. Autoriser dans FitnessSyncer ↗' : '1. Authorize in FitnessSyncer ↗');
            link.href = url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            const instructions = element('label', '', fr
              ? '2. Copiez l’adresse complète de personal.fitnesssyncer.com après autorisation. Revenez ici et collez-la ci-dessous. Gardez cette adresse privée.'
              : '2. After approval, copy the full personal.fitnesssyncer.com address. Return here and paste it below. Keep this address private.');
            const field = element('input', 'sync-return');
            field.type = 'password';
            field.autocomplete = 'off';
            field.placeholder = 'https://personal.fitnesssyncer.com/?…';
            instructions.append(field);
            const finish = button(fr ? '3. Terminer la connexion' : '3. Finish connecting', async () => {
              const value = field.value.trim();
              field.value = '';
              finish.disabled = true;
              try { await sync.finishPersonal(value); title(); }
              catch {
                note.textContent = fr ? 'Connexion impossible. Recommencez depuis l’accueil.'
                  : 'Connection failed. Start again from the title screen.';
              }
            }, 'gold');
            label.remove();
            login.replaceWith(link, instructions, finish);
          }
          catch {
            login.disabled = false;
            note.textContent = fr ? 'Connexion impossible. Vérifiez le stockage du navigateur.'
              : 'Could not connect. Check browser storage.';
          }
        }, 'gold');
        if (sync.finishPersonal) panel.append(element('div', '', fr
          ? 'Essai personnel réservé au propriétaire du compte FitnessSyncer. Autorisation dans un autre onglet.'
          : 'Personal test for the FitnessSyncer application owner only. Authorization opens in another tab.'));
        panel.append(label, login);
      }
      panel.append(element('div', '', fr
        ? 'Une fois connecté, chaque nouvelle sortie avec un FIT est envoyée automatiquement à FitnessSyncer (parcours, puissance et fréquence cardiaque si disponible). Configurez Strava dans FitnessSyncer.'
        : 'While connected, new rides with a FIT file automatically go to FitnessSyncer, including route, power and any heart rate data. Set up Strava separately in FitnessSyncer.'),
        note, button(fr ? '‹ Accueil' : '‹ Title', title));
      menu.append(panel);
    }
    function title() {
      stage('mt-title');
      const logo = element('h1', 'mt-logo', 'VÉLO ');
      logo.append(element('span', '', '514'));
      const actions = element('div', 'mt-actions');
      actions.append(button(fr ? `▶  Île de Montréal · ${courses.length} parcours` : `▶  Island network · ${courses.length} routes`, () => riders(), 'gold'),
        button(RQ.i18n.t('hunt.book'), badges, 'mt-book'));
      if (race) actions.append(button(RQ.i18n.t('sel.race') + ' · Canal de Lachine', race, 'mt-race'));
      if (trial) actions.append(button(RQ.i18n.t('sel.trial'), () => riders(true), 'mt-trial'));
      if (sync) {
        actions.append(button(sync.status() ? (fr ? 'FitnessSyncer · connecté' : 'FitnessSyncer · connected')
          : (fr ? 'Connecter FitnessSyncer' : 'Connect FitnessSyncer'), syncSettings));
        if (location.hash === '#fitnesssyncer-error') {
          window.history.replaceState(null, '', location.pathname + location.search);
          actions.append(element('div', 'sync-panel', fr ? 'Connexion annulée ou impossible. Vous pouvez rouler.'
            : 'Connection cancelled or failed. You can still ride.'));
        }
      }
      menu.append(logo, element('div', 'mt-city', 'MONTRÉAL'), actions);
    }

    function riders(test = false) {
      stage('mt-riders');
      const grid = element('div', 'mt-grid');
      Object.entries(RQ.cyclists.names).forEach(([id, name], i) => {
        const card = button('', () => {
          RQ.cyclists.select(settings, id);
          save();
          if (test) trial(); else routes();
        }, 'mt-card');
        const art = element('span', 'mt-art sprite-' + i);
        card.setAttribute('aria-label', name);
        card.append(art, element('span', '', name));
        if (id === settings.cyclist) card.classList.add('chosen');
        grid.append(card);
      });
      const nav = element('div', 'mt-nav');
      nav.append(button(fr ? '‹ Accueil' : '‹ Title', title));
      if (test) {
        menu.append(element('strong', '', RQ.i18n.t('trial.preview')));
        if (history.length) menu.append(element('small', '', history.slice(0, 3).map(h => h.date + ' · ' + h.ftp + ' W').join('  /  ')));
      }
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
      const atlas = drawAtlas(map, net, courses, tour, choose, settings.cyclist);
      for (const c of courses) list.append(button(c.name, () => choose(c)));
      for (const id of ['right', 'left']) {
        directions.append(button('', () => { side = id; refresh(); }, 'side-btn ' + id[0]));
      }
      function refresh() {
        const c = selected;
        settings.courseId = c.id;
        settings.courseSide = side;
        if (tour) settings.tourStart = coast[area].id;
        save();
        [...list.children].forEach((b,i) => b.setAttribute('aria-pressed', courses[i] === c));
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
    const oldPort = tour && incoming.get('course') === 'old-port';
    const target = courses.find(c => c.id === (oldPort ? 'tour' : incoming.get('course')));
    if (oldPort) settings.tourStart = 0;
    if (page === 'routes') routes();
    else if (target) {
      history.replaceState(history.state, '', location.pathname + location.search);
      const rider = incoming.get('rider');
      if (rider) RQ.cyclists.select(settings, rider);
      settings.courseId = target.id;
      routes();
    }
    else if (location.hash === '#riders') {
      history.replaceState(history.state, '', location.pathname + location.search);
      riders();
    } else title();
  };

  // Rotate the game grid into the long, west-to-east axis of the island.
  function drawAtlas(canvas, net, courses, tour, choose, cyclist) {
    const w = canvas.width = 400, h = canvas.height = 180;
    const g = canvas.getContext('2d', {willReadFrequently:true});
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
    // Fixed 400 × 180 atlas coordinates. Leave gaps between neighbourhoods.
    const tree = (x,y) => {
      box(x+2,y-2,2,3,'#503246');
      box(x,y-6,6,5,'#1d5e49');
      box(x+1,y-8,4,5,rand(2)?'#278152':'#439647');
      box(x+1,y-6,2,2,'#82bf54');
    };
    const ink='#393657', cream='#ffe4aa';
    function house(x,y,wall,roof) {
      box(x,y-5,7,6,ink);
      box(x,y-4,6,4,wall);
      box(x-1,y-6,8,2,roof);
      box(x+1,y-3,1,1,cream);
      box(x+4,y-3,1,3,ink);
    }
    for (let y=9;y<h;y+=11) for (let x=rand(12);x<w;x+=13) {
      const a=x+rand(5), b=y+rand(4);
      if (tour && Math.hypot((a-216)/1.35,b-88)<16) tree(a,b);
      else if (!tour || (a>222 && a<290 && b>68 && b<126)) {
        if (!rand(4)) house(a,b,'#cdb48c','#625074');
      } else if (!rand(3)) {
        house(a,b,rand(2)?'#dfa16e':'#e3cf99',rand(2)?'#ad4748':'#526589');
      } else if (rand(3)) tree(a,b);
    }
    if (tour) {
      // Downtown skyline and stepped spire.
      for (const [x,y,height,glass] of [[211,117,12,'#829ab2'],[219,115,20,'#4784a4'],
          [227,119,15,'#ad8493'],[235,112,11,'#6996aa']]) {
        box(x,y-height,7,height,ink);
        box(x,y-height,5,height-1,glass);
        box(x+1,y-height-2,3,2,ink);
        for (let j=3;j<height;j+=4) box(x+1,y-j,3,1,cream);
      }
      // Plateau row houses and Old Montréal limestone, with twin bell towers.
      ['#ce6653','#409899','#e8ac54','#ac627a'].forEach((wall,i)=>
        house(252+i*8,83-(i%2)*2,wall,ink));
      for (const x of [235,243,261]) house(x,123,'#cbbda8','#67526a');
      for (const x of [251,257]) {
        box(x,109,4,11,ink);
        box(x,109,3,10,'#eee0bd');
        box(x+1,106,1,3,ink);
        box(x+1,111,1,3,ink);
      }
      box(255,113,2,7,ink);
      // East End warehouses with loading bays and striped stacks.
      for (const [x,y] of [[295,63],[315,58],[333,46]]) {
        box(x+8,y-14,3,9,'#ac4747');
        box(x+8,y-12,3,2,cream);
        box(x,y-6,13,7,ink);
        box(x,y-5,12,5,'#ac7964');
        for (const dx of [1,5,9]) box(x+dx,y-3,2,3,ink);
      }
    }
    g.restore();
    if (tour) {
      // Piers extend past the shoreline clip at Pointe-Claire and Vieux-Port.
      for (const [x,y] of [[88,83],[256,128]]) {
        box(x,y,3,10,'#905632');
        box(x,y+8,11,2,'#d59552');
        box(x+6,y+3,1,5,ink);
        box(x+7,y+5,3,2,cream);
      }
      for (const [x,y] of [[74,91],[271,131],[303,108]]) {
        box(x,y,15,2,ink);
        box(x+2,y+2,11,1,'#d35b46');
        box(x+3,y-3,5,3,cream);
        box(x+4,y-5,2,2,'#d35b46');
        box(x+9,y-2,4,2,'#e29c42');
      }
    }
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
      stamp(284,94,[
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
    const rider = Object.keys(RQ.cyclists.names).indexOf(cyclist);
    const sheet = new Image();
    let redraw;
    sheet.onload = () => redraw?.();
    if (rider >= 0) sheet.src = 'riders.png';

    function flag(x, y, finish, left) {
      const top = y < 18 ? y + 6 : y - 16;
      const fx = left ? x - 13 : x + 1;
      box(x-1, Math.min(y,top), 3, 17, '#211831');
      box(x, Math.min(y,top)+1, 1, 15, '#fff6c5');
      box(fx-1,top,14,11,'#211831');
      box(fx,top+1,12,9,finish ? '#ffcf4a' : '#119451');
      if (finish) {
        for (let j=0;j<3;j++) for (let i=j%2;i<4;i+=2)
          box(fx+i*3,top+1+j*3,3,3,'#211831');
      } else {
        for (let i=0;i<4;i++) box(fx+4+i,top+2+i,1,7-i*2,'#fff');
      }
      box(x-2,y-2,5,5,'#211831'); box(x-1,y-1,3,3,'#fff');
    }

    function paint(course,side,area) {
      redraw = () => paint(course,side,area);
      g.putImageData(base,0,0);
      const path=lines[courses.indexOf(course)];
      trace(path,5,'#55223f'); trace(path,3,'#ff6348'); trace(path,1,'#ffed82');
      const node = tour && course.loop ? area.a : side==='right'?course.start:course.end;
      const [x,y]=xy(RQ.mapData.roads.nodes[node]);
      const reverse = side === 'left';
      const labels = course.loop ? [tour ? area.name : course.name] : [course.labels[0],course.labels.at(-1)];
      if (reverse) labels.reverse();
      canvas.setAttribute('aria-label', course.name + ' · ' + labels.join(' → '));
      const end = course.loop ? [x,y] : xy(RQ.mapData.roads.nodes[reverse ? course.start : course.end]);
      // Start the loop at the chosen district before measuring along the road.
      const first = course.loop && tour ? roads[courses.indexOf(course)].indexOf(area) : 0;
      const points = path.slice(first).concat(path.slice(0,first)).flat();
      if (reverse) points.reverse();
      const distance = [0];
      for (let i=1;i<points.length;i++) {
        distance.push(distance[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
      }
      const length = distance.at(-1);
      function at(d) {
        const i = distance.findIndex(v => v >= d);
        if (i <= 0) return i === 0 ? points[0] : points.at(-1);
        const t = (d-distance[i-1])/(distance[i]-distance[i-1]);
        return points[i].map((v,k) => points[i-1][k]*(1-t)+v*t);
      }
      const gap = course.loop ? Math.min(16,length/4) : 0;
      const count = Math.max(1,Math.floor((length-2*gap)/16));
      for (let i=0;i<count;i++) {
        const d = gap+(i+.5)*(length-2*gap)/count;
        const p = at(d), before = at(d-2), after = at(d+2);
        const dx=after[0]-before[0], dy=after[1]-before[1];
        g.save();
        g.translate(...p); g.rotate(Math.atan2(dy,dx));
        g.beginPath(); g.moveTo(-3,-3); g.lineTo(2,0); g.lineTo(-3,3);
        g.lineWidth=3; g.strokeStyle='#351632'; g.stroke();
        g.lineWidth=1.5; g.strokeStyle='#fff9b0'; g.stroke();
        g.restore();
      }
      const startPin = course.loop ? at(gap) : [x,y];
      const finishPin = course.loop ? at(length-gap) : end;
      if (rider >= 0 && sheet.naturalWidth) {
        const sw = sheet.naturalWidth / 4;
        const riderX = course.loop ? x : Math.max(10,Math.min(w-10,x+(startPin[0]<at(12)[0] ? 10 : -10)));
        const riderY = y < 20 ? y+20 : y;
        g.imageSmoothingEnabled = false;
        g.save(); g.fillStyle="#251d43"; g.beginPath(); g.arc(riderX,riderY-11,8,0,Math.PI*2); g.fill(); g.restore();
        g.drawImage(sheet,rider*sw,0,sw,sheet.naturalHeight,
          Math.round(riderX)-10,Math.round(riderY)-20,20,17);
      }
      // Face the banners away from the rider, keeping the poles on the road.
      const left = (pin,other) => pin[0]>w-16 || (pin[0]>=16 && pin[0]<other[0]);
      flag(...finishPin,true,left(finishPin,startPin));
      flag(...startPin,false,left(startPin,course.loop ? finishPin : at(12)));
    }
    return paint;
  }
})(window.RQ);
