package sn.casaagrischool.api.service;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sn.casaagrischool.api.dto.ProduitMarcheCreateDto;
import sn.casaagrischool.api.dto.ProduitMarcheDto;
import sn.casaagrischool.api.entity.Culture;
import sn.casaagrischool.api.entity.ProduitMarche;
import sn.casaagrischool.api.entity.User;
import sn.casaagrischool.api.entity.enums.StatutProduitMarche;
import sn.casaagrischool.api.entity.enums.StatutProgression;
import sn.casaagrischool.api.exception.ResourceNotFoundException;
import sn.casaagrischool.api.repository.CultureRepository;
import sn.casaagrischool.api.repository.ProduitMarcheRepository;
import sn.casaagrischool.api.repository.ProgressionFormationRepository;
import sn.casaagrischool.api.repository.UserRepository;
import sn.casaagrischool.api.security.services.UserDetailsImpl;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MarcheService {

    private final ProduitMarcheRepository produitMarcheRepository;
    private final CultureRepository cultureRepository;
    private final UserRepository userRepository;
    private final ProgressionFormationRepository progressionFormationRepository;

    @Transactional(readOnly = true)
    public List<ProduitMarcheDto> listProduits(Long cultureId, String localisation, StatutProduitMarche statut, String q) {
        String locFilter = localisation != null ? localisation.trim().toLowerCase(Locale.ROOT) : "";
        String qFilter = q != null ? q.trim().toLowerCase(Locale.ROOT) : "";

        return produitMarcheRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(p -> cultureId == null || (p.getCulture() != null && p.getCulture().getId().equals(cultureId)))
                .filter(p -> statut == null || p.getStatut() == statut)
                .filter(p -> locFilter.isEmpty() || (p.getLocalisation() != null && p.getLocalisation().toLowerCase(Locale.ROOT).contains(locFilter)))
                .filter(p -> qFilter.isEmpty()
                        || (p.getTitre() != null && p.getTitre().toLowerCase(Locale.ROOT).contains(qFilter))
                        || (p.getDescription() != null && p.getDescription().toLowerCase(Locale.ROOT).contains(qFilter))
                        || (p.getLocalisation() != null && p.getLocalisation().toLowerCase(Locale.ROOT).contains(qFilter))
                        || (p.getCulture() != null && p.getCulture().getNom().toLowerCase(Locale.ROOT).contains(qFilter)))
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProduitMarcheDto getProduitById(Long id) {
        ProduitMarche produit = produitMarcheRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produit introuvable avec l'ID: " + id));
        return toDto(produit);
    }

    @Transactional(readOnly = true)
    public List<ProduitMarcheDto> getMesProduits(UserDetailsImpl userDetails) {
        return produitMarcheRepository.findByProducteurIdOrderByCreatedAtDesc(userDetails.getId())
                .stream()
                .map(this::toDto)
                .collect(Collectors.toList());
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
                .statut(dto.getStatut() != null ? dto.getStatut() : StatutProduitMarche.DISPONIBLE)
                .dateDisponibilite(dto.getDateDisponibilite() != null ? dto.getDateDisponibilite() : LocalDate.now())
                .nbContacts(0)
                .culture(culture)
                .producteur(producteur)
                .build();

        return toDto(produitMarcheRepository.save(produit));
    }

    @Transactional
    public ProduitMarcheDto updateProduit(Long id, ProduitMarcheCreateDto dto, UserDetailsImpl userDetails) {
        ProduitMarche produit = produitMarcheRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produit introuvable avec l'ID: " + id));

        boolean isAdmin = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        if (!isAdmin && !produit.getProducteur().getId().equals(userDetails.getId())) {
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

        return toDto(produitMarcheRepository.save(produit));
    }

    @Transactional
    public void deleteProduit(Long id, UserDetailsImpl userDetails) {
        ProduitMarche produit = produitMarcheRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produit introuvable avec l'ID: " + id));

        boolean isAdmin = userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        if (!isAdmin && !produit.getProducteur().getId().equals(userDetails.getId())) {
            throw new AccessDeniedException("Vous ne pouvez supprimer que vos propres offres");
        }

        produitMarcheRepository.delete(produit);
    }

    @Transactional
    public ProduitMarcheDto registerContact(Long id) {
        ProduitMarche produit = produitMarcheRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produit introuvable avec l'ID: " + id));
        produit.setNbContacts((produit.getNbContacts() != null ? produit.getNbContacts() : 0) + 1);
        return toDto(produitMarcheRepository.save(produit));
    }

    private ProduitMarcheDto toDto(ProduitMarche p) {
        User prod = p.getProducteur();
        boolean isVerifiedExpert = prod.getProfilExpert() != null && prod.getProfilExpert().isEstVerifie();
        boolean hasCompletedFormation = progressionFormationRepository.findByUserId(prod.getId())
                .stream()
                .anyMatch(pr -> pr.getStatut() == StatutProgression.TERMINEE);

        return ProduitMarcheDto.builder()
                .id(p.getId())
                .titre(p.getTitre())
                .description(p.getDescription())
                .prixUnitaire(p.getPrixUnitaire())
                .unite(p.getUnite())
                .quantiteDisponible(p.getQuantiteDisponible())
                .localisation(p.getLocalisation())
                .telephoneContact(p.getTelephoneContact())
                .whatsappContact(p.getWhatsappContact())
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
