package sn.casaagrischool.api.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import sn.casaagrischool.api.dto.AssistantVocalRequest;
import sn.casaagrischool.api.dto.AssistantVocalResponse;
import sn.casaagrischool.api.service.AssistantVocalService;

@RestController
@RequestMapping("/api/assistant")
@RequiredArgsConstructor
public class AssistantVocalController {

    private final AssistantVocalService assistantVocalService;

    @PostMapping("/vocal")
    public ResponseEntity<AssistantVocalResponse> repondre(@Valid @RequestBody AssistantVocalRequest request) {
        return ResponseEntity.ok(assistantVocalService.repondre(request));
    }
}
