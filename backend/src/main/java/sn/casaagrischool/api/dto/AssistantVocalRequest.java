package sn.casaagrischool.api.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AssistantVocalRequest {
    @Size(max = 1000, message = "Le message est trop long")
    private String message;

    /** Audio enregistré côté client en Base64 (ex: audio/webm, audio/ogg, audio/mp4) */
    private String audioBase64;
    private String audioMimeType;

    /** Photo de feuille / ravageur en Base64 (ex: image/jpeg, image/png) */
    private String imageBase64;
    private String imageMimeType;

    /** "fr", "wo" (wolof) ou "dy" (diola) */
    private String langue = "wo";

    /** Culture sélectionnée visuellement par le producteur (optionnel) */
    private Long cultureId;

    /** Route courante côté frontend */
    private String page = "/";

    /** True lorsque l'utilisateur clique sur "Expliquer plus simplement" */
    private Boolean simplifier = false;

    /** Génère automatiquement la réponse vocale WAV via Gemini TTS */
    private Boolean avecAudio = true;
}
