/**
 * Hand-written puzzles; each row word is split into syllables with hyphens.
 */
export const PUZZLES: Puzzle[] = [
   {
      theme: 'À la ferme',
      rows: [
         { word: 'CO-CHON', clue: 'Il se roule dans la boue' },
         { word: 'POU-LAIL-LER', clue: 'Abri des poules' },
         { word: 'MOIS-SON-NEU-SE', clue: 'Machine qui récolte le blé' },
         { word: 'A-GRI-CUL-TU-RE', clue: 'L’art de cultiver la terre' },
      ],
   },
   {
      theme: 'Au restaurant',
      rows: [
         { word: 'ME-NU', clue: 'La carte du jour' },
         { word: 'CUI-SI-NIER', clue: 'Il prépare les plats' },
         { word: 'A-PÉ-RI-TIF', clue: 'Boisson servie avant le repas' },
         { word: 'DÉ-CA-FÉ-I-NÉ', clue: 'Se dit d’un café sans excitant' },
      ],
   },
   {
      theme: 'Au bord de la mer',
      rows: [
         { word: 'PLA-GE', clue: 'Étendue de sable au bord de l’eau' },
         { word: 'PA-RA-SOL', clue: 'Il protège du soleil' },
         { word: 'CO-QUIL-LA-GE', clue: 'Abri calcaire d’un mollusque' },
         { word: 'O-CÉ-A-NI-QUE', clue: 'Se dit d’un climat doux et humide' },
      ],
   },
   {
      theme: 'En forêt',
      rows: [
         { word: 'SA-PIN', clue: 'L’arbre de Noël' },
         { word: 'É-CU-REUIL', clue: 'Rongeur à la queue touffue' },
         { word: 'CHAN-TE-REL-LE', clue: 'Champignon jaune très prisé' },
         { word: 'SYL-VI-CUL-TU-RE', clue: 'Culture et entretien des forêts' },
      ],
   },
   {
      theme: 'La musique',
      rows: [
         { word: 'PIA-NO', clue: 'Instrument à quatre-vingt-huit touches' },
         { word: 'VI-O-LON', clue: 'Il se joue avec un archet' },
         { word: 'SA-XO-PHO-NE', clue: 'Instrument inventé par Adolphe Sax' },
         { word: 'CON-SER-VA-TOI-RE', clue: 'École où l’on apprend la musique' },
      ],
   },
   {
      theme: 'Le corps humain',
      rows: [
         { word: 'GE-NOU', clue: 'Il plie au milieu de la jambe' },
         { word: 'É-PAU-LE', clue: 'Elle relie le bras au tronc' },
         { word: 'CLA-VI-CU-LE', clue: 'Os qui va de l’épaule au sternum' },
         { word: 'AR-TI-CU-LA-TION', clue: 'Jonction mobile entre deux os' },
      ],
   },
   {
      theme: 'Les transports',
      rows: [
         { word: 'VÉ-LO', clue: 'Deux roues et des pédales' },
         { word: 'VOI-TU-RE', clue: 'Quatre roues et un volant' },
         { word: 'TROT-TI-NET-TE', clue: 'On la pousse du pied' },
         { word: 'HÉ-LI-COP-TÈ-RE', clue: 'Il vole grâce à ses pales' },
      ],
   },
   {
      theme: 'À l’école',
      rows: [
         { word: 'CA-HIER', clue: 'On y écrit ses leçons' },
         { word: 'CAR-TA-BLE', clue: 'Le sac de l’écolier' },
         { word: 'DIC-TION-NAI-RE', clue: 'Livre des mots et de leur sens' },
         { word: 'MA-THÉ-MA-TI-QUES', clue: 'Science des nombres et des figures' },
      ],
   },
   {
      theme: 'Gourmandises',
      rows: [
         { word: 'GÂ-TEAU', clue: 'On y souffle des bougies' },
         { word: 'CHO-CO-LAT', clue: 'Il naît de la fève de cacao' },
         { word: 'MA-DE-LEI-NE', clue: 'Petit gâteau en forme de coquille' },
         { word: 'CA-RA-MÉ-LI-SÉ', clue: 'Nappé de sucre fondu' },
      ],
   },
   {
      theme: 'Les métiers',
      rows: [
         { word: 'MA-ÇON', clue: 'Il monte les murs' },
         { word: 'BOU-LAN-GER', clue: 'Il fait le pain' },
         { word: 'IN-FIR-MIÈ-RE', clue: 'Elle soigne à l’hôpital' },
         { word: 'VÉ-TÉ-RI-NAI-RE', clue: 'Médecin des animaux' },
      ],
   },
   {
      theme: 'Animaux sauvages',
      rows: [
         { word: 'TI-GRE', clue: 'Grand félin rayé' },
         { word: 'GI-RA-FE', clue: 'Le plus grand animal terrestre' },
         { word: 'CRO-CO-DI-LE', clue: 'Reptile aux longues mâchoires' },
         { word: 'HIP-PO-PO-TA-ME', clue: 'Géant des rivières africaines' },
      ],
   },
   {
      theme: 'La météo',
      rows: [
         { word: 'NUA-GE', clue: 'Il flotte dans le ciel' },
         { word: 'TEM-PÊ-TE', clue: 'Vent d’une grande violence' },
         { word: 'CA-NI-CU-LE', clue: 'Période de très forte chaleur' },
         { word: 'TEM-PÉ-RA-TU-RE', clue: 'Le thermomètre la mesure' },
      ],
   },
   {
      theme: 'En ville',
      rows: [
         { word: 'MAI-RIE', clue: 'On s’y marie' },
         { word: 'CI-NÉ-MA', clue: 'On y regarde des films' },
         { word: 'CA-THÉ-DRA-LE', clue: 'Grande église d’un évêque' },
         { word: 'BI-BLI-O-THÈ-QUE', clue: 'On y emprunte des livres' },
      ],
   },
   {
      theme: 'Les sports',
      rows: [
         { word: 'JU-DO', clue: 'Art martial japonais en kimono' },
         { word: 'CY-CLIS-ME', clue: 'Le sport du Tour de France' },
         { word: 'É-QUI-TA-TION', clue: 'Sport pratiqué à cheval' },
         { word: 'HAL-TÉ-RO-PHI-LIE', clue: 'Sport où l’on soulève des poids' },
      ],
   },
]

/**
 * First day of puzzle number one.
 */
const EPOCH = Date.UTC(2026, 11, 1)

/**
 * Index of today's puzzle, cycling through the list.
 */
export function dailyIndex(now = new Date()) {
   const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
   const days = Math.floor((today - EPOCH) / 86_400_000)
   return ((days % PUZZLES.length) + PUZZLES.length) % PUZZLES.length
}

/**
 * Syllables of a row word.
 */
export function syllables(word: string) {
   return word.split('-')
}

export interface PuzzleRow {
   word: string
   clue: string
}

export interface Puzzle {
   theme: string
   rows: PuzzleRow[]
}
