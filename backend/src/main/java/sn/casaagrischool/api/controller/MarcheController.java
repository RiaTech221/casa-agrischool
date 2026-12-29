package sn.casaagrischool.api.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import sn.casaagrischool.api.dto.MessageResponse;
import sn.casaagrischool.api.dto.ProduitMarcheCreateDto;
import sn.casaagrischool.api.dto.ProduitMarcheDto;
import sn.casaagrischool.api.entity.enums.StatutProduitMarche;
import sn.casaagrischool.api.security.services.UserDetailsImpl;
import sn.casaagrischool.api.service.MarcheService;

import java.util.List;

@RestController
@RequestMapping("/api/marche")
@RequiredArgsConstructor
@Tag(name = "Marché Local", description = "Vitrine commerciale et mise en relation directe producteurs ↔ consommateurs")
public class MarcheController {

    private final MarcheService marcheService;

    @GetMapping
    @Operation(summary = "Lister les produits maraîchers disponibles sur le marché local")
    public ResponseEntity<List<ProduitMarcheDto>> listProduits(
            @RequestParam(required = false) Long cultureId,
            @RequestParam(required = false) String localisation,
            @RequestParam(required = false) StatutProduitMarche statut,
            @RequestParam(required = false) String q) {
        return ResponseEntity.ok(marcheService.listProduits(cultureId, localisation, statut, q));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Détail d'un produit du marché local")
    public ResponseEntity<ProduitMarcheDto> getProduitById(@PathVariable Long id) {
        return ResponseEntity.ok(marcheService.getProduitById(id));
    }

    @PostMapping("/{id}/contact")
    @Operation(summary = "Enregistrer une mise en relation directe avec le producteur")
    public ResponseEntity<ProduitMarcheDto> registerContact(@PathVariable Long id) {
        return ResponseEntity.ok(marcheService.registerContact(id));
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
