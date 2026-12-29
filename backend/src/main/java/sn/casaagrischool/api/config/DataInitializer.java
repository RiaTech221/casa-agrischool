package sn.casaagrischool.api.config;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import sn.casaagrischool.api.entity.*;
import sn.casaagrischool.api.entity.Module;
import sn.casaagrischool.api.entity.enums.*;
import sn.casaagrischool.api.repository.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Component
@ConditionalOnProperty(name = "app.seed.demo-data", havingValue = "true", matchIfMissing = false)
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final ProfilExpertRepository profilExpertRepository;
    private final CultureRepository cultureRepository;
    private final ExploitationRepository exploitationRepository;
    private final ExploitationCultureRepository exploitationCultureRepository;
    private final FormationRepository formationRepository;
    private final ModuleRepository moduleRepository;
    private final LeconRepository leconRepository;
    private final QuizRepository quizRepository;
    private final QuestionQuizRepository questionQuizRepository;
    private final ReponseQuizRepository reponseQuizRepository;
    private final AlerteRepository alerteRepository;
    private final CategorieForumRepository categorieForumRepository;
    private final QuestionForumRepository questionForumRepository;
    private final ReponseForumRepository reponseForumRepository;
    private final ProduitMarcheRepository produitMarcheRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        if (userRepository.count() > 0) {
            seedExtraFormationsIfNeeded();
            seedDemoMarcheIfEmpty();
            seedExtraForumDiscussionsIfNeeded();
            backfillCulturesAndMarcheCategories();
            return; // Déjà initialisé
        }

        System.out.println("=== INITIALISATION DES DONNEES DE DEMONSTRATION CASA AGRISCHOOL ===");

        // 1. Rôles (déjà semés par Flyway V2, récupération idempotente)
        Role roleMaraicher = roleRepository.findByNom(ERole.ROLE_MARAICHER)
                .orElseGet(() -> roleRepository.save(Role.builder().nom(ERole.ROLE_MARAICHER).description("Maraîcher / Agriculteur").build()));
        Role roleExpert = roleRepository.findByNom(ERole.ROLE_EXPERT)
                .orElseGet(() -> roleRepository.save(Role.builder().nom(ERole.ROLE_EXPERT).description("Expert Agricole Vérifié").build()));
        Role roleAdmin = roleRepository.findByNom(ERole.ROLE_ADMIN)
                .orElseGet(() -> roleRepository.save(Role.builder().nom(ERole.ROLE_ADMIN).description("Administrateur Système").build()));

        // 2. Utilisateurs de démo
        // Admin
        User admin = User.builder()
                .nom("SOW")
                .prenom("Moustapha")
                .email("admin@agrischool.sn")
                .telephone("+221770000003")
                .motDePasse(passwordEncoder.encode("passer123"))
                .localisation("Ziguinchor")
                .actif(true)
                .points(0)
                .roles(new HashSet<>(Set.of(roleAdmin, roleMaraicher)))
                .build();
        userRepository.save(admin);

        // Expert
        User expertUser = User.builder()
                .nom("SANÉ")
                .prenom("Dr. Aminata")
                .email("expert@agrischool.sn")
                .telephone("+221770000002")
                .motDePasse(passwordEncoder.encode("passer123"))
                .localisation("Bignona / Ziguinchor")
                .actif(true)
                .points(0)
                .roles(new HashSet<>(Set.of(roleExpert)))
                .build();
        userRepository.save(expertUser);

        ProfilExpert profilExpert = ProfilExpert.builder()
                .user(expertUser)
                .specialite("Agroécologie & Protection des cultures maraîchères")
                .biographie("Ingénieure agronome avec 12 ans d'expérience en Casamance, consultante technique auprès de l'ISRA et des coopératives maraîchères locales.")
                .organisme("ISRA / Direction Régionale Développement Rural (DRDR)")
                .estVerifie(true)
                .dateVerification(LocalDateTime.now().minusMonths(3))
                .build();
        profilExpertRepository.save(profilExpert);
        expertUser.setProfilExpert(profilExpert);

        // Maraîcher
        User maraicher = User.builder()
                .nom("DIATTA")
                .prenom("Ousmane")
                .email("maraicher@agrischool.sn")
                .telephone("+221770000001")
                .motDePasse(passwordEncoder.encode("passer123"))
                .localisation("Ziguinchor (Commune de Nyassia)")
                .actif(true)
                .points(0)
                .roles(new HashSet<>(Set.of(roleMaraicher)))
                .build();
        userRepository.save(maraicher);

        // 3. Cultures prioritaires de Casamance
        Culture tomate = cultureRepository.save(Culture.builder()
                .nom("Tomate")
                .description("Culture maraîchère à haute valeur ajoutée, très prisée sur les marchés de Ziguinchor et Dakar. Nécessite une attention particulière sur la pépinière et l'irrigation.")
                .imageUrl("https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=600&auto=format&fit=crop&q=80")
                .actif(true)
                .build());

        Culture piment = cultureRepository.save(Culture.builder()
                .nom("Piment de Casamance")
                .description("Piment local très aromatique et piquant, adapté au climat chaud et humide de la région avec un excellent rendement économique.")
                .imageUrl("https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=600&auto=format&fit=crop&q=80")
                .actif(true)
                .build());

        Culture oignon = cultureRepository.save(Culture.builder()
                .nom("Oignon Violet de Galmi")
                .description("Variété bien adaptée aux saisons sèches et fraîches, forte demande locale et très bonne conservation post-récolte.")
                .imageUrl("https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=600&auto=format&fit=crop&q=80")
                .actif(true)
                .build());

        Culture gombo = cultureRepository.save(Culture.builder()
                .nom("Gombo")
                .description("Culture rustique et productive, essentielle dans l'alimentation locale et résistante aux périodes sèches.")
                .imageUrl("https://images.unsplash.com/photo-1425543103986-22abb7d7e8d2?w=600&auto=format&fit=crop&q=80")
                .actif(true)
                .build());

        // 4. Exploitation pour le maraîcher
        Exploitation exploitation = exploitationRepository.save(Exploitation.builder()
                .nom("Ferme Maraîchère Diatta & Fils")
                .superficie(2.5)
                .uniteSuperficie("ha")
                .localisation("Nyassia, Région de Ziguinchor")
                .description("Parcelle familiale avec accès à un puits maraîcher et système d'irrigation goutte-à-goutte.")
                .user(maraicher)
                .build());

        exploitationCultureRepository.save(ExploitationCulture.builder()
                .exploitation(exploitation)
                .culture(tomate)
                .dateDebut(LocalDate.now().minusDays(20))
                .dateFinPrevue(LocalDate.now().plusDays(70))
                .superficieCultivee(1.2)
                .statut(StatutCulture.EN_COURS)
                .build());

        exploitationCultureRepository.save(ExploitationCulture.builder()
                .exploitation(exploitation)
                .culture(piment)
                .dateDebut(LocalDate.now().minusDays(45))
                .dateFinPrevue(LocalDate.now().plusDays(40))
                .superficieCultivee(0.8)
                .statut(StatutCulture.EN_COURS)
                .build());

        // 5. Formations complètes
        // Formation 1: Tomate
        Formation fTomate = formationRepository.save(Formation.builder()
                .titre("Itinéraire technique complet de la Tomate en Casamance")
                .description("Apprenez à réussir votre culture de tomate de la pépinière jusqu'à la récolte, avec des techniques préventives contre le flétrissement bactérien.")
                .niveau(NiveauFormation.DEBUTANT)
                .imageUrl("https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=600&auto=format&fit=crop&q=80")
                .statut(StatutContenu.PUBLIE)
                .culture(tomate)
                .createur(expertUser)
                .build());

        Module mod1 = moduleRepository.save(Module.builder()
                .titre("Module 1 : Réussite de la pépinière et préparation du sol")
                .description("Les bases incontournables pour obtenir des plants vigoureux et sains.")
                .ordre(1)
                .formation(fTomate)
                .build());

        Lecon lec1 = leconRepository.save(Lecon.builder()
                .titre("Choix des semences certifiées et confection des planches")
                .contenu("### 1. Importance du choix variétal\nEn Casamance, le choix de semences certifiées et tolérantes au flétrissement bactérien (variétés type Mongal F1 ou Nadira F1) est indispensable.\n\n### 2. Préparation du substrat de pépinière\n- Utilisez un mélange tamisé de terre franche (2/3) et de compost bien décomposé (1/3).\n- Évitez les sols ayant récemment porté des solanacées (piment, aubergine, pomme de terre).\n\n### 3. Semis et ombrage\nSemez en lignes distantes de 10 cm, à 1 cm de profondeur. Arrosez délicatement matin et soir.")
                .typeContenu(TypeContenu.TEXTE)
                .ordre(1)
                .dureeEstimee(8)
                .fichierJointUrl("https://www.fao.org/3/i3246f/i3246f.pdf")
                .fichierJointNom("Guide_Technique_Pepiniere_Tomate_Casamance.pdf")
                .module(mod1)
                .build());

        // Quiz Leçon 1 Tomate (Option A : un quiz systématique par leçon)
        Quiz quizLec1 = quizRepository.save(Quiz.builder()
                .titre("Quiz : Choix des semences et pépinière")
                .dureeMinutes(5)
                .scoreMinimum(90)
                .lecon(lec1)
                .build());

        QuestionQuiz qLec1_1 = questionQuizRepository.save(QuestionQuiz.builder()
                .enonce("Quelles variétés de tomate sont recommandées en Casamance contre le flétrissement bactérien ?")
                .ordre(1)
                .points(10)
                .quiz(quizLec1)
                .build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("Les variétés tolérantes comme Mongal F1 ou Nadira F1").estCorrecte(true).ordre(1).questionQuiz(qLec1_1).build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("N'importe quelle variété sans certification").estCorrecte(false).ordre(2).questionQuiz(qLec1_1).build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("Les semences de pomme de terre").estCorrecte(false).ordre(3).questionQuiz(qLec1_1).build());

        QuestionQuiz qLec1_2 = questionQuizRepository.save(QuestionQuiz.builder()
                .enonce("Quelle est la proportion idéale du substrat pour la pépinière ?")
                .ordre(2)
                .points(10)
                .quiz(quizLec1)
                .build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("2/3 de terre franche et 1/3 de compost bien décomposé").estCorrecte(true).ordre(1).questionQuiz(qLec1_2).build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("100% de sable marin salé").estCorrecte(false).ordre(2).questionQuiz(qLec1_2).build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("Terre argileuse compacte sans aération").estCorrecte(false).ordre(3).questionQuiz(qLec1_2).build());

        Lecon lec2 = leconRepository.save(Lecon.builder()
                .titre("Repiquage, espacement et tuteurage")
                .contenu("### 1. Stade idéal de repiquage\nLe repiquage s'effectue 25 à 30 jours après semis, lorsque les plants ont 4 à 5 vraies feuilles et un diamètre au collet vigoureux.\n\n### 2. Densité et espacement\n- Écartement entre les lignes : 80 cm à 1 mètre.\n- Écartement entre les plants : 40 à 50 cm.\n- Repiquer de préférence en fin d'après-midi pour limiter le stress hydrique.\n\n### 3. Tuteurage\nPoser les tuteurs en bambou local ou piquets 2 semaines après repiquage pour faciliter l'aération et limiter le contact des fruits avec le sol.")
                .typeContenu(TypeContenu.TEXTE)
                .ordre(2)
                .dureeEstimee(12)
                .fichierJointUrl("https://www.fao.org/3/i3246f/i3246f.pdf")
                .fichierJointNom("Fiche_Repiquage_et_Tuteurage_Tomate.pdf")
                .module(mod1)
                .build());

        // Quiz chronométré rattaché à la Leçon 2
        Quiz quizTomate = quizRepository.save(Quiz.builder()
                .titre("Quiz d'évaluation : Pépinière & Repiquage de la Tomate")
                .dureeMinutes(5)
                .scoreMinimum(90)
                .lecon(lec2)
                .build());

        QuestionQuiz q1 = questionQuizRepository.save(QuestionQuiz.builder()
                .enonce("Quel est le moment idéal de la journée pour effectuer le repiquage de la tomate ?")
                .ordre(1)
                .points(10)
                .quiz(quizTomate)
                .build());

        reponseQuizRepository.save(ReponseQuiz.builder().texte("En plein milieu de journée sous un fort ensoleillement").estCorrecte(false).ordre(1).questionQuiz(q1).build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("En fin d'après-midi pour réduire le stress hydrique et la transpiration").estCorrecte(true).ordre(2).questionQuiz(q1).build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("Uniquement la nuit sous la pluie").estCorrecte(false).ordre(3).questionQuiz(q1).build());

        QuestionQuiz q2 = questionQuizRepository.save(QuestionQuiz.builder()
                .enonce("Pourquoi est-il crucial de tuteurer les plants de tomate en Casamance ?")
                .ordre(2)
                .points(10)
                .quiz(quizTomate)
                .build());

        reponseQuizRepository.save(ReponseQuiz.builder().texte("Pour aérer la végétation et éviter la pourriture des fruits au contact du sol").estCorrecte(true).ordre(1).questionQuiz(q2).build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("Pour attirer les papillons ravageurs").estCorrecte(false).ordre(2).questionQuiz(q2).build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("Le tuteurage n'a aucune utilité agronomique").estCorrecte(false).ordre(3).questionQuiz(q2).build());

        // Formation 2: Piment
        Formation fPiment = formationRepository.save(Formation.builder()
                .titre("Conduite agroécologique du Piment de Casamance")
                .description("Optimisez la productivité et la saveur du piment tout en luttant naturellement contre les pucerons et l'oïdium.")
                .niveau(NiveauFormation.INTERMEDIAIRE)
                .imageUrl("https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=600&auto=format&fit=crop&q=80")
                .statut(StatutContenu.PUBLIE)
                .culture(piment)
                .createur(expertUser)
                .build());

        Module modPiment1 = moduleRepository.save(Module.builder()
                .titre("Module 1 : Fertilisation organique et lutte intégrée")
                .description("Techniques pour maximiser le calibre et préserver l'équilibre du sol.")
                .ordre(1)
                .formation(fPiment)
                .build());

        Lecon lecPiment1 = leconRepository.save(Lecon.builder()
                .titre("Préparation du purin de neem et paillage organique")
                .contenu("### 1. Utilisation du Neem local\nLe purin de graines ou feuilles de neem broyées est un répulsif naturel puissant contre les acariens et les thrips.\n\n### 2. Le paillage (Mulch)\nLe paillage avec de la paille de riz ou d'arachide permet de conserver l'humidité et d'abaisser la température du sol de 4 à 5°C.")
                .typeContenu(TypeContenu.TEXTE)
                .ordre(1)
                .dureeEstimee(10)
                .module(modPiment1)
                .build());

        // Quiz Leçon 1 Piment
        Quiz quizPiment1 = quizRepository.save(Quiz.builder()
                .titre("Quiz : Purin de neem et paillage organique")
                .dureeMinutes(5)
                .scoreMinimum(90)
                .lecon(lecPiment1)
                .build());

        QuestionQuiz qPiment1 = questionQuizRepository.save(QuestionQuiz.builder()
                .enonce("Quel est le rôle principal du purin de neem en maraîchage ?")
                .ordre(1)
                .points(10)
                .quiz(quizPiment1)
                .build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("Répulsif et insecticide naturel contre thrips et acariens").estCorrecte(true).ordre(1).questionQuiz(qPiment1).build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("Désherbant chimique total").estCorrecte(false).ordre(2).questionQuiz(qPiment1).build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("Colorant pour les fruits").estCorrecte(false).ordre(3).questionQuiz(qPiment1).build());

        QuestionQuiz qPiment2 = questionQuizRepository.save(QuestionQuiz.builder()
                .enonce("De combien de degrés le paillage organique peut-il abaisser la température du sol ?")
                .ordre(2)
                .points(10)
                .quiz(quizPiment1)
                .build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("De 4 à 5°C en conservant l'humidité").estCorrecte(true).ordre(1).questionQuiz(qPiment2).build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("Il augmente la température de 20°C").estCorrecte(false).ordre(2).questionQuiz(qPiment2).build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte("Le paillage n'a aucun effet thermique").estCorrecte(false).ordre(3).questionQuiz(qPiment2).build());

        // 6. Alertes Saisonnières
        alerteRepository.save(Alerte.builder()
                .titre("Alerte Flétrissement bactérien et Nématodes sur Tomate")
                .message("La chaleur associée à l'humidité résiduelle favorise le développement du flétrissement bactérien (Ralstonia solanacearum). Inspectez immédiatement vos parcelles. En cas de plants touchés, arrachez et brûlez-les en dehors de la parcelle. Ne pas enfouir.")
                .type(TypeAlerte.PARASITE)
                .dateDebut(LocalDate.now().minusDays(10))
                .dateFin(LocalDate.now().plusDays(25))
                .niveau(NiveauAlerte.URGENCE)
                .statut(true)
                .culture(tomate)
                .createur(expertUser)
                .build());

        alerteRepository.save(Alerte.builder()
                .titre("Gestion des thrips et mouches blanches sur Piment")
                .message("Multiplication observée de mouches blanches dans le secteur de Nyassia et Bignona. Risque de transmission de virus (mosaïque). Appliquer une macération d'huile de neem et savon noir tous les 5 jours.")
                .type(TypeAlerte.PARASITE)
                .dateDebut(LocalDate.now().minusDays(5))
                .dateFin(LocalDate.now().plusDays(30))
                .niveau(NiveauAlerte.ATTENTION)
                .statut(true)
                .culture(piment)
                .createur(expertUser)
                .build());

        alerteRepository.save(Alerte.builder()
                .titre("Conseil de saison : Révision des systèmes d'arrosage et paillage")
                .message("L'évapotranspiration augmente sensiblement. Paillez abondamment vos planches de culture maraîchère pour économiser jusqu'à 40% d'eau et éviter le compactage des sols.")
                .type(TypeAlerte.METEO)
                .dateDebut(LocalDate.now().minusDays(15))
                .dateFin(LocalDate.now().plusDays(45))
                .niveau(NiveauAlerte.INFO)
                .statut(true)
                .culture(null) // alerte générale
                .createur(expertUser)
                .build());

        // 7. Catégories Forum & Questions
        CategorieForum cat1 = categorieForumRepository.save(CategorieForum.builder()
                .nom("Protection des cultures & Santé des plantes")
                .description("Maladies, insectes ravageurs, traitements bio et diagnostics.")
                .icone("ShieldAlert")
                .build());

        CategorieForum cat2 = categorieForumRepository.save(CategorieForum.builder()
                .nom("Irrigation, Sols & Fertilisation")
                .description("Compostage, gestion des forages, goutte-à-goutte et fertilité.")
                .icone("Droplets")
                .build());

        CategorieForum cat3 = categorieForumRepository.save(CategorieForum.builder()
                .nom("Semences, Pépinières & Calendrier agricole")
                .description("Variétés adaptées à la Casamance, techniques de germination et calendrier de semis.")
                .icone("Sprout")
                .build());

        QuestionForum qForum1 = questionForumRepository.save(QuestionForum.builder()
                .titre("Jaunissement prématuré des feuilles inférieures de ma parcelle de tomate")
                .contenu("Bonjour à tous les collègues maraîchers. Mes plants de tomate ont 40 jours après repiquage. Depuis une semaine, les feuilles du bas jaunissent et s'enroulent vers le haut. J'arrose tous les matins au pied. Quelqu'un a-t-il déjà rencontré ce problème et que faire ?")
                .statut(StatutQuestion.RESOLUE)
                .auteur(maraicher)
                .categorie(cat1)
                .culture(tomate)
                .build());

        reponseForumRepository.save(ReponseForum.builder()
                .question(qForum1)
                .auteur(expertUser)
                .contenu("Bonjour Ousmane. D'après vos observations, il s'agit très probablement d'une asphyxie racinaire liée à un arrosage excessif ou d'une carence en azote amplifiée par le lessivage. Espacer les arrosages à un arrosage tous les 2 jours en profondeur plutôt que tous les matins en surface, et effectuez un apport de purin d'ortie ou compost bien décomposé au collet.")
                .estMeilleureReponse(true)
                .build());

        seedExtraFormationsIfNeeded();
        seedDemoMarcheIfEmpty();

        System.out.println("=== DONNEES DE DEMONSTRATION INITIALISEES AVEC SUCCES ===");
    }

    private void seedExtraFormationsIfNeeded() {
        // S'assurer que toutes les formations existantes disposent d'un codePublic non devinable
        formationRepository.findAll().forEach(f -> {
            if (f.getCodePublic() == null || f.getCodePublic().isBlank()) {
                f.ensureCodePublic();
                formationRepository.save(f);
            }
        });

        if (formationRepository.count() >= 6) {
            return;
        }
        User expert = userRepository.findByEmail("expert@agrischool.sn").orElse(null);
        if (expert == null) return;

        Culture tomate = cultureRepository.findAll().stream().filter(c -> c.getNom().toLowerCase().contains("tomate")).findFirst().orElse(null);
        Culture piment = cultureRepository.findAll().stream().filter(c -> c.getNom().toLowerCase().contains("piment")).findFirst().orElse(null);
        Culture oignon = cultureRepository.findAll().stream().filter(c -> c.getNom().toLowerCase().contains("oignon")).findFirst().orElse(null);
        Culture gombo = cultureRepository.findAll().stream().filter(c -> c.getNom().toLowerCase().contains("gombo")).findFirst().orElse(null);

        // Compléter la formation Piment existante avec un Chapitre 2 si elle n'en a qu'un
        formationRepository.findAll().stream()
                .filter(f -> f.getTitre().toLowerCase().contains("piment"))
                .findFirst()
                .ifPresent(fPim -> {
                    if (fPim.getModules() != null && !fPim.getModules().isEmpty()) {
                        Module m = fPim.getModules().get(0);
                        if (m.getLecons() != null && m.getLecons().size() < 2) {
                            Lecon lec2 = leconRepository.save(Lecon.builder()
                                    .titre("Récolte échelonnée, séchage et valorisation du piment")
                                    .contenu("### 1. Récolte au stade optimal\nCueillir les piments bien colorés avec leur pédoncule pour prolonger la fraîcheur sur les marchés de Ziguinchor.\n\n### 2. Séchage solaire hygiénique\nUtiliser des claies surélevées à l'abri de la poussière pour obtenir un piment sec à forte valeur ajoutée.")
                                    .typeContenu(TypeContenu.TEXTE)
                                    .ordre(2)
                                    .dureeEstimee(10)
                                    .fichierJointUrl("https://www.fao.org/3/i3246f/i3246f.pdf")
                                    .fichierJointNom("Guide_Recolte_et_Sechage_Piment.pdf")
                                    .module(m)
                                    .build());
                            createSimpleQuiz(lec2, "Quiz : Récolte et séchage du piment",
                                    "Pourquoi cueillir le piment avec son pédoncule ?",
                                    "Pour prolonger sa conservation et éviter les pourritures",
                                    "Pour réduire le poids du sac");
                        }
                    }
                });

        // Formation 3 : Oignon Violet de Galmi
        if (formationRepository.findAll().stream().noneMatch(f -> f.getTitre().toLowerCase().contains("oignon"))) {
            Formation fOignon = formationRepository.save(Formation.builder()
                    .titre("Maîtrise de l'Oignon Violet de Galmi & Conservation")
                    .description("De la pépinière jusqu'au stockage post-récolte sans pourriture pour vendre au meilleur prix.")
                    .niveau(NiveauFormation.DEBUTANT)
                    .prixFcfa(1500)
                    .dureeGratuiteJours(7)
                    .statut(StatutContenu.PUBLIE)
                    .culture(oignon)
                    .createur(expert)
                    .build());
            Module m = moduleRepository.save(Module.builder()
                    .titre("Module 1 : Culture et conservation de l'oignon")
                    .description("Techniques clés de bulbaison et stockage.")
                    .ordre(1)
                    .formation(fOignon)
                    .build());
            Lecon l1 = leconRepository.save(Lecon.builder()
                    .titre("Semis en pépinière et repiquage de l'oignon")
                    .contenu("### 1. Densité optimale\nRepiquer les plants à 45 jours avec un écartement de 15 x 15 cm sur planches bien drainées.\n\n### 2. Fertilisation organique\nApporter du compost bien décomposé avant le repiquage pour favoriser la taille des bulbes.")
                    .typeContenu(TypeContenu.TEXTE)
                    .ordre(1)
                    .dureeEstimee(10)
                    .fichierJointUrl("https://www.fao.org/3/i3246f/i3246f.pdf")
                    .fichierJointNom("Fiche_Oignon_Galmi_Casamance.pdf")
                    .module(m)
                    .build());
            createSimpleQuiz(l1, "Quiz : Pépinière et repiquage de l'oignon",
                    "À quel âge repique-t-on les plants d'oignon ?",
                    "Vers 45 jours après semis",
                    "Dès le 5ème jour après semis");
            Lecon l2 = leconRepository.save(Lecon.builder()
                    .titre("Arrêt d'arrosage, séchage et stockage longue durée")
                    .contenu("### 1. Préparer la récolte\nStopper l'arrosage 10 à 15 jours avant l'arrachage lorsque 70 % des feuilles se couchent.\n\n### 2. Stockage ventilé\nStocker sur claies aérées à l'ombre pour limiter les pertes post-récolte.")
                    .typeContenu(TypeContenu.TEXTE)
                    .ordre(2)
                    .dureeEstimee(12)
                    .fichierJointUrl("https://www.fao.org/3/i3246f/i3246f.pdf")
                    .fichierJointNom("Guide_Stockage_Oignon.pdf")
                    .module(m)
                    .build());
            createSimpleQuiz(l2, "Quiz : Conservation de l'oignon",
                    "Quand faut-il stopper l'arrosage avant la récolte de l'oignon ?",
                    "10 à 15 jours avant l'arrachage",
                    "Le matin même de la récolte");
        }

        // Formation 4 : Gombo
        if (formationRepository.findAll().stream().noneMatch(f -> f.getTitre().toLowerCase().contains("gombo"))) {
            Formation fGombo = formationRepository.save(Formation.builder()
                    .titre("Culture productive du Gombo en saison sèche")
                    .description("Techniques simples pour des récoltes régulières et rentables de gombo toute l'année.")
                    .niveau(NiveauFormation.DEBUTANT)
                    .prixFcfa(1000)
                    .dureeGratuiteJours(7)
                    .statut(StatutContenu.PUBLIE)
                    .culture(gombo)
                    .createur(expert)
                    .build());
            Module m = moduleRepository.save(Module.builder()
                    .titre("Module 1 : Semis direct et récolte du gombo")
                    .description("Cycle court et gestion de la récolte.")
                    .ordre(1)
                    .formation(fGombo)
                    .build());
            Lecon l1 = leconRepository.save(Lecon.builder()
                    .titre("Préparation des poquets et semis direct")
                    .contenu("### 1. Trempage des graines\nTremper les graines 12 heures dans l'eau tiède avant le semis pour accélérer la levée.\n\n### 2. Écartement\nSemer en poquets espacés de 50 x 50 cm et démarier à 2 plants vigoureux.")
                    .typeContenu(TypeContenu.TEXTE)
                    .ordre(1)
                    .dureeEstimee(8)
                    .fichierJointUrl("https://www.fao.org/3/i3246f/i3246f.pdf")
                    .fichierJointNom("Fiche_Culture_Gombo.pdf")
                    .module(m)
                    .build());
            createSimpleQuiz(l1, "Quiz : Semis du gombo",
                    "Pourquoi tremper les graines de gombo 12h avant semis ?",
                    "Pour accélérer et homogénéiser la germination",
                    "Pour les empêcher de pousser");
            Lecon l2 = leconRepository.save(Lecon.builder()
                    .titre("Fréquence de cueillette et lutte contre les altises")
                    .contenu("### 1. Récolte tous les 2 jours\nCueillir les fruits jeunes et tendres (6 à 8 cm) tous les deux jours pour stimuler la production.\n\n### 2. Protection naturelle\nSaupoudrer de cendre de bois tamisée le matin contre les altises.")
                    .typeContenu(TypeContenu.TEXTE)
                    .ordre(2)
                    .dureeEstimee(9)
                    .module(m)
                    .build());
            createSimpleQuiz(l2, "Quiz : Récolte du gombo",
                    "À quelle fréquence faut-il récolter le gombo ?",
                    "Tous les 2 jours tant que les fruits sont tendres",
                    "Une seule fois par mois");
        }

        // Formation 5 : Irrigation goutte-à-goutte
        if (formationRepository.findAll().stream().noneMatch(f -> f.getTitre().toLowerCase().contains("irrigation"))) {
            Formation fIrr = formationRepository.save(Formation.builder()
                    .titre("Irrigation goutte-à-goutte & Gestion de l'eau")
                    .description("Installez et entretenez un kit goutte-à-goutte économique pour doubler vos rendements.")
                    .niveau(NiveauFormation.INTERMEDIAIRE)
                    .prixFcfa(2000)
                    .dureeGratuiteJours(7)
                    .statut(StatutContenu.PUBLIE)
                    .culture(tomate)
                    .createur(expert)
                    .build());
            Module m = moduleRepository.save(Module.builder()
                    .titre("Module 1 : Conception et maintenance du réseau")
                    .description("Dimensionnement, filtration et pilotage de l'arrosage.")
                    .ordre(1)
                    .formation(fIrr)
                    .build());
            Lecon l1 = leconRepository.save(Lecon.builder()
                    .titre("Dimensionner son réservoir et ses gaines perforées")
                    .contenu("### 1. Économie d'eau\nLe goutte-à-goutte réduit de 40 à 50 % la consommation d'eau et limite les maladies foliaires.\n\n### 2. Filtration\nToujours installer un filtre à tamis en sortie de cuve pour éviter le bouchage des goutteurs.")
                    .typeContenu(TypeContenu.TEXTE)
                    .ordre(1)
                    .dureeEstimee(12)
                    .fichierJointUrl("https://www.fao.org/3/i3246f/i3246f.pdf")
                    .fichierJointNom("Guide_Irrigation_Goutte_a_Goutte.pdf")
                    .module(m)
                    .build());
            createSimpleQuiz(l1, "Quiz : Bases du goutte-à-goutte",
                    "Quel est le rôle indispensable du filtre en sortie de réservoir ?",
                    "Éviter le bouchage des goutteurs par les impuretés",
                    "Augmenter la chaleur de l'eau");
            Lecon l2 = leconRepository.save(Lecon.builder()
                    .titre("Entretien, purge et calendrier d'arrosage")
                    .contenu("### 1. Purge hebdomadaire\nOuvrir les extrémités des rampes une fois par semaine pour évacuer le sable et les algues.\n\n### 2. Pilotage\nArroser tôt le matin ou en fin d'après-midi pour éviter l'évaporation.")
                    .typeContenu(TypeContenu.TEXTE)
                    .ordre(2)
                    .dureeEstimee(10)
                    .module(m)
                    .build());
            createSimpleQuiz(l2, "Quiz : Maintenance goutte-à-goutte",
                    "À quel moment de la journée privilégier l'irrigation ?",
                    "Tôt le matin ou en fin d'après-midi",
                    "À midi en plein soleil");
        }

        // Formation 6 : Compostage & Bio-pesticides
        if (formationRepository.findAll().stream().noneMatch(f -> f.getTitre().toLowerCase().contains("compostage"))) {
            Formation fComp = formationRepository.save(Formation.builder()
                    .titre("Compostage local, Bio-pesticides & Fertilité des sols")
                    .description("Produisez votre propre compost mûr et vos traitements naturels à partir des ressources locales.")
                    .niveau(NiveauFormation.AVANCE)
                    .prixFcfa(2000)
                    .dureeGratuiteJours(7)
                    .statut(StatutContenu.PUBLIE)
                    .culture(piment)
                    .createur(expert)
                    .build());
            Module m = moduleRepository.save(Module.builder()
                    .titre("Module 1 : Fertilité organique et protection bio")
                    .description("Compost en tas et extraits végétaux.")
                    .ordre(1)
                    .formation(fComp)
                    .build());
            Lecon l1 = leconRepository.save(Lecon.builder()
                    .titre("Réussir un compost mûr en 90 jours")
                    .contenu("### 1. Équilibre Carbone / Azote\nAlterner couches de résidus secs (paille, feuilles) et matières vertes/fumier avec un arrosage modéré.\n\n### 2. Retournement\nRetourner le tas toutes les 3 semaines pour aérer et accélérer la décomposition.")
                    .typeContenu(TypeContenu.TEXTE)
                    .ordre(1)
                    .dureeEstimee(15)
                    .fichierJointUrl("https://www.fao.org/3/i3246f/i3246f.pdf")
                    .fichierJointNom("Guide_Compostage_Agroecologique.pdf")
                    .module(m)
                    .build());
            createSimpleQuiz(l1, "Quiz : Compostage local",
                    "Pourquoi retourner le tas de compost toutes les 3 semaines ?",
                    "Pour aérer la matière et accélérer la décomposition",
                    "Pour refroidir complètement le tas");
            Lecon l2 = leconRepository.save(Lecon.builder()
                    .titre("Extraits de neem, ail et savon noir")
                    .contenu("### 1. Recette préventive\nMacérer 500 g de graines de neem pilées dans 10 litres d'eau pendant 24h, filtrer et ajouter une cuillère de savon noir.\n\n### 2. Application\nPulvériser au coucher du soleil pour préserver les insectes pollinisateurs.")
                    .typeContenu(TypeContenu.TEXTE)
                    .ordre(2)
                    .dureeEstimee(12)
                    .module(m)
                    .build());
            createSimpleQuiz(l2, "Quiz : Bio-pesticides locaux",
                    "Quand pulvériser les extraits de neem sur les cultures ?",
                    "En fin de journée / au coucher du soleil",
                    "En plein soleil à 13h");
        }
    }

    private void createSimpleQuiz(Lecon lecon, String titre, String enonce, String bonneReponse, String mauvaiseReponse) {
        Quiz q = quizRepository.save(Quiz.builder()
                .titre(titre)
                .dureeMinutes(5)
                .scoreMinimum(90)
                .lecon(lecon)
                .build());
        QuestionQuiz qq = questionQuizRepository.save(QuestionQuiz.builder()
                .enonce(enonce)
                .ordre(1)
                .points(10)
                .quiz(q)
                .build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte(bonneReponse).estCorrecte(true).ordre(1).questionQuiz(qq).build());
        reponseQuizRepository.save(ReponseQuiz.builder().texte(mauvaiseReponse).estCorrecte(false).ordre(2).questionQuiz(qq).build());
    }

    private void seedDemoMarcheIfEmpty() {
        if (produitMarcheRepository.count() >= 8) {
            return;
        }
        User maraicher = userRepository.findByEmail("maraicher@agrischool.sn").orElse(null);
        User expert = userRepository.findByEmail("expert@agrischool.sn").orElse(maraicher);
        if (maraicher == null) {
            return;
        }
        Culture tomate = cultureRepository.findAll().stream().filter(c -> c.getNom().toLowerCase().contains("tomate")).findFirst().orElse(null);
        Culture piment = cultureRepository.findAll().stream().filter(c -> c.getNom().toLowerCase().contains("piment")).findFirst().orElse(null);
        Culture oignon = cultureRepository.findAll().stream().filter(c -> c.getNom().toLowerCase().contains("oignon")).findFirst().orElse(null);
        Culture gombo = cultureRepository.findAll().stream().filter(c -> c.getNom().toLowerCase().contains("gombo")).findFirst().orElse(null);

        boolean hasBase = produitMarcheRepository.count() > 0;
        if (!hasBase) {
            produitMarcheRepository.save(ProduitMarche.builder()
                    .titre("Tomates fraîches Mongal F1 — Récolte du matin")
                    .description("[Légumes frais] Tomates fermes récoltées à maturité sur parcelle goutte-à-goutte, triées en caisses de 20 kg.")
                    .prixUnitaire(450)
                    .unite("kg")
                    .quantiteDisponible(180.0)
                    .localisation("Nyassia")
                    .telephoneContact("+221770000001")
                    .whatsappContact("+221770000001")
                    .imageUrl(tomate != null ? tomate.getImageUrl() : null)
                    .statut(StatutProduitMarche.DISPONIBLE)
                    .dateDisponibilite(LocalDate.now())
                    .culture(tomate)
                    .producteur(maraicher)
                    .build());

            produitMarcheRepository.save(ProduitMarche.builder()
                    .titre("Piment de Casamance agroécologique")
                    .description("[Piments & Épices] Piment très aromatique cultivé sans pesticides chimiques (traitement au purin de neem).")
                    .prixUnitaire(1500)
                    .unite("kg")
                    .quantiteDisponible(65.0)
                    .localisation("Bignona")
                    .telephoneContact("+221770000002")
                    .whatsappContact("+221770000002")
                    .imageUrl(piment != null ? piment.getImageUrl() : null)
                    .statut(StatutProduitMarche.DISPONIBLE)
                    .dateDisponibilite(LocalDate.now())
                    .culture(piment)
                    .producteur(expert)
                    .build());

            produitMarcheRepository.save(ProduitMarche.builder()
                    .titre("Oignon Violet de Galmi — Sacs de 25 kg")
                    .description("[Légumes frais] Oignons bien séchés, calibre homogène, excellente conservation pour commerçants et ménages.")
                    .prixUnitaire(11500)
                    .unite("sac (25 kg)")
                    .quantiteDisponible(30.0)
                    .localisation("Ziguinchor")
                    .telephoneContact("+221770000001")
                    .whatsappContact("+221770000001")
                    .imageUrl(oignon != null ? oignon.getImageUrl() : null)
                    .statut(StatutProduitMarche.DISPONIBLE)
                    .dateDisponibilite(LocalDate.now())
                    .culture(oignon)
                    .producteur(maraicher)
                    .build());

            produitMarcheRepository.save(ProduitMarche.builder()
                    .titre("Gombo frais tendre — Pré-récolte semaine prochaine")
                    .description("[Légumes frais] Réservez directement votre lot de gombo fraîchement cueilli pour marchés de Ziguinchor et Oussouye.")
                    .prixUnitaire(600)
                    .unite("kg")
                    .quantiteDisponible(90.0)
                    .localisation("Oussouye")
                    .telephoneContact("+221770000002")
                    .whatsappContact("+221770000002")
                    .imageUrl(gombo != null ? gombo.getImageUrl() : null)
                    .statut(StatutProduitMarche.PRECOMMANDE)
                    .dateDisponibilite(LocalDate.now().plusDays(5))
                    .culture(gombo)
                    .producteur(expert)
                    .build());

            produitMarcheRepository.save(ProduitMarche.builder()
                    .titre("Panier maraîcher mixte (Tomate, Piment, Gombo)")
                    .description("[Légumes frais] Panier familial direct producteur de 5 kg livrable sur Sédhiou et Ziguinchor.")
                    .prixUnitaire(3500)
                    .unite("panier (5 kg)")
                    .quantiteDisponible(25.0)
                    .localisation("Sédhiou")
                    .telephoneContact("+221770000001")
                    .whatsappContact("+221770000001")
                    .imageUrl(tomate != null ? tomate.getImageUrl() : null)
                    .statut(StatutProduitMarche.DISPONIBLE)
                    .dateDisponibilite(LocalDate.now())
                    .culture(tomate)
                    .producteur(maraicher)
                    .build());
        }

        // Produits complémentaires variés (Fruits, Semences, Compost bio, Matériel)
        produitMarcheRepository.save(ProduitMarche.builder()
                .titre("Mangues Kent & Boucodiékhal de Casamance")
                .description("[Fruits & Vergers] Mangues sucrées cueillies à point dans les vergers de Bignona, vendues en caisses de 15 kg.")
                .prixUnitaire(6500)
                .unite("caisse (15 kg)")
                .quantiteDisponible(40.0)
                .localisation("Bignona")
                .telephoneContact("+221770000001")
                .whatsappContact("+221770000001")
                .imageUrl("https://images.unsplash.com/photo-1553279768-865429fa0078?w=600&auto=format&fit=crop&q=80")
                .statut(StatutProduitMarche.DISPONIBLE)
                .dateDisponibilite(LocalDate.now())
                .producteur(maraicher)
                .build());

        produitMarcheRepository.save(ProduitMarche.builder()
                .titre("Semences certifiées Tomate Mongal F1 + Plants pépinière")
                .description("[Semences & Plants] Sachets scellés tolérants au flétrissement bactérien et plateaux de 100 plants prêts à repiquer.")
                .prixUnitaire(4500)
                .unite("sachet / plateau")
                .quantiteDisponible(50.0)
                .localisation("Ziguinchor")
                .telephoneContact("+221770000002")
                .whatsappContact("+221770000002")
                .imageUrl("https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=600&auto=format&fit=crop&q=80")
                .statut(StatutProduitMarche.DISPONIBLE)
                .dateDisponibilite(LocalDate.now())
                .culture(tomate)
                .producteur(expert)
                .build());

        produitMarcheRepository.save(ProduitMarche.builder()
                .titre("Compost organique mûr + Bidon de purin de neem (5L)")
                .description("[Compost & Intrants] Amendement 100 % naturel pour enrichir vos planches maraîchères et protéger contre les thrips.")
                .prixUnitaire(3000)
                .unite("sac (50 kg)")
                .quantiteDisponible(120.0)
                .localisation("Nyassia")
                .telephoneContact("+221770000002")
                .whatsappContact("+221770000002")
                .imageUrl("https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=600&auto=format&fit=crop&q=80")
                .statut(StatutProduitMarche.DISPONIBLE)
                .dateDisponibilite(LocalDate.now())
                .producteur(expert)
                .build());

        produitMarcheRepository.save(ProduitMarche.builder()
                .titre("Kit irrigation goutte-à-goutte complet (500 m²)")
                .description("[Matériel agricole] Gaines perforées, filtre, vanne et raccords pour économiser jusqu'à 50 % d'eau sur votre parcelle.")
                .prixUnitaire(45000)
                .unite("kit complet")
                .quantiteDisponible(12.0)
                .localisation("Ziguinchor")
                .telephoneContact("+221770000001")
                .whatsappContact("+221770000001")
                .imageUrl("https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?w=600&auto=format&fit=crop&q=80")
                .statut(StatutProduitMarche.DISPONIBLE)
                .dateDisponibilite(LocalDate.now())
                .producteur(maraicher)
                .build());

        backfillCulturesAndMarcheCategories();
        seedExtraForumDiscussionsIfNeeded();
    }

    private void seedExtraForumDiscussionsIfNeeded() {
        if (questionForumRepository.count() >= 4) return;
        List<CategorieForum> cats = categorieForumRepository.findAll();
        if (cats.isEmpty()) return;

        User maraicher = userRepository.findByEmail("maraicher@agrischool.sn").orElse(null);
        User expert = userRepository.findByEmail("expert@agrischool.sn").orElse(null);
        List<Culture> allCultures = cultureRepository.findAll();
        Culture piment = allCultures.stream().filter(c -> c.getNom().toLowerCase().contains("piment")).findFirst().orElse(null);
        Culture oignon = allCultures.stream().filter(c -> c.getNom().toLowerCase().contains("oignon")).findFirst().orElse(null);
        Culture gombo = allCultures.stream().filter(c -> c.getNom().toLowerCase().contains("gombo")).findFirst().orElse(null);

        CategorieForum catSante = cats.get(0);
        CategorieForum catIrrig = cats.size() > 1 ? cats.get(1) : catSante;
        CategorieForum catSemences = cats.size() > 2 ? cats.get(2) : catSante;

        if (questionForumRepository.count() < 2) {
            QuestionForum q = questionForumRepository.save(QuestionForum.builder()
                    .titre("Dosage exact du purin de neem contre les thrips du piment ?")
                    .contenu("J'ai broyé 1 kg de graines de neem à Bignona. Combien de litres d'eau faut-il ajouter avant de pulvériser le soir ?")
                    .auteur(maraicher)
                    .categorie(catSante)
                    .culture(piment)
                    .statut(StatutQuestion.RESOLUE)
                    .votes(5)
                    .vues(28)
                    .build());
            if (expert != null) {
                reponseForumRepository.save(ReponseForum.builder()
                        .contenu("Laissez macérer 1 kg de graines broyées dans 10 litres d'eau pendant 12 à 24 h, filtrez finement et ajoutez une cuillère de savon noir liquide. Pulvérisez toujours en fin d'après-midi.")
                        .auteur(expert)
                        .question(q)
                        .estMeilleureReponse(true)
                        .votes(4)
                        .build());
            }
        }

        if (questionForumRepository.count() < 3) {
            QuestionForum q = questionForumRepository.save(QuestionForum.builder()
                    .titre("Comment conserver l'oignon Violet de Galmi plus de 3 mois sans pourriture ?")
                    .contenu("Après ma récolte de mars à Nyassia, une partie des bulbes ramollit au bout de 4 semaines. Quel séchage recommandez-vous ?")
                    .auteurNom("Fatou Badji")
                    .categorie(catSemences)
                    .culture(oignon)
                    .statut(StatutQuestion.RESOLUE)
                    .votes(3)
                    .vues(19)
                    .build());
            if (expert != null) {
                reponseForumRepository.save(ReponseForum.builder()
                        .contenu("Arrêtez l'arrosage 10 jours avant arrachage, laissez sécher les bulbes 5 à 7 jours à l'ombre ventilée (curing) et stockez sur claies en bois aérées hors du sol.")
                        .auteur(expert)
                        .question(q)
                        .estMeilleureReponse(true)
                        .votes(3)
                        .build());
            }
        }

        if (questionForumRepository.count() < 4) {
            questionForumRepository.save(QuestionForum.builder()
                    .titre("Fréquence d'arrosage goutte-à-goutte pour le gombo en saison sèche ?")
                    .contenu("Je viens d'installer un kit de 500 m² à Oussouye. Faut-il arroser 20 minutes matin et soir ou une seule fois le matin ?")
                    .auteurNom("Ibrahima Coly")
                    .categorie(catIrrig)
                    .culture(gombo)
                    .statut(StatutQuestion.OUVERTE)
                    .votes(2)
                    .vues(11)
                    .build());
        }
    }

    private void backfillCulturesAndMarcheCategories() {
        for (Culture c : cultureRepository.findAll()) {
            if (c.getRendementHaKg() != null && c.getCycleJours() != null && c.getPeriodeIdeale() != null) {
                continue;
            }
            String lower = c.getNom().toLowerCase();
            if (lower.contains("tomate")) {
                c.setCycleJours("85 – 100 j");
                c.setRendementHaKg(25000);
                c.setPeriodeIdeale("Nov – Avr");
            } else if (lower.contains("piment")) {
                c.setCycleJours("90 – 120 j");
                c.setRendementHaKg(12000);
                c.setPeriodeIdeale("Oct – Mai");
            } else if (lower.contains("oignon")) {
                c.setCycleJours("110 – 130 j");
                c.setRendementHaKg(28000);
                c.setPeriodeIdeale("Nov – Mar");
            } else if (lower.contains("gombo")) {
                c.setCycleJours("55 – 70 j");
                c.setRendementHaKg(10000);
                c.setPeriodeIdeale("Toute l’année");
            } else {
                c.setCycleJours("75 – 95 j");
                c.setRendementHaKg(15000);
                c.setPeriodeIdeale("Contre-saison");
            }
            cultureRepository.save(c);
        }

        for (ProduitMarche p : produitMarcheRepository.findAll()) {
            CategorieMarche expected = sn.casaagrischool.api.service.MarcheService.inferCategorie(p.getTitre(), p.getDescription());
            if (p.getCategorie() == null || (p.getCategorie() == CategorieMarche.LEGUMES && expected != CategorieMarche.LEGUMES)) {
                p.setCategorie(expected);
                produitMarcheRepository.save(p);
            }
        }

        // Garantir que chaque leçon existante possède un lien tutoriel vidéo YouTube en BDD
        for (Lecon l : leconRepository.findAll()) {
            if (l.getTutorielVideoUrl() != null && !l.getTutorielVideoUrl().isBlank()) {
                continue;
            }
            String formTitle = (l.getModule() != null && l.getModule().getFormation() != null)
                    ? l.getModule().getFormation().getTitre().toLowerCase()
                    : "";
            String videoUrl;
            if (formTitle.contains("piment")) {
                videoUrl = "https://www.youtube.com/watch?v=fGMA7ysURQI";
            } else if (formTitle.contains("oignon")) {
                videoUrl = "https://www.youtube.com/watch?v=p1Kj9zPIM3k";
            } else if (formTitle.contains("irrigation")) {
                videoUrl = "https://www.youtube.com/watch?v=JdfawADJGes";
            } else if (formTitle.contains("gombo")) {
                videoUrl = "https://www.youtube.com/watch?v=JnnhIvj_Wso";
            } else if (formTitle.contains("compost")) {
                videoUrl = "https://www.youtube.com/watch?v=fGMA7ysURQI";
            } else {
                videoUrl = (l.getOrdre() != null && l.getOrdre() > 1)
                        ? "https://www.youtube.com/watch?v=JnnhIvj_Wso"
                        : "https://www.youtube.com/watch?v=ipmAQ6jK0Tc";
            }
            l.setTutorielVideoUrl(videoUrl);
            leconRepository.save(l);
        }
    }
}