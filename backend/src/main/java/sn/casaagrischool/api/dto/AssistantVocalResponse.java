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
    private String reponse;
    private String langue;
    private String actionRoute;
    private String actionLabel;
    /** "gemini" si GEMINI_API_KEY est configurée, sinon "agronome-local" */
    private String source;
}
