package sn.casaagrischool.api.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import sn.casaagrischool.api.dto.AssistantVocalRequest;
import sn.casaagrischool.api.dto.AssistantVocalResponse;
import sn.casaagrischool.api.entity.Alerte;
import sn.casaagrischool.api.entity.Culture;
import sn.casaagrischool.api.entity.Formation;
import sn.casaagrischool.api.entity.ProduitMarche;
import sn.casaagrischool.api.repository.AlerteRepository;
import sn.casaagrischool.api.repository.CultureRepository;
import sn.casaagrischool.api.repository.FormationRepository;
import sn.casaagrischool.api.repository.ProduitMarcheRepository;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AssistantVocalService {

    private final FormationRepository formationRepository;
    private final ProduitMarcheRepository produitMarcheRepository;
    private final CultureRepository cultureRepository;
    private final AlerteRepository alerteRepository;
    private final ObjectMapper objectMapper;

    @Value("${app.ai.gemini.api-key:}")
    private String geminiApiKey;

    @Value("${app.ai.gemini.model:gemini-2.5-flash}")
    private String geminiModel;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public AssistantVocalResponse repondre(AssistantVocalRequest request) {
        String message = request.getMessage().trim();
        String langue = "wo".equalsIgnoreCase(request.getLangue()) ? "wo" : "fr";
        String page = request.getPage() != null ? request.getPage() : "/";

        ActionSuggestion action = detectAction(message);

        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            try {
                String geminiReply = callGemini(message, langue, page);
                if (geminiReply != null && !geminiReply.isBlank()) {
                    return AssistantVocalResponse.builder()
                            .reponse(geminiReply.trim())
                            .langue(langue)
                            .actionRoute(action.route())
                            .actionLabel(action.label())
                            .source("gemini")
                            .build();
                }
            } catch (Exception ex) {
                log.warn("Appel Gemini indisponible, bascule sur l'agronome local : {}", ex.getMessage());
            }
        }

        return buildLocalAgronomistReply(message, langue, action);
    }

    private String callGemini(String message, String langue, String page) throws Exception {
        String context = buildLivePlatformContext();
        String langInstruction = "wo".equals(langue)
                ? "Réponds en wolof naturel et chaleureux (tu peux garder les mots simples comme Formations, Marché Local, Wave, Orange Money), en 2 à 3 phrases courtes et claires pour un agriculteur de Casamance."
                : "Réponds en français clair, chaleureux et direct (comme un agronome voisin en Casamance), en 2 à 3 phrases courtes maximum, sans jargon ni liste longue.";

        String systemPrompt = "Tu es l'assistant agronome officiel de Casa AgriSchool en Casamance (Ziguinchor, Sénégal). "
                + langInstruction + "\n"
                + "Page actuelle : " + page + ".\n"
                + "Données réelles actuelles de la plateforme :\n" + context + "\n"
                + "Question de l'agriculteur : " + message;

        Map<String, Object> body = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(Map.of("text", systemPrompt)))
                ),
                "generationConfig", Map.of(
                        "temperature", 0.4,
                        "maxOutputTokens", 220
                )
        );

        String endpoint = "https://generativelanguage.googleapis.com/v1beta/models/"
                + geminiModel + ":generateContent?key=" + geminiApiKey.trim();

        HttpRequest httpRequest = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                .build();

        HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            log.warn("Gemini HTTP {} : {}", response.statusCode(), response.body());
            return null;
        }

        JsonNode root = objectMapper.readTree(response.body());
        JsonNode textNode = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
        return textNode.isMissingNode() ? null : textNode.asText();
    }

    private String buildLivePlatformContext() {
        List<Formation> formations = formationRepository.findAll();
        List<ProduitMarche> produits = produitMarcheRepository.findAll();
        List<Culture> cultures = cultureRepository.findAll();
        List<Alerte> alertes = alerteRepository.findAll();

        String formSummary = formations.stream().limit(6)
                .map(f -> f.getTitre() + " (" + f.getPrixFcfa() + " FCFA, " + f.getDureeGratuiteJours() + "j gratuits)")
                .collect(Collectors.joining(" ; "));

        String marcheSummary = produits.stream().limit(6)
                .map(p -> p.getTitre() + " à " + p.getPrixUnitaire() + " FCFA/" + p.getUnite() + " (" + p.getLocalisation() + ")")
                .collect(Collectors.joining(" ; "));

        String cultureSummary = cultures.stream().limit(6)
                .map(c -> c.getNom() + " (cycle " + c.getCycleJours() + "j, période " + c.getPeriodeIdeale() + ")")
                .collect(Collectors.joining(" ; "));

        String alerteSummary = alertes.stream().limit(3)
                .map(Alerte::getTitre)
                .collect(Collectors.joining(" ; "));

        return "- Formations (" + formations.size() + ") : " + formSummary + "\n"
                + "- Marché Local (" + produits.size() + " offres, déblocage contact 500 FCFA Wave/OM) : " + marcheSummary + "\n"
                + "- Cultures Casamance : " + cultureSummary + "\n"
                + "- Alertes actives : " + alerteSummary;
    }

    private AssistantVocalResponse buildLocalAgronomistReply(String message, String langue, ActionSuggestion action) {
        String lower = message.toLowerCase();
        boolean isWo = "wo".equals(langue);

        if (lower.contains("marché") || lower.contains("marche") || lower.contains("marse")
                || lower.contains("prix") || lower.contains("vendre") || lower.contains("acheter")) {
            long count = produitMarcheRepository.count();
            String reply = isWo
                    ? "Ci Marché Local bi, am na " + count + " offres yu ñu jaay ci Casamance. Mën nga ubbi limero jaaykat bi ak 500 FCFA ci Wave walla Orange Money."
                    : "Le Marché Local propose actuellement " + count + " offres en Casamance. Vous pouvez débloquer le contact direct d'un producteur pour 500 FCFA via Wave ou Orange Money, ou publier votre propre récolte.";
            return AssistantVocalResponse.builder()
                    .reponse(reply)
                    .langue(langue)
                    .actionRoute("/marche")
                    .actionLabel("Ouvrir le Marché Local")
                    .source("agronome-local")
                    .build();
        }

        if (lower.contains("formation") || lower.contains("cours") || lower.contains("jàng") || lower.contains("apprend")) {
            long count = formationRepository.count();
            String reply = isWo
                    ? "Am nañu " + count + " formations yu baax ci mbayum Casamance, ak 7 fan yu amul fay. Soo jàppale quiz bi ci 90 %, dinga am sa attestation PDF."
                    : "Casa AgriSchool propose " + count + " formations pratiques (vidéos + fiches PDF) avec 7 jours gratuits. Validez les quiz à 90 % pour débloquer chaque chapitre et votre attestation.";
            return AssistantVocalResponse.builder()
                    .reponse(reply)
                    .langue(langue)
                    .actionRoute("/formations")
                    .actionLabel("Voir les formations")
                    .source("agronome-local")
                    .build();
        }

        if (lower.contains("alerte") || lower.contains("météo") || lower.contains("meteo")
                || lower.contains("maladie") || lower.contains("feuille") || lower.contains("xibaar")) {
            List<Alerte> alertes = alerteRepository.findAll();
            String firstTitle = alertes.isEmpty() ? "suivi saisonnier actif" : alertes.get(0).getTitre();
            String reply = isWo
                    ? "Xibaar bi gëna am solo tey moo di : " + firstTitle + ". Ubbil bër bu Alertes ngir gis yeneen kàddu yi."
                    : "Alerte du moment en Casamance : " + firstTitle + ". Consultez l'onglet Alertes ou posez votre question sur le Forum pour un diagnostic précis.";
            return AssistantVocalResponse.builder()
                    .reponse(reply)
                    .langue(langue)
                    .actionRoute("/alertes")
                    .actionLabel("Voir les alertes")
                    .source("agronome-local")
                    .build();
        }

        // Recherche culture spécifique dans la BDD
        for (Culture c : cultureRepository.findAll()) {
            if (c.getNom() != null && lower.contains(c.getNom().toLowerCase().split(" ")[0])) {
                String reply = isWo
                        ? c.getNom() + " dafay am cycle bu " + c.getCycleJours() + " fan, te jamono bi gën moo di " + c.getPeriodeIdeale() + ". Mën nga gis cours yi ak offres yi ci plateforme bi."
                        : c.getNom() + " en Casamance : cycle moyen de " + c.getCycleJours() + " jours, période idéale " + c.getPeriodeIdeale() + ". Des formations vidéo et offres du marché sont disponibles.";
                return AssistantVocalResponse.builder()
                        .reponse(reply)
                        .langue(langue)
                        .actionRoute("/formations")
                        .actionLabel("Cours " + c.getNom())
                        .source("agronome-local")
                        .build();
            }
        }

        String defaultReply = isWo
                ? "Nanga def ! Maa ngi fi ngir dimbali la ci Casa AgriSchool : formations, Marché Local, alertes walla forum. Lan nga bëgg xam tey ?"
                : "Bonjour ! Je suis votre conseiller Casa AgriSchool. Demandez-moi des infos sur une culture (tomate, piment, oignon, gombo), les formations, le Marché Local ou les alertes de saison.";
        return AssistantVocalResponse.builder()
                .reponse(defaultReply)
                .langue(langue)
                .actionRoute(action.route())
                .actionLabel(action.label())
                .source("agronome-local")
                .build();
    }

    private ActionSuggestion detectAction(String message) {
        String lower = message.toLowerCase();
        if (lower.contains("marché") || lower.contains("marche") || lower.contains("marse") || lower.contains("vendre") || lower.contains("prix")) {
            return new ActionSuggestion("/marche", "Ouvrir le Marché Local");
        }
        if (lower.contains("formation") || lower.contains("cours") || lower.contains("jàng") || lower.contains("vidéo")) {
            return new ActionSuggestion("/formations", "Explorer les formations");
        }
        if (lower.contains("alerte") || lower.contains("météo") || lower.contains("xibaar")) {
            return new ActionSuggestion("/alertes", "Voir les alertes");
        }
        if (lower.contains("forum") || lower.contains("question") || lower.contains("waxtaan")) {
            return new ActionSuggestion("/forum", "Aller au Forum");
        }
        if (lower.contains("parcelle") || lower.contains("champ") || lower.contains("tool")) {
            return new ActionSuggestion("/exploitations", "Mes Parcelles");
        }
        return new ActionSuggestion(null, null);
    }

    private record ActionSuggestion(String route, String label) {}
}
