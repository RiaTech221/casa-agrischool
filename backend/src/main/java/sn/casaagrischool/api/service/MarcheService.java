package sn.casaagrischool.api.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sn.casaagrischool.api.dto.CategorieMarcheCountDto;
import sn.casaagrischool.api.dto.DeblocageContactResponse;
import sn.casaagrischool.api.dto.ProduitMarcheCreateDto;
import sn.casaagrischool.api.dto.ProduitMarcheDto;
import sn.casaagrischool.api.entity.Culture;
import sn.casaagrischool.api.entity.DeblocageContactMarche;
import sn.casaagrischool.api.entity.ProduitMarche;
import sn.casaagrischool.api.entity.Role;
import sn.casaagrischool.api.entity.User;
import sn.casaagrischool.api.entity.enums.CategorieMarche;
import sn.casaagrischool.api.entity.enums.ERole;
import sn.casaagrischool.api.entity.enums.StatutProduitMarche;
import sn.casaagrischool.api.entity.enums.StatutProgression;
import sn.casaagrischool.api.exception.ResourceNotFoundException;
import sn.casaagrischool.api.repository.*;
import sn.casaagrischool.api.security.jwt.JwtUtils;
import sn.casaagrischool.api.security.services.UserDetailsImpl;
import sn.casaagrischool.api.util.PhoneUtils;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MarcheService {

    private final ProduitMarcheRepository produitMarcheRepository;
    private final CultureRepository cultureRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final ProgressionFormationRepository progressionFormationRepository;
    private final DeblocageContactMarcheRepository deblocageRepository;
    private final PaiementService paiementService;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;

    @Value("${app.marche.commission-taux:0.10}")
    private double commissionTaux;

    @Value("${app.marche.commission-min-fcfa:100}")
    private int commissionMinFcfa;

    @Value("${app.marche.commission-arrondi-fcfa:50}")
    private int commissionArrondiFcfa;

    @Transactional(readOnly = true)
    public List<ProduitMarcheDto> listProduits(
            Long cultureId,
            CategorieMarche categorie,
            String localisation,
            StatutProduitMarche statut,
            String q,
            UserDetailsImpl currentUser) {

        String locFilter = localisation != null ? localisation.trim().toLowerCase(Locale.ROOT) : "";
        String qFilter = q != null ? q.trim().toLowerCase(Locale.ROOT) : "";

        Set<Long> unlockedIds = getUnlockedProductIds(currentUser);
        boolean isAdmin = isAdmin(currentUser);
        Long currentUserId = currentUser != null ? currentUser.getId() : null;

        return produitMarcheRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(p -> cultureId == null || (p.getCulture() != null && p.getCulture().getId().equals(cultureId)))
                .filter(p -> categorie == null || p.getCategorie() == categorie)
                .filter(p -> statut == null || p.getStatut() == statut)
                .filter(p -> locFilter.isEmpty() || (p.getLocalisation() != null && p.getLocalisation().toLowerCase(Locale.ROOT).contains(locFilter)))
                .filter(p -> qFilter.isEmpty()
                        || (p.getTitre() != null && p.getTitre().toLowerCase(Locale.ROOT).contains(qFilter))
                        || (p.getDescription() != null && p.getDescription().toLowerCase(Locale.ROOT).contains(qFilter))
                        || (p.getLocalisation() != null && p.getLocalisation().toLowerCase(Locale.ROOT).contains(qFilter))
                        || (p.getCulture() != null && p.getCulture().getNom().toLowerCase(Locale.ROOT).contains(qFilter)))
                .map(p -> toDto(p, canSeeContact(p, currentUserId, isAdmin, unlockedIds)))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<CategorieMarcheCountDto> listCategories() {
        List<ProduitMarche> all = produitMarcheRepository.findAll();
        Map<CategorieMarche, Long> counts = all.stream()
                .collect(Collectors.groupingBy(
                        p -> p.getCategorie() != null ? p.getCategorie() : CategorieMarche.LEGUMES,
                        Collectors.counting()
                ));

        List<CategorieMarcheCountDto> result = new ArrayList<>();
        result.add(CategorieMarcheCountDto.builder()
                .id("TOUT")
                .label("Tout le marché")
                .count(all.size())
                .build());

        for (CategorieMarche cat : CategorieMarche.values()) {
            result.add(CategorieMarcheCountDto.builder()
                    .id(cat.name())
                    .label(cat.getLabel())
                    .count(counts.getOrDefault(cat, 0L))
                    .build());
        }
        return result;
    }

    @Transactional(readOnly = true)
    public ProduitMarcheDto getProduitById(Long id, UserDetailsImpl currentUser) {
        ProduitMarche produit = produitMarcheRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produit introuvable avec l'ID: " + id));
        Set<Long> unlockedIds = getUnlockedProductIds(currentUser);
        boolean unlocked = canSeeContact(produit, currentUser != null ? currentUser.getId() : null, isAdmin(currentUser), unlockedIds);
        return toDto(produit, unlocked);
    }

    @Transactional(readOnly = true)
    public List<ProduitMarcheDto> getMesProduits(UserDetailsImpl userDetails) {
        return produitMarcheRepository.findByProducteurIdOrderByCreatedAtDesc(userDetails.getId())
                .stream()
                .map(p -> toDto(p, true))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProduitMarcheDto> getMesContactsDebloques(UserDetailsImpl userDetails) {
        return deblocageRepository.findByAcheteurId(userDetails.getId()).stream()
                .map(d -> toDto(d.getProduit(), true))
                .collect(Collectors.toList());
    }

    @Transactional
    public DeblocageContactResponse debloquerContact(
            Long produitId,
            String moyenPaiement,
            String telephonePaiement,
            String prenomInvite,
            String nomInvite,
            String emailInvite,
            UserDetailsImpl userDetails) {

        ProduitMarche produit = produitMarcheRepository.findById(produitId)
                .orElseThrow(() -> new ResourceNotFoundException("Produit introuvable avec l'ID: " + produitId));

        User acheteur;
        boolean compteCreeAuto = false;
        String generatedToken = null;

        if (userDetails != null) {
            acheteur = userRepository.findById(userDetails.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));
        } else {
            if (telephonePaiement == null || telephonePaiement.isBlank()) {
                throw new IllegalArgumentException("Veuillez indiquer votre numéro Wave ou Orange Money.");
            }
            String normalizedPhone = PhoneUtils.normalize(telephonePaiement);
            String cleanEmail = (emailInvite != null && !emailInvite.isBlank())
                    ? emailInvite.trim().toLowerCase(Locale.ROOT)
                    : null;

            Optional<User> existing = Optional.empty();
            if (cleanEmail != null) {
                existing = userRepository.findByEmail(cleanEmail);
            }
            if (existing.isEmpty()) {
                existing = userRepository.findByTelephone(normalizedPhone);
            }

            if (existing.isPresent()) {
                acheteur = existing.get();
            } else {
                String digitsOnly = normalizedPhone.replaceAll("[^0-9]", "");
                String fallbackEmail = cleanEmail != null
                        ? cleanEmail
                        : "acheteur." + (digitsOnly.isEmpty() ? UUID.randomUUID().toString().substring(0, 8) : digitsOnly)
                                + "@casa-agrischool.sn";
                if (userRepository.existsByEmail(fallbackEmail)) {
                    fallbackEmail = "acheteur." + UUID.randomUUID().toString().substring(0, 8) + "@casa-agrischool.sn";
                }

                Role roleMaraicher = roleRepository.findByNom(ERole.ROLE_MARAICHER)
                        .orElseThrow(() -> new RuntimeException("Rôle ROLE_MARAICHER introuvable"));

                String prenom = (prenomInvite != null && !prenomInvite.isBlank()) ? prenomInvite.trim() : "Client";
                String nom = (nomInvite != null && !nomInvite.isBlank()) ? nomInvite.trim() : "Marché";

                acheteur = User.builder()
                        .prenom(prenom)
                        .nom(nom)
                        .email(fallbackEmail)
                        .telephone(normalizedPhone)
                        .localisation("Casamance")
                        .motDePasse(passwordEncoder.encode("Casa@" + UUID.randomUUID().toString().substring(0, 10)))
                        .points(0)
                        .roles(new HashSet<>(Set.of(roleMaraicher)))
                        .build();
                acheteur = userRepository.save(acheteur);
                compteCreeAuto = true;
            }

            String subject = (acheteur.getEmail() != null && !acheteur.getEmail().isBlank())
                    ? acheteur.getEmail()
                    : acheteur.getTelephone();
            generatedToken = jwtUtils.generateTokenFromUsername(subject, acheteur.getId());
        }

        boolean alreadyUnlocked = (userDetails != null && isAdmin(userDetails))
                || produit.getProducteur().getId().equals(acheteur.getId())
                || deblocageRepository.existsByAcheteurIdAndProduitId(acheteur.getId(), produit.getId());

        if (!alreadyUnlocked) {
            int prix = paiementService.getContactUnlockPriceFcfa();
            PaiementService.PaymentResult payment = paiementService.processPayment(
                    moyenPaiement,
                    prix,
                    telephonePaiement != null && !telephonePaiement.isBlank() ? telephonePaiement : acheteur.getTelephone(),
                    "Déblocage contact Marché #" + produit.getId()
            );

            DeblocageContactMarche deblocage = DeblocageContactMarche.builder()
                    .acheteur(acheteur)
                    .produit(produit)
                    .montantFcfa(payment.getMontantFcfa())
                    .moyenPaiement(payment.getProvider())
                    .telephonePaiement(telephonePaiement != null && !telephonePaiement.isBlank() ? telephonePaiement.trim() : acheteur.getTelephone())
                    .referencePaiement(payment.getReference())
                    .statutPaiement(payment.getStatut())
                    .build();
            deblocageRepository.save(deblocage);

            produit.setNbContacts((produit.getNbContacts() != null ? produit.getNbContacts() : 0) + 1);
            produitMarcheRepository.save(produit);
        }

        List<String> roleNames = acheteur.getRoles().stream()
                .map(r -> r.getNom().name())
                .collect(Collectors.toList());

        return DeblocageContactResponse.builder()
                .produit(toDto(produit, true))
                .compteCreeAuto(compteCreeAuto)
                .token(generatedToken)
                .userId(acheteur.getId())
                .prenom(acheteur.getPrenom())
                .nom(acheteur.getNom())
                .email(acheteur.getEmail())
                .telephone(acheteur.getTelephone())
                .roles(roleNames)
                .build();
    }

    @Transactional
    public ProduitMarcheDto createProduit(ProduitMarcheCreateDto dto, UserDetailsImpl userDetails) {
        User producteur = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));

        Culture culture = null;
        if (dto.getCultureId() != null) {
            culture = cultureRepository.findById(dto.getCultureId())
                    .orElseThrow(() -> new ResourceNotFoundException("Culture introuvable"));
        }

        String tel = (dto.getTelephoneContact() != null && !dto.getTelephoneContact().isBlank())
                ? dto.getTelephoneContact().trim()
                : producteur.getTelephone();
        String wa = (dto.getWhatsappContact() != null && !dto.getWhatsappContact().isBlank())
                ? dto.getWhatsappContact().trim()
                : tel;
        String img = (dto.getImageUrl() != null && !dto.getImageUrl().isBlank())
                ? dto.getImageUrl().trim()
                : (culture != null ? culture.getImageUrl() : null);

        ProduitMarche produit = ProduitMarche.builder()
                .titre(dto.getTitre().trim())
                .description(dto.getDescription() != null ? dto.getDescription().trim() : null)
                .prixUnitaire(dto.getPrixUnitaire())
                .unite(dto.getUnite().trim())
                .quantiteDisponible(dto.getQuantiteDisponible())
                .localisation(dto.getLocalisation().trim())
                .telephoneContact(tel)
                .whatsappContact(wa)
                .imageUrl(img)
                .categorie(dto.getCategorie() != null ? dto.getCategorie() : inferCategorie(dto.getTitre(), dto.getDescription()))
                .statut(dto.getStatut() != null ? dto.getStatut() : StatutProduitMarche.DISPONIBLE)
                .dateDisponibilite(dto.getDateDisponibilite() != null ? dto.getDateDisponibilite() : LocalDate.now())
                .nbContacts(0)
                .culture(culture)
                .producteur(producteur)
                .build();

        return toDto(produitMarcheRepository.save(produit), true);
    }

    @Transactional
    public ProduitMarcheDto updateProduit(Long id, ProduitMarcheCreateDto dto, UserDetailsImpl userDetails) {
        ProduitMarche produit = produitMarcheRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produit introuvable avec l'ID: " + id));

        if (!isAdmin(userDetails) && !produit.getProducteur().getId().equals(userDetails.getId())) {
            throw new AccessDeniedException("Vous ne pouvez modifier que vos propres offres");
        }

        if (dto.getCultureId() != null) {
            Culture culture = cultureRepository.findById(dto.getCultureId())
                    .orElseThrow(() -> new ResourceNotFoundException("Culture introuvable"));
            produit.setCulture(culture);
        }

        produit.setTitre(dto.getTitre().trim());
        produit.setDescription(dto.getDescription() != null ? dto.getDescription().trim() : null);
        produit.setPrixUnitaire(dto.getPrixUnitaire());
        produit.setUnite(dto.getUnite().trim());
        produit.setQuantiteDisponible(dto.getQuantiteDisponible());
        produit.setLocalisation(dto.getLocalisation().trim());
        if (dto.getCategorie() != null) {
            produit.setCategorie(dto.getCategorie());
        }
        if (dto.getTelephoneContact() != null && !dto.getTelephoneContact().isBlank()) {
            produit.setTelephoneContact(dto.getTelephoneContact().trim());
        }
        if (dto.getWhatsappContact() != null && !dto.getWhatsappContact().isBlank()) {
            produit.setWhatsappContact(dto.getWhatsappContact().trim());
        }
        if (dto.getImageUrl() != null && !dto.getImageUrl().isBlank()) {
            produit.setImageUrl(dto.getImageUrl().trim());
        }
        if (dto.getStatut() != null) {
            produit.setStatut(dto.getStatut());
        }
        if (dto.getDateDisponibilite() != null) {
            produit.setDateDisponibilite(dto.getDateDisponibilite());
        }

        return toDto(produitMarcheRepository.save(produit), true);
    }

    @Transactional
    public void deleteProduit(Long id, UserDetailsImpl userDetails) {
        ProduitMarche produit = produitMarcheRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produit introuvable avec l'ID: " + id));

        if (!isAdmin(userDetails) && !produit.getProducteur().getId().equals(userDetails.getId())) {
            throw new AccessDeniedException("Vous ne pouvez supprimer que vos propres offres");
        }

        produitMarcheRepository.delete(produit);
    }

    @Transactional
    public ProduitMarcheDto registerContact(Long id, UserDetailsImpl currentUser) {
        ProduitMarche produit = produitMarcheRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produit introuvable avec l'ID: " + id));
        produit.setNbContacts((produit.getNbContacts() != null ? produit.getNbContacts() : 0) + 1);
        Set<Long> unlockedIds = getUnlockedProductIds(currentUser);
        boolean unlocked = canSeeContact(produit, currentUser != null ? currentUser.getId() : null, isAdmin(currentUser), unlockedIds);
        return toDto(produitMarcheRepository.save(produit), unlocked);
    }

    public static CategorieMarche inferCategorie(String titre, String description) {
        String text = ((titre != null ? titre : "") + " " + (description != null ? description : "")).toLowerCase(Locale.ROOT);
        if (text.contains("kit") || text.contains("irrigation") || text.contains("matériel") || text.contains("goutte")) {
            return CategorieMarche.MATERIEL;
        }
        if (text.contains("compost") || text.contains("neem") || text.contains("purin") || text.contains("intrant")) {
            return CategorieMarche.INTRANTS;
        }
        if (text.contains("semence") || text.contains("plant") || text.contains("pépinière")) {
            return CategorieMarche.SEMENCES;
        }
        if (text.contains("mangue") || text.contains("fruit") || text.contains("verger") || text.contains("cajou")) {
            return CategorieMarche.FRUITS;
        }
        if (text.contains("piment") || text.contains("épice")) {
            return CategorieMarche.PIMENTS;
        }
        return CategorieMarche.LEGUMES;
    }

    private Set<Long> getUnlockedProductIds(UserDetailsImpl currentUser) {
        if (currentUser == null) return Collections.emptySet();
        return deblocageRepository.findByAcheteurId(currentUser.getId()).stream()
                .map(d -> d.getProduit().getId())
                .collect(Collectors.toSet());
    }

    private boolean isAdmin(UserDetailsImpl userDetails) {
        return userDetails != null && userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }

    private boolean canSeeContact(ProduitMarche p, Long currentUserId, boolean isAdmin, Set<Long> unlockedIds) {
        if (isAdmin) return true;
        if (currentUserId != null && p.getProducteur().getId().equals(currentUserId)) return true;
        return unlockedIds.contains(p.getId());
    }

    private String maskPhone(String phone) {
        if (phone == null || phone.length() < 6) return "+221 77 *** ** **";
        return phone.substring(0, Math.min(6, phone.length())) + " *** ** **";
    }

    private int calculerCommissionFcfa(Integer prixProducteur) {
        if (prixProducteur == null || prixProducteur <= 0) return 0;
        int arrondi = Math.max(1, commissionArrondiFcfa);
        int raw = (int) Math.round(prixProducteur * commissionTaux);
        int rounded = ((raw + (arrondi / 2)) / arrondi) * arrondi;
        return Math.max(commissionMinFcfa, rounded);
    }

    private ProduitMarcheDto toDto(ProduitMarche p, boolean contactDebloque) {
        User prod = p.getProducteur();
        boolean isVerifiedExpert = prod.getProfilExpert() != null && prod.getProfilExpert().isEstVerifie();
        boolean hasCompletedFormation = progressionFormationRepository.findByUserId(prod.getId())
                .stream()
                .anyMatch(pr -> pr.getStatut() == StatutProgression.TERMINEE);

        CategorieMarche cat = p.getCategorie() != null ? p.getCategorie() : CategorieMarche.LEGUMES;
        int prixProd = p.getPrixUnitaire() != null ? p.getPrixUnitaire() : 0;
        int commission = calculerCommissionFcfa(prixProd);
        int prixVitrine = prixProd + commission;

        return ProduitMarcheDto.builder()
                .id(p.getId())
                .titre(p.getTitre())
                .description(p.getDescription())
                .prixUnitaire(prixVitrine)
                .prixProducteur(prixProd)
                .commissionPlateformeFcfa(commission)
                .tauxCommissionPourcent((int) Math.round(commissionTaux * 100))
                .unite(p.getUnite())
                .quantiteDisponible(p.getQuantiteDisponible())
                .localisation(p.getLocalisation())
                .telephoneContact(contactDebloque ? p.getTelephoneContact() : maskPhone(p.getTelephoneContact()))
                .whatsappContact(contactDebloque ? p.getWhatsappContact() : null)
                .contactDebloque(contactDebloque)
                .prixDeblocageContactFcfa(paiementService.getContactUnlockPriceFcfa())
                .categorie(cat)
                .categorieLabel(cat.getLabel())
                .imageUrl(p.getImageUrl())
                .statut(p.getStatut())
                .dateDisponibilite(p.getDateDisponibilite())
                .nbContacts(p.getNbContacts())
                .culture(p.getCulture())
                .producteurId(prod.getId())
                .producteurNom(prod.getPrenom() + " " + prod.getNom())
                .producteurForme(isVerifiedExpert || hasCompletedFormation || (prod.getPoints() != null && prod.getPoints() >= 100))
                .createdAt(p.getCreatedAt())
                .build();
    }
}
