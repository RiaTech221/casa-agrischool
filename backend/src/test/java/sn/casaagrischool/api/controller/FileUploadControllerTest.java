package sn.casaagrischool.api.controller;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class FileUploadControllerTest {

    private final FileUploadController controller = new FileUploadController();

    @Test
    void rejectsDisallowedExtensionAndMimeType() {
        MockMultipartFile executable = new MockMultipartFile(
                "file",
                "malware.exe",
                "application/octet-stream",
                "binary".getBytes()
        );

        ResponseEntity<Map<String, String>> response = controller.uploadFile(executable);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsSvgImageUpload() {
        MockMultipartFile svg = new MockMultipartFile(
                "file",
                "vector.svg",
                "image/svg+xml",
                "<svg></svg>".getBytes()
        );

        ResponseEntity<Map<String, String>> response = controller.uploadFile(svg);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void servesUploadedWebpWithImageWebpContentType() throws Exception {
        MockMultipartFile webp = new MockMultipartFile(
                "file",
                "photo.webp",
                "image/webp",
                "RIFFWEBP".getBytes()
        );

        ResponseEntity<Map<String, String>> uploadResponse = controller.uploadFile(webp);
        assertThat(uploadResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        String storedName = uploadResponse.getBody().get("storedName");

        try {
            ResponseEntity<Resource> downloadResponse = controller.downloadFile(storedName);
            assertThat(downloadResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
            assertThat(downloadResponse.getHeaders().getContentType()).isEqualTo(MediaType.parseMediaType("image/webp"));
        } finally {
            Files.deleteIfExists(Paths.get("uploads", "documents", storedName));
        }
    }

    @Test
    void rejectsPathTraversalOnDownload() {
        ResponseEntity<?> response = controller.downloadFile("../../application.properties");

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }
}
