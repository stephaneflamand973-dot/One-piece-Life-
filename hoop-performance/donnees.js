// Programme de départ, repris de l'application d'origine (captures de décembre 2026).
// unite : "reps" ou "s" (secondes) · charge null = poids du corps / à définir
// pas : plus petite augmentation de charge possible · jambes : allégé avant un match · barre : calcul des disques
(() => {
  const exo = (id, nom, series, cible, unite, cote, charge, repos, conseil, options = {}) =>
    ({ id, nom, series, cible, unite, cote, charge, repos, conseil, pas: 2.5, jambes: false, barre: false, ...options });

  // Exercices proposés pour remplacer une machine prise ou compléter une séance. Même groupe = remplaçants possibles.
  const lib = (groupe, nom, series, cible, unite, cote, repos, conseil, options = {}) =>
    ({ groupe, nom, series, cible, unite, cote, charge: null, repos, conseil, pas: 2.5, jambes: false, barre: false, ...options });
  const J = { jambes: true };
  const bibliotheque = [
    lib("Explosivité", "Sauts sur caisse", 3, 3, "reps", "", 90, "Saut maximal, redescends en marchant.", J),
    lib("Explosivité", "Kettlebell swing", 3, 10, "reps", "", 90, "Poussée des hanches, bras relâchés.", { jambes: true, pas: 4 }),
    lib("Explosivité", "Lancer de med ball vers le haut", 3, 5, "reps", "", 90, "Extension complète, réception à distance.", { pas: 1 }),
    lib("Cuisses", "Hack squat", 3, 8, "reps", "", 120, "Dos plaqué, amplitude contrôlée.", { jambes: true, pas: 5 }),
    lib("Cuisses", "Goblet squat", 3, 10, "reps", "", 90, "Charge contre la poitrine, buste droit.", { jambes: true, pas: 2 }),
    lib("Cuisses", "Squat bulgare", 3, 8, "reps", "jambe", 90, "Pied arrière surélevé, genou stable.", { jambes: true, pas: 1 }),
    lib("Cuisses", "Montées sur banc", 3, 8, "reps", "jambe", 90, "Pousse avec la jambe du haut.", { jambes: true, pas: 1 }),
    lib("Arrière des cuisses", "Nordic hamstring", 3, 5, "reps", "", 120, "Descente la plus lente possible, mains prêtes devant.", J),
    lib("Arrière des cuisses", "Hip thrust", 3, 8, "reps", "", 120, "Fessiers serrés en haut, menton rentré.", { jambes: true, pas: 5 }),
    lib("Arrière des cuisses", "Pont fessier une jambe", 3, 10, "reps", "jambe", 60, "Bassin horizontal.", J),
    lib("Adducteurs", "Adducteurs à la machine", 2, 12, "reps", "", 60, "Fermeture contrôlée, retour lent."),
    lib("Adducteurs", "Pression de ballon entre les genoux", 3, 20, "s", "", 45, "Presse sans bloquer la respiration."),
    lib("Mollets et chevilles", "Équilibre sur une jambe", 2, 30, "s", "jambe", 30, "Genou souple. Trop facile : yeux fermés ou passes de ballon."),
    lib("Mollets et chevilles", "Mollets à la presse", 3, 12, "reps", "", 60, "Amplitude complète, genoux déverrouillés.", { jambes: true, pas: 5 }),
    lib("Mollets et chevilles", "Relevés de pointe de pied", 2, 15, "reps", "", 45, "Dos au mur, talons au sol."),
    lib("Pectoraux", "Développé haltères", 3, 8, "reps", "", 120, "Charge par main, omoplates serrées.", { pas: 1 }),
    lib("Pectoraux", "Pompes", 3, 12, "reps", "", 90, "Corps gainé, poitrine près du sol."),
    lib("Pectoraux", "Presse pectorale", 3, 10, "reps", "", 90, "Épaules basses, retour contrôlé."),
    lib("Dos", "Rowing haltère", 3, 10, "reps", "côté", 75, "Coude vers la hanche, dos plat.", { pas: 1 }),
    lib("Dos", "Tirage vertical", 3, 10, "reps", "", 90, "Barre vers le haut de la poitrine."),
    lib("Dos", "Tractions", 3, 6, "reps", "", 120, "Départ bras tendus, sans élan."),
    lib("Épaules", "Oiseau haltères", 2, 15, "reps", "", 45, "Charge légère, omoplates vers l'arrière.", { pas: 1 }),
    lib("Épaules", "Rotation externe élastique", 2, 15, "reps", "côté", 45, "Coude contre le corps."),
    lib("Tronc", "Gainage latéral", 2, 30, "s", "côté", 30, "Bassin haut, corps aligné."),
    lib("Tronc", "Bird dog", 2, 8, "reps", "côté", 30, "Bras et jambe opposés, dos immobile."),
    lib("Tronc", "Marche du fermier", 3, 30, "s", "", 60, "Charge par main, buste grand.", { pas: 2 }),
  ];
  // Groupe des exercices du programme de départ (les états déjà enregistrés n'ont pas ce champ).
  const groupes = { "a-sauts": "Explosivité", "a-squat": "Cuisses", "a-presse": "Cuisses", "a-legcurl": "Arrière des cuisses", "a-mollets": "Mollets et chevilles", "a-gainage": "Tronc", "a-deadbug": "Tronc",
    "b-medball": "Explosivité", "b-couche": "Pectoraux", "b-rowing": "Dos", "b-rdl": "Arrière des cuisses", "b-fentes": "Cuisses", "b-copenhagen": "Adducteurs", "b-mollets": "Mollets et chevilles", "b-facepull": "Épaules", "b-pallof": "Tronc" };

  globalThis.HoopDonnees = {
    bibliotheque, groupes,
    mesures: { detente: { nom: "Détente verticale", unite: "cm", max: 150, aide: "Main tendue au mur, puis saut : note l'écart. Garde le meilleur de 3 essais." }, poids: { nom: "Poids du corps", unite: "kg", max: 250, aide: "Toujours au même moment, le matin de préférence." } },
    programme: () => ({
      A: {
        nom: "Force & explosivité",
        echauffement: [
          "5 min de vélo ou marche rapide à intensité légère",
          "Mobilité chevilles et hanches : 1 min par zone",
          "Squats au poids du corps : 2 × 8",
          "Sauts progressifs : 2 × 3 avec réception contrôlée",
        ],
        exos: [
          exo("a-sauts", "Sauts verticaux", 3, 3, "reps", "", null, 90, "Saut explosif, réception souple.", { jambes: true }),
          exo("a-squat", "Squat libre", 3, 5, "reps", "", 70, 180, "Tronc gainé, descente contrôlée, 2–3 répétitions en réserve.", { jambes: true, barre: true }),
          exo("a-presse", "Presse à cuisses", 2, 8, "reps", "", 160, 120, "Amplitude contrôlée, bassin stable.", { jambes: true, pas: 5 }),
          exo("a-legcurl", "Leg curl", 3, 10, "reps", "", 45, 75, "Retour lent et sans élan.", { jambes: true }),
          exo("a-mollets", "Mollets debout", 3, 12, "reps", "", null, 60, "Amplitude complète, pause en haut.", { jambes: true }),
          exo("a-gainage", "Gainage face", 3, 40, "s", "", null, 30, "Respiration continue, bassin stable."),
          exo("a-deadbug", "Dead bug", 2, 8, "reps", "côté", null, 30, "Bas du dos stable au sol."),
        ],
        retour: [
          "Quadriceps : 2 × 30 s par jambe",
          "Fléchisseurs de hanche : 2 × 30 s par côté",
          "Mollets : 2 × 30 s par jambe",
          "Respiration lente : 2 min",
        ],
      },
      B: {
        nom: "Full body & prévention",
        echauffement: [
          "5 min de rameur ou vélo léger",
          "Rotations thoraciques : 8 par côté",
          "Élastique : tirages et rotations externes 2 × 10",
          "2 séries progressives du développé couché",
        ],
        exos: [
          exo("b-medball", "Lancer rotatif med ball", 3, 4, "reps", "côté", 3, 90, "Rotation des hanches et pivot naturel du pied.", { pas: 1 }),
          exo("b-couche", "Développé couché", 3, 6, "reps", "", 65, 150, "Omoplates stables, mouvement contrôlé.", { barre: true }),
          exo("b-rowing", "Rowing poulie", 3, 10, "reps", "", 50, 90, "Tirer avec les coudes, dos stable."),
          exo("b-rdl", "Soulevé de terre roumain", 3, 8, "reps", "", 35, 120, "Charnière de hanches, dos neutre.", { jambes: true }),
          exo("b-fentes", "Fentes arrière", 2, 8, "reps", "jambe", 8, 90, "Charge par main, contrôle du genou.", { jambes: true, pas: 1 }),
          exo("b-copenhagen", "Copenhagen plank", 2, 20, "s", "côté", null, 45, "Version courte, genou sur banc.", { jambes: true }),
          exo("b-mollets", "Mollets assis", 2, 15, "reps", "", null, 60, "Amplitude complète.", { jambes: true }),
          exo("b-facepull", "Face pull", 2, 15, "reps", "", 15, 45, "Tirer vers le visage, épaules basses."),
          exo("b-pallof", "Pallof press", 2, 10, "reps", "côté", null, 45, "Résister à la rotation du tronc."),
        ],
        retour: [
          "Pectoraux : 2 × 30 s par côté",
          "Grand dorsal : 2 × 30 s par côté",
          "Ischio-jambiers : 2 × 30 s par jambe",
          "Respiration lente : 2 min",
        ],
      },
    }),
    etat: () => ({
      version: 1,
      maj: 0,
      programme: globalThis.HoopDonnees.programme(),
      club: { jours: [1, 3, 5], debut: "19:30", fin: "21:30" }, // 0 = dimanche
      matchs: [],
      mesures: [], // { id, type, date, valeur }
      copie: null, // dernière copie de sauvegarde : { date }
      reglages: { auto: true, son: true, ecran: true, objectif: 2 },
      reprise: { seances: 9, series: 162 }, // totaux de l'ancienne application
      active: null,
      supprimees: {},
      seances: [],
    }),
  };
})();
