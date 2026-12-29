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
import sn.casaagrischool.api.entity.CategorieForum;
import sn.casaagrischool.api.entity.Culture;
import sn.casaagrischool.api.entity.Formation;
import sn.casaagrischool.api.entity.ProduitMarche;
import sn.casaagrischool.api.entity.QuestionForum;
import sn.casaagrischool.api.entity.enums.StatutQuestion;
import sn.casaagrischool.api.repository.AlerteRepository;
import sn.casaagrischool.api.repository.CategorieForumRepository;
import sn.casaagrischool.api.repository.CultureRepository;
import sn.casaagrischool.api.repository.FormationRepository;
import sn.casaagrischool.api.repository.ProduitMarcheRepository;
import sn.casaagrischool.api.repository.QuestionForumRepository;

import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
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
    private final QuestionForumRepository questionForumRepository;
    private final CategorieForumRepository categorieForumRepository;
    private final ObjectMapper objectMapper;

    @Value("${app.ai.gemini.api-key:}")
    private String geminiApiKey;

    @Value("${app.ai.gemini.model:gemini-flash-lite-latest}")
    private String geminiModel;

    @Value("${app.ai.gemini.tts-model:gemini-2.5-flash-preview-tts}")
    private String geminiTtsModel;

    @Value("${app.ai.huggingface.token:}")
    private String huggingFaceToken;

    /** Cooldown anti-latence quand Gemini TTS renvoie HTTP 429 (quota gratuit atteint) */
    private volatile Instant geminiTtsCooldownUntil = Instant.EPOCH;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(12))
            .build();

    public AssistantVocalResponse repondre(AssistantVocalRequest request) {
        String message = request.getMessage() != null ? request.getMessage().trim() : "";
        String langue = normalizeLang(request.getLangue());
        String page = request.getPage() != null ? request.getPage() : "/";
        boolean simplifier = Boolean.TRUE.equals(request.getSimplifier());
        boolean avecAudio = request.getAvecAudio() == null || Boolean.TRUE.equals(request.getAvecAudio());

        Culture selectedCulture = null;
        if (request.getCultureId() != null) {
            selectedCulture = cultureRepository.findById(request.getCultureId()).orElse(null);
        }

        if (message.isBlank()
                && (request.getAudioBase64() == null || request.getAudioBase64().isBlank())
                && (request.getImageBase64() == null || request.getImageBase64().isBlank())) {
            throw new IllegalArgumentException("Envoyez un message vocal, une photo ou un texte.");
        }

        AssistantVocalResponse result = null;
        if (hasGeminiKey()) {
            try {
                result = callGeminiMultimodal(request, selectedCulture, langue, page, simplifier);
            } catch (Exception ex) {
                log.warn("Appel Gemini multimodal échoué, bascule locale : {}", ex.getMessage());
            }
        }

        if (result == null) {
            result = buildLocalAgronomistReply(message, selectedCulture, langue, simplifier,
                    request.getImageBase64() != null && !request.getImageBase64().isBlank());
        }

        // Garde-fou phytosanitaire : si le message évoque un pesticide/dosage chimique, on force l'escalade agronome
        String combinedCheck = (message + " " + (result.getTranscription() != null ? result.getTranscription() : "")
                + " " + (result.getReponse() != null ? result.getReponse() : "")).toLowerCase();
        if (isPhytosanitarySensitive(combinedCheck)) {
            result.setEscaladeAgronome(true);
            if ("HAUTE".equalsIgnoreCase(result.getConfiance())) {
                result.setConfiance("MOYENNE");
            }
        }

        // Génération de la voix naturelle : Gemini TTS -> Meta MMS-TTS Wolof (si HF token) -> Neural MP3 illimité (0 FCFA)
        if (avecAudio && result.getReponse() != null && !result.getReponse().isBlank()) {
            AudioResult audio = genererVoixAvecRelais(result.getReponse(), langue);
            if (audio != null) {
                result.setAudioReponseBase64(audio.base64());
                result.setAudioReponseMimeType(audio.mimeType());
            }
        }

        return result;
    }

    /**
     * Synthétise n'importe quel texte (réponse IA ou forum) avec chaîne de relais illimitée.
     */
    public Map<String, String> synthetiserTextePourLecture(String texte, String langue) {
        if (texte == null || texte.isBlank()) {
            throw new IllegalArgumentException("Texte vide pour la lecture audio.");
        }
        String cleanText = texte.length() > 700 ? texte.substring(0, 700) : texte;
        AudioResult audio = genererVoixAvecRelais(cleanText, normalizeLang(langue));
        Map<String, String> payload = new LinkedHashMap<>();
        payload.put("audioBase64", audio != null ? audio.base64() : "");
        payload.put("mimeType", audio != null ? audio.mimeType() : "audio/mpeg");
        payload.put("source", audio != null ? audio.source() : "unavailable");
        return payload;
    }

    private AudioResult genererVoixAvecRelais(String text, String langue) {
        // 1. Priorité : Gemini TTS (si clé présente et pas en cooldown 429)
        if (hasGeminiKey() && Instant.now().isAfter(geminiTtsCooldownUntil)) {
            String wav = synthetiserVoixWav(text, langue);
            if (wav != null) {
                return new AudioResult(wav, "audio/wav", "gemini-tts");
            }
        }

        // 2. Relais spécialisé Wolof : Meta MMS-TTS Wolof (si HF_API_TOKEN configuré)
        if ("wo".equals(langue) && huggingFaceToken != null && !huggingFaceToken.isBlank()) {
            AudioResult wolofAudio = synthetiserViaHuggingFaceWolof(text);
            if (wolofAudio != null) {
                return wolofAudio;
            }
        }

        // 3. Relais universel gratuit & illimité (MP3 léger ~25 Ko, < 300 ms, 0 FCFA)
        String mp3 = synthetiserViaNeuralGratuit(text);
        if (mp3 != null) {
            return new AudioResult(mp3, "audio/mpeg", "neural-free");
        }
        return null;
    }

    /**
     * Escalade un cas terrain (vocal / photo / doute phytosanitaire) vers les Agronomes certifiés via le Forum.
     */
    public Map<String, Object> escaladerVersAgronome(String transcription, String reponseIa, Long cultureId, String auteurNom) {
        CategorieForum defaultCat = categorieForumRepository.findAll().stream()
                .filter(c -> c.getNom() != null && c.getNom().toLowerCase().contains("protection"))
                .findFirst()
                .orElseGet(() -> categorieForumRepository.findAll().stream().findFirst().orElse(null));

        if (defaultCat == null) {
            throw new IllegalStateException("Aucune catégorie forum disponible pour l'escalade.");
        }

        Culture culture = cultureId != null ? cultureRepository.findById(cultureId).orElse(null) : null;
        String cleanQuestion = (transcription != null && !transcription.isBlank())
                ? transcription.trim()
                : "Demande d'avis agronome depuis le Mode Terrain";
        String titre = "[Mode Terrain] " + (cleanQuestion.length() > 90 ? cleanQuestion.substring(0, 90) + "..." : cleanQuestion);
        String contenu = "Question transmise depuis l'assistant vocal terrain :\n" + cleanQuestion
                + (reponseIa != null && !reponseIa.isBlank() ? "\n\nPremier avis IA à valider par un agronome :\n" + reponseIa : "");

        QuestionForum saved = questionForumRepository.save(QuestionForum.builder()
                .titre(titre)
                .contenu(contenu)
                .auteurNom(auteurNom != null && !auteurNom.isBlank() ? auteurNom.trim() : "Maraîcher (Mode Terrain)")
                .categorie(defaultCat)
                .culture(culture)
                .tags("mode-terrain,escalade-agronome")
                .statut(StatutQuestion.OUVERTE)
                .build());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("ticketId", saved.getId());
        response.put("statut", "EN_ATTENTE");
        response.put("route", "/forum/questions/" + saved.getId());
        return response;
    }

    private AssistantVocalResponse callGeminiMultimodal(
            AssistantVocalRequest request,
            Culture selectedCulture,
            String langue,
            String page,
            boolean simplifier) throws Exception {

        String context = buildLivePlatformContext(selectedCulture);
        String langRule = switch (langue) {
            case "wo" -> "Réponds en WOLOF naturel, chaleureux et simple de Casamance (Sénégal). Tu peux garder les mots simples comme Formations, Marché Local, Wave, Orange Money.";
            case "dy" -> "Réponds en français très simple avec une salutation chaleureuse en diola de Casamance (Kasumay), phrases très courtes et accessibles.";
            default -> "Réponds en français chaleureux, clair et direct comme un agronome voisin en Casamance.";
        };

        String simplifyRule = simplifier
                ? "L'utilisateur demande une explication ENCORE PLUS SIMPLE : utilise 2 phrases très courtes, des gestes concrets au champ (ex: 1 arrosoir, le matin tôt), aucun mot savant."
                : "Réponse orale courte de 20 à 30 secondes maximum (2 à 4 phrases simples, unités concrètes : litres, poignées, jours).";

        String prompt = "Tu es l'assistant agronome vocal officiel de Casa AgriSchool en Casamance (Ziguinchor, Sénégal).\n"
                + langRule + "\n"
                + simplifyRule + "\n"
                + "GARDE-FOU AGRICOLE STRICT : Ne JAMAIS inventer de dosage de pesticide chimique. "
                + "Si la question porte sur un produit chimique, une maladie grave sur photo ou si tu as un doute, indique CONFIANCE: BASSE et propose de transmettre à un agronome certifié.\n"
                + (selectedCulture != null ? "Culture sélectionnée au champ : " + selectedCulture.getNom() + ".\n" : "")
                + "Page actuelle : " + page + ".\n"
                + "Base de connaissances réelle Casa AgriSchool :\n" + context + "\n\n"
                + "Format de réponse STRICT (3 lignes uniquement, sans Markdown ni étoiles) :\n"
                + "TRANSCRIPTION: <ce que l'utilisateur a dit ou demandé en 1 courte phrase>\n"
                + "CONFIANCE: <HAUTE ou MOYENNE ou BASSE>\n"
                + "REPONSE: <ta réponse orale naturelle et concise>";

        List<Map<String, Object>> parts = new ArrayList<>();
        parts.add(Map.of("text", prompt));

        if (request.getMessage() != null && !request.getMessage().isBlank()) {
            parts.add(Map.of("text", "Message écrit : " + request.getMessage().trim()));
        }

        if (request.getAudioBase64() != null && !request.getAudioBase64().isBlank()) {
            String cleanAudio = stripDataUrlPrefix(request.getAudioBase64());
            String audioMime = (request.getAudioMimeType() != null && !request.getAudioMimeType().isBlank())
                    ? request.getAudioMimeType().split(";")[0].trim()
                    : "audio/webm";
            parts.add(Map.of("inline_data", Map.of("mime_type", audioMime, "data", cleanAudio)));
        }

        if (request.getImageBase64() != null && !request.getImageBase64().isBlank()) {
            String cleanImg = stripDataUrlPrefix(request.getImageBase64());
            String imgMime = (request.getImageMimeType() != null && !request.getImageMimeType().isBlank())
                    ? request.getImageMimeType().split(";")[0].trim()
                    : "image/jpeg";
            parts.add(Map.of("inline_data", Map.of("mime_type", imgMime, "data", cleanImg)));
        }

        Map<String, Object> generationConfig = new LinkedHashMap<>();
        generationConfig.put("temperature", 0.35);
        generationConfig.put("maxOutputTokens", 1536);

        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", parts)),
                "generationConfig", generationConfig
        );

        String payloadJson = objectMapper.writeValueAsString(body);
        List<String> candidateModels = new ArrayList<>();
        candidateModels.add(geminiModel);
        if (!"gemini-flash-lite-latest".equals(geminiModel)) {
            candidateModels.add("gemini-flash-lite-latest");
        }
        if (!"gemini-flash-latest".equals(geminiModel)) {
            candidateModels.add("gemini-flash-latest");
        }
        HttpResponse<String> response = null;
        for (String model : candidateModels) {
            String endpoint = "https://generativelanguage.googleapis.com/v1beta/models/"
                    + model + ":generateContent?key=" + geminiApiKey.trim();
            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(25))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payloadJson))
                    .build();
            response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                break;
            }
            log.warn("Gemini model {} HTTP {} : {}", model, response.statusCode(), response.body());
        }
        if (response == null || response.statusCode() < 200 || response.statusCode() >= 300) {
            return null;
        }

        JsonNode root = objectMapper.readTree(response.body());
        JsonNode partsNode = root.path("candidates").path(0).path("content").path("parts");
        StringBuilder rawBuilder = new StringBuilder();
        if (partsNode.isArray()) {
            for (JsonNode part : partsNode) {
                if (!part.path("thought").asBoolean(false) && part.has("text")) {
                    rawBuilder.append(part.path("text").asText("")).append("\n");
                }
            }
        }
        String rawText = rawBuilder.toString().trim();
        if (rawText.isBlank()) {
            return null;
        }
        String transcription = extractField(rawText, "TRANSCRIPTION:");
        String confiance = extractField(rawText, "CONFIANCE:");
        String reponse = extractMultiLineField(rawText, "REPONSE:");

        if (reponse == null || reponse.isBlank()) {
            reponse = rawText.replace("REPONSE:", "").trim();
        }
        if (confiance == null || confiance.isBlank()) {
            confiance = "HAUTE";
        } else {
            confiance = confiance.toUpperCase().contains("BASSE") ? "BASSE"
                    : confiance.toUpperCase().contains("MOYENNE") ? "MOYENNE" : "HAUTE";
        }

        String effectiveText = (transcription != null && !transcription.isBlank())
                ? transcription
                : (request.getMessage() != null ? request.getMessage() : "");
        ActionSuggestion action = detectAction(effectiveText + " " + reponse);

        return AssistantVocalResponse.builder()
                .transcription(transcription)
                .reponse(reponse)
                .langue(langue)
                .cultureNom(selectedCulture != null ? selectedCulture.getNom() : null)
                .confiance(confiance)
                .escaladeAgronome("BASSE".equals(confiance))
                .actionRoute(action.route())
                .actionLabel(action.label())
                .source("gemini")
                .build();
    }

    /**
     * Génère une voix naturelle WAV Base64 via Gemini 2.5 Flash Preview TTS.
     */
    private String synthetiserVoixWav(String textToSpeak, String langue) {
        try {
            String voiceInstruction = "wo".equals(langue)
                    ? "Lis ce conseil agricole en wolof de façon chaleureuse, posée et naturelle : " + textToSpeak
                    : "Lis ce conseil agricole en français de façon chaleureuse, claire et naturelle : " + textToSpeak;

            Map<String, Object> body = Map.of(
                    "contents", List.of(
                            Map.of("parts", List.of(Map.of("text", voiceInstruction)))
                    ),
                    "generationConfig", Map.of(
                            "responseModalities", List.of("AUDIO"),
                            "speechConfig", Map.of(
                                    "voiceConfig", Map.of(
                                            "prebuiltVoiceConfig", Map.of("voiceName", "Aoede")
                                    )
                            )
                    )
            );

            String endpoint = "https://generativelanguage.googleapis.com/v1beta/models/"
                    + geminiTtsModel + ":generateContent?key=" + geminiApiKey.trim();

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(25))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                    .build();

            HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 429) {
                log.warn("Gemini TTS HTTP 429 (quota gratuit atteint) — bascule immédiate sur le relais vocal gratuit (cooldown 15 min).");
                geminiTtsCooldownUntil = Instant.now().plus(Duration.ofMinutes(15));
                return null;
            }
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.warn("Gemini TTS HTTP {} : {}", response.statusCode(), response.body());
                return null;
            }

            JsonNode root = objectMapper.readTree(response.body());
            JsonNode inlineData = root.path("candidates").path(0).path("content").path("parts").path(0).path("inlineData");
            String pcmBase64 = inlineData.path("data").asText("");
            String mimeType = inlineData.path("mimeType").asText("audio/L16;codec=pcm;rate=24000");
            if (pcmBase64.isBlank()) {
                return null;
            }

            // Si déjà WAV/MP3, on renvoie directement ; sinon on encapsule le PCM 24kHz mono 16-bit en WAV standard
            if (mimeType.toLowerCase().contains("wav") || mimeType.toLowerCase().contains("mpeg")) {
                return pcmBase64;
            }
            byte[] pcmBytes = Base64.getDecoder().decode(pcmBase64);
            byte[] wavBytes = wrapPcmAsWav(pcmBytes, 24000, 1, 16);
            return Base64.getEncoder().encodeToString(wavBytes);
        } catch (Exception ex) {
            log.warn("Synthèse vocale Gemini TTS indisponible : {}", ex.getMessage());
            return null;
        }
    }

    private byte[] wrapPcmAsWav(byte[] pcmData, int sampleRate, int channels, int bitsPerSample) throws Exception {
        int byteRate = sampleRate * channels * bitsPerSample / 8;
        int blockAlign = channels * bitsPerSample / 8;
        int dataSize = pcmData.length;
        int chunkSize = 36 + dataSize;

        ByteArrayOutputStream out = new ByteArrayOutputStream(44 + dataSize);
        ByteBuffer header = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN);
        header.put("RIFF".getBytes());
        header.putInt(chunkSize);
        header.put("WAVE".getBytes());
        header.put("fmt ".getBytes());
        header.putInt(16); // PCM subchunk size
        header.putShort((short) 1); // AudioFormat = 1 (PCM)
        header.putShort((short) channels);
        header.putInt(sampleRate);
        header.putInt(byteRate);
        header.putShort((short) blockAlign);
        header.putShort((short) bitsPerSample);
        header.put("data".getBytes());
        header.putInt(dataSize);

        out.write(header.array());
        out.write(pcmData);
        return out.toByteArray();
    }

    private String buildLivePlatformContext(Culture selectedCulture) {
        List<Formation> formations = formationRepository.findAll();
        List<ProduitMarche> produits = produitMarcheRepository.findAll();
        List<Culture> cultures = cultureRepository.findAll();
        List<Alerte> alertes = alerteRepository.findAll();
        List<QuestionForum> forum = questionForumRepository.findAllByOrderByCreatedAtDesc();

        String formSummary = formations.stream().limit(6)
                .map(f -> f.getTitre() + " (" + f.getPrixFcfa() + " FCFA, " + f.getDureeGratuiteJours() + "j gratuits)")
                .collect(Collectors.joining(" ; "));

        String marcheSummary = produits.stream().limit(5)
                .map(p -> p.getTitre() + " à " + p.getPrixUnitaire() + " FCFA/" + p.getUnite() + " (" + p.getLocalisation() + ")")
                .collect(Collectors.joining(" ; "));

        String cultureSummary = cultures.stream().limit(6)
                .map(c -> c.getNom() + " (cycle " + c.getCycleJours() + "j, période " + c.getPeriodeIdeale() + ")")
                .collect(Collectors.joining(" ; "));

        String alerteSummary = alertes.stream().limit(3)
                .map(a -> a.getTitre() + " : " + a.getMessage())
                .collect(Collectors.joining(" ; "));

        String forumSummary = forum.stream().limit(3)
                .map(QuestionForum::getTitre)
                .collect(Collectors.joining(" ; "));

        StringBuilder sb = new StringBuilder();
        if (selectedCulture != null) {
            sb.append("- Focus culture : ").append(selectedCulture.getNom())
                    .append(" (cycle ").append(selectedCulture.getCycleJours()).append("j, période ")
                    .append(selectedCulture.getPeriodeIdeale()).append(")\n");
        }
        sb.append("- Formations (").append(formations.size()).append(") : ").append(formSummary).append("\n")
                .append("- Marché Local (").append(produits.size()).append(" offres, contact 500 FCFA Wave/OM) : ").append(marcheSummary).append("\n")
                .append("- Cultures Casamance : ").append(cultureSummary).append("\n")
                .append("- Alertes actives : ").append(alerteSummary).append("\n")
                .append("- Discussions Forum récentes : ").append(forumSummary);
        return sb.toString();
    }

    private AssistantVocalResponse buildLocalAgronomistReply(
            String message, Culture selectedCulture, String langue, boolean simplifier, boolean hasPhoto) {
        String lower = message.toLowerCase();
        boolean isWo = "wo".equals(langue);

        if (hasPhoto) {
            String reply = isWo
                    ? "Jërëjëf ci foto bi. Ngir bañ a juum ci garab bi, mën nga ko yónnee agronome certifié bi ci butoŋ bi ci suuf."
                    : "Merci pour la photo de votre plante. Pour éviter toute erreur de traitement, cliquez sur « Agronome » ci-dessous afin qu'un expert certifié analyse la feuille.";
            return AssistantVocalResponse.builder()
                    .transcription(message.isBlank() ? "Photo de plante envoyée" : message)
                    .reponse(reply)
                    .langue(langue)
                    .cultureNom(selectedCulture != null ? selectedCulture.getNom() : null)
                    .confiance("BASSE")
                    .escaladeAgronome(true)
                    .source("agronome-local")
                    .build();
        }

        if (selectedCulture != null) {
            String reply = isWo
                    ? selectedCulture.getNom() + " : cycle bi " + selectedCulture.getCycleJours() + " fan la, jamono bi gën moo di " + selectedCulture.getPeriodeIdeale() + ". Mën nga déglu cours yi ci Formations."
                    : selectedCulture.getNom() + " en Casamance : cycle de " + selectedCulture.getCycleJours() + " jours, période idéale " + selectedCulture.getPeriodeIdeale() + ". Suivez la formation vidéo dédiée pour réussir votre récolte.";
            return AssistantVocalResponse.builder()
                    .transcription(message.isBlank() ? selectedCulture.getNom() : message)
                    .reponse(reply)
                    .langue(langue)
                    .cultureNom(selectedCulture.getNom())
                    .confiance("HAUTE")
                    .escaladeAgronome(false)
                    .actionRoute("/formations")
                    .actionLabel("Cours " + selectedCulture.getNom())
                    .source("agronome-local")
                    .build();
        }

        if (lower.contains("marché") || lower.contains("marche") || lower.contains("marse") || lower.contains("prix")) {
            long count = produitMarcheRepository.count();
            String reply = isWo
                    ? "Am na " + count + " offres ci Marché Local bi. Ubbil limero jaaykat bi ak 500 FCFA ci Wave walla Orange Money."
                    : "Le Marché Local compte " + count + " offres en Casamance. Débloquez le contact direct pour 500 FCFA via Wave ou Orange Money.";
            return AssistantVocalResponse.builder()
                    .transcription(message)
                    .reponse(reply)
                    .langue(langue)
                    .confiance("HAUTE")
                    .escaladeAgronome(false)
                    .actionRoute("/marche")
                    .actionLabel("Ouvrir le Marché")
                    .source("agronome-local")
                    .build();
        }

        if (lower.contains("formation") || lower.contains("cours") || lower.contains("jàng")) {
            long count = formationRepository.count();
            String reply = isWo
                    ? "Am na " + count + " formations yu baax ak 7 fan yu amul fay. Jàppalel quiz bi ci 90 % ngir am sa attestation."
                    : "Vous avez accès à " + count + " formations vidéo avec 7 jours gratuits. Validez les quiz à 90 % pour obtenir votre attestation.";
            return AssistantVocalResponse.builder()
                    .transcription(message)
                    .reponse(reply)
                    .langue(langue)
                    .confiance("HAUTE")
                    .escaladeAgronome(false)
                    .actionRoute("/formations")
                    .actionLabel("Voir les formations")
                    .source("agronome-local")
                    .build();
        }

        String defaultReply = isWo
                ? (simplifier
                ? "Tànnal benn culture ci kaw walla bës micro bi ngir laaj sa laaj."
                : "Nanga def ! Maa ngi fi ngir dimbali la ci mbay mi, formations yi ak Marché Local bi. Waxal walla tànnal benn culture.")
                : (simplifier
                ? "Touchez une photo de culture en haut, ou appuyez sur le micro pour poser votre question."
                : "Bonjour ! Sélectionnez une culture ou parlez dans le micro pour recevoir un conseil adapté à la Casamance.");
        ActionSuggestion action = detectAction(message);
        return AssistantVocalResponse.builder()
                .transcription(message)
                .reponse(defaultReply)
                .langue(langue)
                .confiance("MOYENNE")
                .escaladeAgronome(false)
                .actionRoute(action.route())
                .actionLabel(action.label())
                .source("agronome-local")
                .build();
    }

    private boolean hasGeminiKey() {
        return geminiApiKey != null && !geminiApiKey.isBlank();
    }

    private String normalizeLang(String lang) {
        if ("wo".equalsIgnoreCase(lang)) return "wo";
        if ("dy".equalsIgnoreCase(lang)) return "dy";
        return "fr";
    }

    private String stripDataUrlPrefix(String base64) {
        int commaIdx = base64.indexOf(',');
        return commaIdx >= 0 ? base64.substring(commaIdx + 1) : base64;
    }

    private String extractField(String raw, String prefix) {
        for (String line : raw.split("\\r?\\n")) {
            if (line.trim().toUpperCase().startsWith(prefix)) {
                return line.trim().substring(prefix.length()).trim();
            }
        }
        return null;
    }

    private String extractMultiLineField(String raw, String prefix) {
        int idx = raw.toUpperCase().indexOf(prefix);
        if (idx < 0) return null;
        return raw.substring(idx + prefix.length()).trim();
    }

    private boolean isPhytosanitarySensitive(String text) {
        return text.contains("pesticide") || text.contains("insecticide") || text.contains("fongicide")
                || text.contains("herbicide") || text.contains("dosage") || text.contains("produit chimique")
                || text.contains("traitement chimique");
    }

    private ActionSuggestion detectAction(String message) {
        String lower = message.toLowerCase();
        if (lower.contains("marché") || lower.contains("marche") || lower.contains("marse") || lower.contains("vendre") || lower.contains("prix")) {
            return new ActionSuggestion("/marche", "Ouvrir le Marché");
        }
        if (lower.contains("formation") || lower.contains("cours") || lower.contains("jàng") || lower.contains("vidéo")) {
            return new ActionSuggestion("/formations", "Voir les formations");
        }
        if (lower.contains("alerte") || lower.contains("météo") || lower.contains("xibaar")) {
            return new ActionSuggestion("/alertes", "Voir les alertes");
        }
        if (lower.contains("forum") || lower.contains("question") || lower.contains("waxtaan")) {
            return new ActionSuggestion("/forum", "Aller au Forum");
        }
        return new ActionSuggestion(null, null);
    }

    private AudioResult synthetiserViaHuggingFaceWolof(String text) {
        try {
            String endpoint = "https://router.huggingface.co/hf-inference/models/facebook/mms-tts-wol";
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(18))
                    .header("Authorization", "Bearer " + huggingFaceToken.trim())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(Map.of("inputs", text))))
                    .build();
            HttpResponse<byte[]> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofByteArray());
            if (resp.statusCode() >= 200 && resp.statusCode() < 300 && resp.body() != null && resp.body().length > 200) {
                String ct = resp.headers().firstValue("content-type").orElse("audio/flac");
                return new AudioResult(Base64.getEncoder().encodeToString(resp.body()), ct, "mms-tts-wol");
            }
        } catch (Exception ex) {
            log.warn("Relais Meta MMS-TTS Wolof indisponible : {}", ex.getMessage());
        }
        return null;
    }

    /**
     * Relais vocal neuronal gratuit et illimité (audio/mpeg MP3 léger, découpé proprement en phrases <= 180 car.).
     */
    private String synthetiserViaNeuralGratuit(String rawText) {
        try {
            String clean = rawText.replaceAll("[\\r\\n]+", " ").replaceAll("\\s+", " ").trim();
            if (clean.isBlank()) return null;
            List<String> chunks = splitIntoChunks(clean, 175);
            ByteArrayOutputStream combinedMp3 = new ByteArrayOutputStream();
            for (String chunk : chunks) {
                String encoded = URLEncoder.encode(chunk, StandardCharsets.UTF_8);
                String url = "https://translate.google.com/translate_tts?ie=UTF-8&tl=fr&client=tw-ob&q=" + encoded;
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(URI.create(url))
                        .timeout(Duration.ofSeconds(10))
                        .header("User-Agent", "Mozilla/5.0")
                        .GET()
                        .build();
                HttpResponse<byte[]> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofByteArray());
                if (resp.statusCode() >= 200 && resp.statusCode() < 300 && resp.body() != null && resp.body().length > 100) {
                    combinedMp3.write(resp.body());
                }
            }
            byte[] bytes = combinedMp3.toByteArray();
            return bytes.length > 100 ? Base64.getEncoder().encodeToString(bytes) : null;
        } catch (Exception ex) {
            log.warn("Relais vocal gratuit indisponible : {}", ex.getMessage());
            return null;
        }
    }

    private List<String> splitIntoChunks(String text, int maxLen) {
        List<String> chunks = new ArrayList<>();
        String[] words = text.split(" ");
        StringBuilder current = new StringBuilder();
        for (String w : words) {
            if (current.length() + w.length() + 1 > maxLen && current.length() > 0) {
                chunks.add(current.toString().trim());
                current.setLength(0);
            }
            if (current.length() > 0) current.append(' ');
            current.append(w);
        }
        if (current.length() > 0) {
            chunks.add(current.toString().trim());
        }
        return chunks;
    }

    private record AudioResult(String base64, String mimeType, String source) {}
    private record ActionSuggestion(String route, String label) {}
}
