package sn.casaagrischool.api.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import sn.casaagrischool.api.dto.MessageResponse;
import sn.casaagrischool.api.entity.Formation;
import sn.casaagrischool.api.entity.Lecon;
import sn.casaagrischool.api.entity.ProgressionFormation;
import sn.casaagrischool.api.security.services.UserDetailsImpl;
import sn.casaagrischool.api.service.FormationService;

import java.util.List;

@RestController
@RequestMapping("/api/formations")
@RequiredArgsConstructor
@Tag(name = "Formations", description = "Catalogue des cours, modules, leçons et progression")
public class FormationController {

    private final FormationService formationService;

    @GetMapping
    @Operation(summary = "Lister les formations publiées (filtrable par culture)")
    public ResponseEntity<List<Formation>> getAllFormations(@RequestParam(required = false) Long cultureId) {
        return ResponseEntity.ok(formationService.getAllPublishedFormations(cultureId));
    }

    @GetMapping("/mes-cours")
    @Operation(summary = "Lister uniquement les cours où l'utilisateur connecté est inscrit")
    public ResponseEntity<List<Formation>> getMesCoursInscrits(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(formationService.getMesCoursInscrits(userDetails));
    }

    @PostMapping("/{ref}/inscrire")
    @Operation(summary = "S'inscrire à une formation (démarre le délai d'accès gratuit)")
    public ResponseEntity<sn.casaagrischool.api.dto.ProgressionFormationDto> inscrireFormation(
            @PathVariable String ref,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        Formation f = formationService.getFormationByRef(ref);
        return ResponseEntity.ok(formationService.inscrireFormation(f.getId(), userDetails));
    }

    @PostMapping("/{ref}/debloquer")
    @Operation(summary = "Activer le Pass Accès Libre payant (Wave / Orange Money) pour débloquer toutes les leçons sans contrainte")
    public ResponseEntity<sn.casaagrischool.api.dto.ProgressionFormationDto> debloquerFormation(
            @PathVariable String ref,
            @RequestBody(required = false) java.util.Map<String, String> payload,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        Formation f = formationService.getFormationByRef(ref);
        String moyen = payload != null ? payload.get("moyenPaiement") : "Wave Sénégal";
        return ResponseEntity.ok(formationService.debloquerAccesPayant(f.getId(), moyen, userDetails));
    }

    @PostMapping("/lecons/{leconId}/terminer-lecture")
    @Operation(summary = "Valider la fin de la lecture du cours pour débloquer automatiquement le quiz")
    public ResponseEntity<MessageResponse> terminerLectureLecon(
            @PathVariable Long leconId,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(formationService.terminerLectureLecon(leconId, userDetails));
    }

    @GetMapping("/{ref}")
    @Operation(summary = "Obtenir les détails complets d'une formation par son code public")
    public ResponseEntity<Formation> getFormationById(@PathVariable String ref) {
        return ResponseEntity.ok(formationService.getFormationByRef(ref));
    }

    @GetMapping("/{ref}/progression")
    @Operation(summary = "Obtenir la progression de l'utilisateur connecté sur la formation")
    public ResponseEntity<sn.casaagrischool.api.dto.ProgressionFormationDto> getProgression(
            @PathVariable String ref,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        Formation f = formationService.getFormationByRef(ref);
        return ResponseEntity.ok(formationService.getProgression(f.getId(), userDetails));
    }

    @PostMapping("/lecons/{leconId}/complete")
    @Operation(summary = "Marquer une leçon comme terminée et cumuler des points")
    public ResponseEntity<MessageResponse> completeLecon(
            @PathVariable Long leconId,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(formationService.completeLecon(leconId, userDetails));
    }

    // --- Administration (CRUD) ---

    @PostMapping
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN') or hasRole('EXPERT')")
    @Operation(summary = "Créer une nouvelle formation (Admin / Expert)")
    public ResponseEntity<Formation> createFormation(
            @jakarta.validation.Valid @RequestBody sn.casaagrischool.api.dto.FormationCreateDto dto,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(formationService.createFormation(dto, userDetails));
    }

    @PutMapping("/{id}")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Admin : Modifier une formation existante")
    public ResponseEntity<Formation> updateFormation(@PathVariable Long id, @RequestBody Formation formation) {
        return ResponseEntity.ok(formationService.updateFormation(id, formation));
    }

    @DeleteMapping("/{id}")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Admin : Supprimer une formation")
    public ResponseEntity<MessageResponse> deleteFormation(@PathVariable Long id) {
        formationService.deleteFormation(id);
        return ResponseEntity.ok(new MessageResponse("Formation supprimée avec succès"));
    }
}