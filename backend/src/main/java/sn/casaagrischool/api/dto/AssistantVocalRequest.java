package sn.casaagrischool.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AssistantVocalRequest {
    @NotBlank(message = "Le message ne peut pas être vide")
    @Size(max = 800, message = "Le message est trop long")
    private String message;

    /** "fr" ou "wo" */
    private String langue = "fr";

    /** Route courante côté frontend (ex: "/", "/marche", "/formations") */
    private String page = "/";
}
