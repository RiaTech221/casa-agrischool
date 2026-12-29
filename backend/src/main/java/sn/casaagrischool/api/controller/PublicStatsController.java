package sn.casaagrischool.api.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import sn.casaagrischool.api.dto.PublicStatsDto;
import sn.casaagrischool.api.entity.enums.StatutProduitMarche;
import sn.casaagrischool.api.repository.CultureRepository;
import sn.casaagrischool.api.repository.FormationRepository;
import sn.casaagrischool.api.repository.ProduitMarcheRepository;
import sn.casaagrischool.api.repository.ProfilExpertRepository;
import sn.casaagrischool.api.repository.QuestionForumRepository;

@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
@Tag(name = "Statistiques Publiques", description = "Indicateurs clés publics pour l'accueil Casa AgriSchool")
public class PublicStatsController {

    private final CultureRepository cultureRepository;
    private final FormationRepository formationRepository;
    private final ProduitMarcheRepository produitMarcheRepository;
    private final QuestionForumRepository questionForumRepository;
    private final ProfilExpertRepository profilExpertRepository;

    @GetMapping("/stats")
    @Operation(summary = "Obtenir les indicateurs publics (cultures, formations, marché, forum, experts)")
    public ResponseEntity<PublicStatsDto> getPublicStats() {
        long expertsVerifies = profilExpertRepository.findAll().stream()
                .filter(p -> p.isEstVerifie())
                .count();

        PublicStatsDto stats = PublicStatsDto.builder()
                .cultures(cultureRepository.count())
                .formations(formationRepository.count())
                .produitsMarche(produitMarcheRepository.countByStatutNot(StatutProduitMarche.EPUISE))
                .questionsForum(questionForumRepository.count())
                .expertsVerifies(expertsVerifies)
                .build();

        return ResponseEntity.ok(stats);
    }
}
