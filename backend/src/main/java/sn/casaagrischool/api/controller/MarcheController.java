package sn.casaagrischool.api.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import sn.casaagrischool.api.dto.CategorieMarcheCountDto;
import sn.casaagrischool.api.dto.DeblocageContactResponse;
import sn.casaagrischool.api.dto.MessageResponse;
import sn.casaagrischool.api.dto.ProduitMarcheCreateDto;
import sn.casaagrischool.api.dto.ProduitMarcheDto;
import sn.casaagrischool.api.entity.enums.CategorieMarche;
import sn.casaagrischool.api.entity.enums.StatutProduitMarche;
import sn.casaagrischool.api.security.services.UserDetailsImpl;
import sn.casaagrischool.api.service.MarcheService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/marche")
@RequiredArgsConstructor
@Tag(name = "Marché Local", description = "Vitrine commerciale et mise en relation sécurisée producteurs ↔ consommateurs")
public class MarcheController {

    private final MarcheService marcheService;

    @GetMapping
    @Operation(summary = "Lister les produits disponibles sur le marché local (filtres dynamiques BDD)")
    public ResponseEntity<List<ProduitMarcheDto>> listProduits(
            @RequestParam(required = false) Long cultureId,
            @RequestParam(required = false) CategorieMarche categorie,
            @RequestParam(required = false) String localisation,
            @RequestParam(required = false) StatutProduitMarche statut,
            @RequestParam(required = false) String q,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(marcheService.listProduits(cultureId, categorie, localisation, statut, q, userDetails));
    }

    @GetMapping("/categories")
    @Operation(summary = "Lister dynamiquement les rayons du marché avec le nombre de produits")
    public ResponseEntity<List<CategorieMarcheCountDto>> listCategories() {
        return ResponseEntity.ok(marcheService.listCategories());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Détail d'un produit du marché local")
    public ResponseEntity<ProduitMarcheDto> getProduitById(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(marcheService.getProduitById(id, userDetails));
    }

    @PostMapping("/{id}/debloquer-contact")
    @Operation(summary = "Débloquer à vie le numéro & WhatsApp du commerçant (500 FCFA — connecté ou invité avec création automatique de compte)")
    public ResponseEntity<DeblocageContactResponse> debloquerContact(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        String moyenPaiement = body != null ? body.get("moyenPaiement") : "Wave Sénégal";
        String telephonePaiement = body != null ? body.get("telephonePaiement") : null;
        String prenom = body != null ? body.get("prenom") : null;
        String nom = body != null ? body.get("nom") : null;
        String email = body != null ? body.get("email") : null;
        return ResponseEntity.ok(
                marcheService.debloquerContact(id, moyenPaiement, telephonePaiement, prenom, nom, email, userDetails)
        );
    }

    @GetMapping("/mes-contacts")
    @Operation(summary = "Lister les contacts de commerçants déjà débloqués par l'utilisateur")
    public ResponseEntity<List<ProduitMarcheDto>> getMesContactsDebloques(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(marcheService.getMesContactsDebloques(userDetails));
    }

    @PostMapping("/{id}/contact")
    @Operation(summary = "Enregistrer un clic de contact direct avec le producteur")
    public ResponseEntity<ProduitMarcheDto> registerContact(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(marcheService.registerContact(id, userDetails));
    }

    @GetMapping("/mes-produits")
    @Operation(summary = "Lister les offres publiées par le producteur connecté")
    public ResponseEntity<List<ProduitMarcheDto>> getMesProduits(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(marcheService.getMesProduits(userDetails));
    }

    @PostMapping
    @Operation(summary = "Publier un produit sur le marché local")
    public ResponseEntity<ProduitMarcheDto> createProduit(
            @Valid @RequestBody ProduitMarcheCreateDto dto,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(marcheService.createProduit(dto, userDetails));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier une offre publiée")
    public ResponseEntity<ProduitMarcheDto> updateProduit(
            @PathVariable Long id,
            @Valid @RequestBody ProduitMarcheCreateDto dto,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(marcheService.updateProduit(id, dto, userDetails));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Supprimer une offre publiée")
    public ResponseEntity<MessageResponse> deleteProduit(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        marcheService.deleteProduit(id, userDetails);
        return ResponseEntity.ok(new MessageResponse("Offre supprimée du marché local"));
    }
}
