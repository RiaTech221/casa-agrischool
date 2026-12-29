export type RoleName = 'ROLE_MARAICHER' | 'ROLE_EXPERT' | 'ROLE_ADMIN';

export interface UserRole {
  id: number;
  nom: RoleName;
  description: string;
}

export interface ProfilExpert {
  id: number;
  specialite: string;
  biographie: string;
  organisme: string;
  estVerifie: boolean;
  dateVerification?: string;
}

export interface User {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  localisation?: string;
  points: number;
  roles: string[];
  actif?: boolean;
  profilExpert?: ProfilExpert;
  createdAt?: string;
}

export interface Culture {
  id: number;
  nom: string;
  description: string;
  imageUrl?: string;
  cycleJours?: string;
  rendementHaKg?: number;
  periodeIdeale?: string;
  actif: boolean;
}

export interface ExploitationCulture {
  id: number;
  culture: Culture;
  dateDebut: string;
  dateFinPrevue: string;
  superficieCultivee: number;
  statut: 'PREPARATION' | 'EN_COURS' | 'RECOLTE' | 'TERMINEE';
}

export interface Exploitation {
  id: number;
  nom: string;
  superficie: number;
  uniteSuperficie: string;
  localisation: string;
  description?: string;
  culturesDeclarees: ExploitationCulture[];
}

export interface Formation {
  id: number;
  codePublic?: string;
  titre: string;
  description: string;
  niveau: 'DEBUTANT' | 'INTERMEDIAIRE' | 'AVANCE';
  imageUrl?: string;
  statut: 'BROUILLON' | 'PUBLIE' | 'ARCHIVE';
  dureeGratuiteJours?: number;
  prixFcfa?: number;
  culture?: Culture;
  modules?: Module[];
  createdAt: string;
}

export interface Module {
  id: number;
  titre: string;
  description: string;
  ordre: number;
  lecons: Lecon[];
}

export interface Lecon {
  id: number;
  titre: string;
  contenu: string;
  typeContenu: 'TEXTE' | 'VIDEO';
  ordre: number;
  dureeEstimee: number;
  fichierJointUrl?: string;
  fichierJointNom?: string;
  tutorielVideoUrl?: string;
  quiz?: Quiz;
}

export interface Quiz {
  id: number;
  titre: string;
  dureeMinutes: number;
  scoreMinimum: number;
  leconId?: number;
  questions?: QuestionQuiz[];
}

export interface QuestionQuiz {
  id: number;
  enonce: string;
  ordre: number;
  points: number;
  reponses: ReponseQuiz[];
}

export interface ReponseQuiz {
  id: number;
  texte: string;
  ordre: number;
}

export interface ProgressionFormation {
  id?: number;
  formationId?: number;
  pourcentage: number;
  statut: 'NON_COMMENCEE' | 'EN_COURS' | 'TERMINEE';
  dateDebut?: string;
  dateFin?: string;
  dateExpirationGratuite?: string;
  accesPayantDebloque?: boolean;
  delaiGratuitExpire?: boolean;
  joursRestantsGratuits?: number;
  moyenPaiement?: string;
  estInscrit?: boolean;
  leconsValideesIds?: number[];
  leconsLuesIds?: number[];
}

export interface ExpertStats {
  totalFormations: number;
  totalLecons: number;
  totalApprenants: number;
  totalTermines: number;
}

export interface ExpertApprenant {
  id: number;
  apprenantId: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  localisation?: string;
  formationId: number;
  formationTitre: string;
  pourcentage: number;
  statut: 'NON_COMMENCEE' | 'EN_COURS' | 'TERMINEE';
  dateDebut?: string;
  dateFin?: string;
}

export interface QuizSubmitResponse {
  resultatId: number;
  score: number;
  nombreBonnesReponses: number;
  totalQuestions: number;
  reussi: boolean;
  pointsGagnes: number;
  message: string;
  datePassage: string;
  bonnesReponses: Record<number, number>;
}

export interface ResultatQuiz {
  id: number;
  score: number;
  nombreBonnesReponses: number;
  totalQuestions: number;
  reussi: boolean;
  datePassage: string;
  dureeReelleSecondes?: number;
  quiz?: Quiz;
}

export interface Alerte {
  id: number;
  titre: string;
  message: string;
  type: 'METEO' | 'PARASITE' | 'SEMIS' | 'RECOLTE' | 'MARCHE';
  dateDebut: string;
  dateFin: string;
  niveau: 'INFO' | 'ATTENTION' | 'URGENCE';
  statut: boolean;
  culture?: Culture;
  lu: boolean;
  dateLecture?: string;
  createdAt: string;
}

export interface CategorieForum {
  id: number;
  nom: string;
  description: string;
  icone: string;
}

export interface QuestionForum {
  id: number;
  titre: string;
  contenu: string;
  imageUrl?: string;
  auteurNom?: string;
  tags?: string;
  votes: number;
  vues: number;
  statut: 'OUVERTE' | 'RESOLUE' | 'FERMEE';
  auteur?: User;
  categorie: CategorieForum;
  culture?: Culture;
  reponses: ReponseForum[];
  createdAt: string;
}

export interface ReponseForum {
  id: number;
  contenu: string;
  auteurNom?: string;
  votes: number;
  noteMoyenne?: number;
  totalVotes?: number;
  etoiles?: number;
  estMeilleureReponse: boolean;
  auteur?: User;
  createdAt: string;
}

export interface AdminStats {
  totalUsers: number;
  totalMaraichers: number;
  totalExperts: number;
  totalExpertsEnAttente: number;
  totalExploitations: number;
  totalFormations: number;
  totalAlertesActives: number;
  totalQuestionsForum: number;
  totalQuestionsResolues: number;
}

export type StatutProduitMarche = 'DISPONIBLE' | 'PRECOMMANDE' | 'EPUISE';

export type CategorieMarche =
  | 'LEGUMES'
  | 'PIMENTS'
  | 'FRUITS'
  | 'SEMENCES'
  | 'INTRANTS'
  | 'MATERIEL';

export interface CategorieMarcheCount {
  id: string;
  label: string;
  count: number;
}

export interface ProduitMarche {
  id: number;
  titre: string;
  description?: string;
  prixUnitaire: number;
  prixProducteur?: number;
  commissionPlateformeFcfa?: number;
  tauxCommissionPourcent?: number;
  unite: string;
  quantiteDisponible: number;
  localisation: string;
  telephoneContact: string;
  whatsappContact?: string | null;
  contactDebloque?: boolean;
  prixDeblocageContactFcfa?: number;
  categorie?: CategorieMarche;
  categorieLabel?: string;
  imageUrl?: string;
  statut: StatutProduitMarche;
  dateDisponibilite?: string;
  nbContacts: number;
  culture?: Culture;
  producteurId: number;
  producteurNom: string;
  producteurForme: boolean;
  createdAt: string;
}

export interface PublicStats {
  cultures: number;
  formations: number;
  produitsMarche: number;
  questionsForum: number;
  expertsVerifies: number;
}