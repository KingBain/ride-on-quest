(function (root) {
  const FR = {
    "warrior": [
      "{W} W. Roulons ensemble!",
      "Suis-moi, garde le rythme!"
    ],
    "wizard": [
      "{W} W? Faisons route ensemble.",
      "Pile à la bonne allure. Je reste avec toi."
    ],
    "monk": [
      "{W} W, allons-y! À mes côtés!",
      "Respire en rythme. Belles jambes!"
    ],
    "valkyrie": [
      "Dépasse {W} W. Je serai à tes côtés.",
      "Si tu ralentis, je file. Suis-moi."
    ],
    "elf": [
      "…{W} W. Je roule avec toi.",
      "Écoute le vent. Je suivrai ton allure."
    ],
    "priest": [
      "On essaie {W} W? Je suis là.",
      "Pas de hâte. Je reste avec toi."
    ],
    "samurai": [
      "{W} W. En route, ensemble.",
      "Respire régulièrement. Je reste à tes côtés."
    ],
    "mercenary": [
      "{W} W? Je te suis même en montée.",
      "Ne décroche pas, ça réduit ma paie."
    ]
  };
  function apply(L) { for (const [id, a] of Object.entries(FR)) if (L[id]) L[id] = a.slice(); return L; }
  const api = { FR, apply };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else if (root.RQ && root.RQ.i18n && root.RQ.i18n.lang === 'fr' && root.RQ.pacerLines) apply(root.RQ.pacerLines.LINES);
})(typeof window !== 'undefined' ? window : globalThis);
