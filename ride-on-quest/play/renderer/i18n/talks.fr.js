(function (root) {
  const FR = {
    "guide": {
      "lines": [
        "Ah, un voyageur! Bienvenue sur notre île.",
        "Voici l’île de Feu. Le roi ogre et ses sujets occupent le château qu’il a bâti près du cratère.",
        "Tes jambes sont tes armes. Suis la cadence demandée pour porter tes coups.",
        "Au-delà de 90 % au tambour, tu déclenches ta technique. Même après un faux départ, garde le rythme pour te reprendre.",
        "Compris. Je me mets en route.",
        "Prends ce talisman du village. Son pouvoir ne dure que jusqu’au prochain combat."
      ],
      "text": "Prochain combat : tolérance de cadence accrue"
    },
    "camp": {
      "lines": [
        "Au bord du chemin, les cendres d’un feu marquent un ancien camp.",
        "Je vais reposer mes jambes un instant.",
        "Vous buvez un peu d’eau et mâchez de la viande séchée avant de repartir."
      ],
      "text": "Vous vous sentez plus léger. Prochain combat : tolérance de cadence accrue"
    },
    "gate": {
      "lines": [
        "Au-delà se dresse le château du roi ogre. Trois fois, ma compagnie a dû battre en retraite ici.",
        "Le roi ogre gagne en force à mesure que le combat s’éternise. Fais vite.",
        "Compris. Je vais tout donner.",
        "Prends cet élixir des chevaliers. Que la chance guide tes coups!"
      ],
      "text": "Prochain combat : tolérance de cadence accrue"
    },
    "finale": {
      "lines": [
        "Grâce à toi, le roi ogre a reculé. Toute l’île respire mieux.",
        "Rentrons doucement. Laisse tes jambes tourner sans effort.",
        "Ton entraîneur t’attend avec le bilan de ton entraînement.",
        "Merci. Encore quelques coups de pédale et j’irai faire mon rapport."
      ]
    },
    "homeward": {
      "lines": [
        "Assez pour aujourd’hui. Bravo!",
        "Tu es à mi-chemin du château du roi ogre. Poursuis ta route au prochain voyage.",
        "Merci. Je rentrerai tranquillement."
      ]
    },
    "alchemist": {
      "lines": [
        "Pile à temps! Tu veux essayer ma nouvelle potion?",
        "Quel genre de potion?",
        "Elle donne de l’énergie! Enfin, je crois!",
        "Avant de pouvoir refuser, vous avez déjà une fiole entre les lèvres."
      ],
      "okText": "Ça marche! Prochain combat : tolérance de cadence accrue",
      "ngText": "Quel goût affreux!"
    },
    "fairy": {
      "lines": [
        "Voyageur, tu as le teint pâle.",
        "Bois un peu d’eau de source. Elle soulage les jambes fatiguées.",
        "Quel délice! Et quelle fraîcheur!"
      ],
      "text": "Prochain combat : tolérance de cadence accrue"
    },
    "imp": {
      "lines": [
        "Hé, toi! Cette île appartient au roi ogre!",
        "Je t’attends dans la clairière. Ne te défile pas!",
        "Même si je refuse, tu viendras quand même.",
        "Tu commences à comprendre! J’amène mes amis!"
      ],
      "text": "Prochain combat : gobelin"
    },
    "rogue": {
      "lines": [
        "Le péage… Bah, je suis de bonne humeur aujourd’hui.",
        "Plus loin, ils attendent que tu perdes ton souffle.",
        "Garde une bonne posture pour esquiver leurs coups.",
        "Pourquoi me dire ça?",
        "Ils me doivent bien ça."
      ],
      "text": "Prochain combat : tolérance de cadence accrue"
    },
    "bard": {
      "lines": [
        "Quel rythme dans ton pédalage!",
        "Une chanson avec moi? Suis le rythme, ça va de plus en plus vite!",
        "De plus en plus vite? Je vais essayer."
      ],
      "mission": "Pédaler en musique",
      "okText": "Quel rythme! Prochain combat : tolérance de cadence accrue",
      "ngText": "Tu as perdu le rythme…"
    },
    "seer": {
      "lines": [
        "Attends. Une bonne carte apparaît sur ton chemin.",
        "Tes jambes tourneront bien au prochain combat.",
        "Vraiment?",
        "C’est une prédiction. Libre à toi d’y croire."
      ],
      "text": "Prochain combat : tolérance de cadence accrue"
    },
    "astro": {
      "lines": [
        "Même en plein jour, les étoiles sont là. Tu ne les vois pas, c’est tout.",
        "Ton étoile semble te porter un peu de chance aujourd’hui.",
        "Seulement un peu?",
        "Oui, mais ce peu peut décider du combat."
      ],
      "okText": "Prochain combat : tolérance de cadence accrue",
      "ngText": "Rien ne se passe. Un caprice des étoiles…"
    },
    "smith": {
      "lines": [
        "Un voyageur sur cette île? Voilà qui est rare. Montre-moi ton arme.",
        "Elle est toute ébréchée. Attends ici.",
        "Clang! Clang! Le forgeron répare votre arme en un clin d’œil.",
        "Voilà qui est mieux."
      ],
      "text": "Tolérance de cadence accrue de 1 tr/min jusqu’à la fin du voyage"
    },
    "merchant": {
      "lines": [
        "Hé, voyageur! Ma charrette est coincée dans la côte.",
        "Peux-tu pousser derrière? Plus on monte, plus elle est lourde. Pousse de plus en plus fort.",
        "Compte sur moi."
      ],
      "mission": "Pousser la charrette",
      "okText": "Tu me sauves! Cette pierre à aiguiser augmente la tolérance de cadence de 1 tr/min jusqu’à la fin du voyage.",
      "ngText": "La charrette redescend la côte…"
    },
    "fisher": {
      "lines": [
        "Tu reviens de la plage? Aide-moi à remonter ce filet.",
        "Plus il y a de poissons, plus le filet est lourd. Tire toujours au même rythme.",
        "Compris."
      ],
      "mission": "Remonter le filet",
      "okText": "Quelle prise! Prochain combat : tolérance de cadence accrue",
      "ngText": "Les poissons se sont échappés…"
    },
    "child": {
      "lines": [
        "Salut! Tu voyages? On fait la course?",
        "Jusqu’à cet arbre! À vos marques, prêts, partez!"
      ],
      "mission": "Course à pied",
      "okText": "Quelle vitesse! Prochain combat : tolérance de cadence accrue",
      "ngText": "Vous avez perdu. L’enfant rayonne."
    },
    "cat": {
      "lines": [
        "Miaou.",
        "Il me suit…",
        "Mrrraou.",
        "Le chat se frotte contre vos jambes."
      ],
      "okText": "Vous voilà apaisé. Prochain combat : tolérance de cadence accrue",
      "ngText": "Vous voilà couvert de poils."
    },
    "hunter": {
      "lines": [
        "C’est donc toi qui te rends au château du roi ogre.",
        "Mes flèches te perceront avant ton arrivée. Je t’attends sur le sentier de la falaise.",
        "Au moins, tu m’affrontes de face."
      ],
      "text": "Prochain combat : chasseur ogre"
    }
  };
  function apply(T) {
    for (const [id, e] of Object.entries(FR)) {
      const x = T[id]; if (!x) continue;
      if (e.lines && e.lines.length === x.lines.length) x.lines = x.lines.map(([who], i) => [who, e.lines[i]]);
      const fx = x.effect; if (!fx) continue;
      if (e.text && fx.text != null) fx.text = e.text;
      const tgt = fx.mission || fx;
      if (e.okText && tgt.okText != null) tgt.okText = e.okText;
      if (e.ngText && tgt.ngText != null) tgt.ngText = e.ngText;
      if (e.mission && fx.mission) fx.mission.n = e.mission;
    }
    return T;
  }

  const api = { FR, apply };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else if (root.RQ && root.RQ.i18n && root.RQ.i18n.lang === 'fr' && root.RQ.talks) apply(root.RQ.talks.TALKS);
})(typeof window !== 'undefined' ? window : globalThis);
