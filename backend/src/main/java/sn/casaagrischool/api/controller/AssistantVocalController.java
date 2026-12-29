package sn.casaagrischool.api.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import sn.casaagrischool.api.dto.AssistantVocalRequest;
import sn.casaagrischool.api.dto.AssistantVocalResponse;
import sn.casaagrischool.api.service.AssistantVocalService;

import java.util.Map;

@RestController
@RequestMapping("/api/assistant")
@RequiredArgsConstructor
public class AssistantVocalController {

    private final AssistantVocalService assistantVocalService;

    @PostMapping("/vocal")
    public ResponseEntity<AssistantVocalResponse> repondre(@Valid @RequestBody AssistantVocalRequest request) {
        return ResponseEntity.ok(assistantVocalService.repondre(request));
    }

    @PostMapping("/tts")
    public ResponseEntity<Map<String, String>> synthetiser(@RequestBody Map<String, String> body) {
        String texte = body.getOrDefault("texte", "");
        String langue = body.getOrDefault("langue", "fr");
        return ResponseEntity.ok(assistantVocalService.synthetiserTextePourLecture(texte, langue));
    }

    @PostMapping("/escalader")
    public ResponseEntity<Map<String, Object>> escalader(@RequestBody Map<String, Object> body) {
        String transcription = body.get("transcription") != null ? String.valueOf(body.get("transcription")) : "";
        String reponseIa = body.get("reponseIa") != null ? String.valueOf(body.get("reponseIa")) : "";
        Long cultureId = body.get("cultureId") != null && !String.valueOf(body.get("cultureId")).isBlank()
                ? Long.valueOf(String.valueOf(body.get("cultureId")))
                : null;
        String auteurNom = body.get("auteurNom") != null ? String.valueOf(body.get("auteurNom")) : null;
        return ResponseEntity.ok(assistantVocalService.escaladerVersAgronome(transcription, reponseIa, cultureId, auteurNom));
    }
}
