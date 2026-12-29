package sn.casaagrischool.api.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssistantVocalResponse {
    /** Transcription comprise par Gemini lorsque l'utilisateur a envoyé un audio */
    private String transcription;
    /** Réponse courte et concrète (20-30 s à l'oral) */
    private String reponse;
    /** Audio WAV encodé en Base64 généré par Gemini TTS */
    private String audioReponseBase64;
    private String audioReponseMimeType;
    private String langue;
    private String cultureNom;
    /** HAUTE, MOYENNE ou BASSE (déclenche le bouton Agronome en avant) */
    private String confiance;
    private boolean escaladeAgronome;
    private String actionRoute;
    private String actionLabel;
    /** "gemini" ou "agronome-local" */
    private String source;
}
