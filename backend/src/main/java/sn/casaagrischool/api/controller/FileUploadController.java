package sn.casaagrischool.api.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/files")
@Tag(name = "Fichiers & Documents", description = "Téléversement et téléchargement des supports de cours PDF")
public class FileUploadController {

    private final Path uploadDir = Paths.get("uploads", "documents").toAbsolutePath().normalize();

    public FileUploadController() {
        try {
            Files.createDirectories(uploadDir);
        } catch (IOException e) {
            throw new RuntimeException("Impossible d'initialiser le dossier d'upload", e);
        }
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Téléverser un document ou fichier PDF pour une leçon")
    public ResponseEntity<Map<String, String>> uploadFile(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Le fichier est vide"));
        }

        String originalFilename = StringUtils.cleanPath(file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.pdf");

        String contentType = file.getContentType();
        if (contentType == null || !(contentType.equals("application/pdf")
                || contentType.equals("image/png")
                || contentType.equals("image/jpeg")
                || contentType.equals("image/webp"))) {
            return ResponseEntity.badRequest().body(Map.of("message", "Seuls les fichiers PDF et les images (PNG, JPG, WEBP) sont autorisés."));
        }

        String extension = "";
        int dotIndex = originalFilename.lastIndexOf('.');
        if (dotIndex >= 0) {
            extension = originalFilename.substring(dotIndex).toLowerCase();
        }

        if (!extension.matches("^\\.(pdf|png|jpe?g|webp)$")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Extension de fichier non autorisée."));
        }

        String storedFilename = UUID.randomUUID().toString() + extension;

        try {
            if (!Files.exists(this.uploadDir)) {
                Files.createDirectories(this.uploadDir);
            }
            Path targetLocation = this.uploadDir.resolve(storedFilename).normalize();
            if (!targetLocation.startsWith(this.uploadDir)) {
                return ResponseEntity.badRequest().body(Map.of("message", "Tentative d'écriture hors du répertoire autorisé."));
            }
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

            String fileUrl = "/api/files/download/" + storedFilename;

            Map<String, String> response = new HashMap<>();
            response.put("fileName", originalFilename);
            response.put("originalFilename", originalFilename);
            response.put("storedName", storedFilename);
            response.put("fileUrl", fileUrl);
            response.put("url", fileUrl);
            response.put("size", String.valueOf(file.getSize()));

            return ResponseEntity.ok(response);
        } catch (IOException ex) {
            return ResponseEntity.internalServerError().body(Map.of("message", "Erreur lors de l'enregistrement du fichier: " + ex.getMessage()));
        }
    }

    @GetMapping("/download/{filename:.+}")
    @Operation(summary = "Télécharger un support de cours par son nom de fichier")
    public ResponseEntity<Resource> downloadFile(@PathVariable String filename) {
        try {
            Path filePath = this.uploadDir.resolve(filename).normalize();
            if (!filePath.startsWith(this.uploadDir) || filePath.equals(this.uploadDir) || !this.uploadDir.equals(filePath.getParent())) {
                return ResponseEntity.badRequest().build();
            }
            if (!Files.isRegularFile(filePath)) {
                return ResponseEntity.notFound().build();
            }
            Resource resource = new UrlResource(filePath.toUri());

            if (!resource.exists() || !resource.isReadable()) {
                return ResponseEntity.notFound().build();
            }

            String lower = filename.toLowerCase();
            String contentType = "application/pdf";
            if (lower.endsWith(".png")) contentType = "image/png";
            else if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) contentType = "image/jpeg";
            else if (lower.endsWith(".webp")) contentType = "image/webp";

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                    .body(resource);
        } catch (MalformedURLException ex) {
            return ResponseEntity.badRequest().build();
        }
    }
}
