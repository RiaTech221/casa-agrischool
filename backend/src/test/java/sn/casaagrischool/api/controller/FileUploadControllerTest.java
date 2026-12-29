package sn.casaagrischool.api.controller;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockMultipartFile;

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
    void rejectsPathTraversalOnDownload() {
        ResponseEntity<?> response = controller.downloadFile("../../application.properties");

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }
}
