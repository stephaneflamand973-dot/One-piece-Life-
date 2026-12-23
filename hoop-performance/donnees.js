// Programme de départ, repris de l'application d'origine (captures de décembre 2026).
// unite : "reps" ou "s" (secondes) · charge null = poids du corps / à définir
// pas : plus petite augmentation de charge possible · jambes : allégé avant un match · barre : calcul des disques
(() => {
  const exo = (id, nom, series, cible, unite, cote, charge, repos, conseil, options = {}) =>
    ({ id, nom, series, cible, unite, cote, charge, repos, conseil, pas: 2.5, jambes: false, barre: false, ...options });

  globalThis.HoopDonnees = {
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
      reglages: { auto: true, son: true, ecran: true, objectif: 2 },
      reprise: { seances: 9, series: 162 }, // totaux de l'ancienne application
      active: null,
      supprimees: {},
      seances: [],
    }),
  };
})();
