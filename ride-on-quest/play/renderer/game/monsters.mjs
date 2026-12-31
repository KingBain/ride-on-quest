// Stable atlas order. IDs are also used in ride checkpoints and badge saves.
const rows = [
  ['Cône de zone','Cone Ranger'], ['Nid-de-poule géant','Pothole of Doom','stone'],
  ['Barrière à bras','Barricade Bruiser'], ['Marteau-piqueur matinal','6 AM Jackhammer','stone'],
  ['Borne en furie','Hydrant Hulk'], ['Bétonzilla','Cemental','stone'],
  ['Poutinator','Gravy Menace','stone'], ['Bagel de minuit','Midnight Bagel'],
  ['Smoked Meat massif','Deli Stack'], ['Mage du sirop','Maple Mage','hex'],
  ['Café sans fond','Bottomless Brew','ash'], ['Yéti deux boules','Double Scoop Yeti'],
  ['Raton filou','Bin Bandit'], ['Bernache de combat','Honk Commander'],
  ['Roi des pigeons','King Crumb','stone'], ['Écureuil poids plume','Nutcracker'],
  ['Mouffette punk','Punk Skunk','ash'], ['Castor en grève','Dam Foreman'],
  ['Métro mille-pattes','Metro-pede'], ['Vélo vampire','Bitecycle'],
  ['Parcomètre affamé','Meter Eater','hex'], ['Trottinette éclair','Scoot Surge','hex'],
  ['Taxi pinceur','Crab Cab'], ['Arrêt total','Sir Stops-a-Lot'],
  ['Goéland des Caraïbes','Captain Frybeak'], ['Ancre spectrale','Anchor Geist','ash'],
  ['Requin hors-bord','Speedboat Shark'], ['Glu du canal','Canal Sludge','hex'],
  ['Homard étoilé','Chef Claws'], ['Canard amiral','Admiral Squeak'],
  ['Charrue cornue','Plow Bull'], ['Boule de neige rebelle','Snowball Riot','stone'],
  ['Gardien de ruelle','Alley Goalie','stone'], ['Tuque en cavale','Runaway Toque'],
  ['Sel de voirie','Road Salt Rascal','ash'], ['Verglaçon','Black Ice Drake','hex']
];

export function monsters(fr) {
  return rows.map(([local, english, shot], i) => ({
    id: 'mtl-' + (i + 1), n: fr ? local : english, shot,
    family: Math.floor(i / 6), kind: ['mob','mob','mob','mob','elite','boss'][i % 6],
    sprite: '../assets/enemy/mtl/' + (i + 1) + '.webp'
  }));
}

export function encounterFor(foe, fr) {
  const jokes = fr ? [
    'Les travaux devaient finir en 2012.', 'Quelqu’un a sauté le déjeuner.',
    'On lui a dit de ne pas nourrir les cyclistes.', 'Même la piste cyclable est bloquée!',
    'Les pirates du fleuve réclament tes frites.', 'Il paraît que le printemps est annulé.'
  ] : [
    'Construction was supposed to end in 2012.', 'Somebody skipped breakfast.',
    'We told them not to feed the cyclists.', 'Even the bike lane is gridlocked!',
    'The river pirates demand your fries.', 'Spring has been cancelled, apparently.'
  ];
  return {
    id: foe.id, foe: foe.id, kind: foe.kind, warm: 60, recovery: 60,
    intro: { name: fr ? 'Messager' : 'Bike courier', lines: [
      ['npc', foe.n + (fr ? ' ! ' : '! ') + jokes[foe.family]],
      ['hero', fr ? 'Je vais garder la cadence!' : 'I’ll hold the target cadence!']
    ] },
    win: fr ? foe.n + ' capitule! La voie est libre.' : foe.n + ' yields! The path is clear.',
    miss: fr ? foe.n + ' prend la fuite. À la prochaine!' : foe.n + ' escaped. Next time!'
  };
}

export function pick(roster, won, road, rng = Math.random) {
  const unbeaten = roster.filter(m => !won.includes(m.id));
  const pool = unbeaten.length ? unbeaten : roster;
  // Favour local characters without making a particular route or season mandatory.
  const local = /mountain|woodland|park/.test(road?.kind) ? 2 :
    !road?.kind || /canal|port/.test(road.kind) ? 4 : 3;
  const nearby = pool.filter(m => m.family === local);
  const choices = nearby.length && rng() < .45 ? nearby : pool;
  return choices[Math.floor(rng() * choices.length)];
}

export function installHunts(data, fr) {
  const roster = monsters(fr);
  for (const enemy of roster) data.ENEMIES[enemy.id] = enemy;
  return { roster, hunt: (won, road) => encounterFor(pick(roster, won, road), fr) };
}
