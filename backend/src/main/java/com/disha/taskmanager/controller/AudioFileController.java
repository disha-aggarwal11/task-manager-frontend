package com.disha.taskmanager.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/files/audio")
public class AudioFileController {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            ".webm", ".mp3", ".wav", ".m4a", ".ogg", ".aac", ".mp4"
    );

    private static final long MAX_BYTES = 15L * 1024L * 1024L;

    private final Path uploadRoot;

    public AudioFileController(@Value("${app.upload-dir:./uploads/audio}") String uploadDir) {
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, String>> uploadAudio(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Audio file is required.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Audio file must be 15 MB or smaller.");
        }

        String contentType = file.getContentType();
        if (contentType != null && !contentType.isBlank()
                && !contentType.startsWith("audio/") && !contentType.equals("video/webm")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only audio files are allowed.");
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "recording.webm";
        String ext = extractExtension(originalName);
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            ext = ".webm";
        }

        String storedName = UUID.randomUUID() + ext;

        try {
            Files.createDirectories(uploadRoot);
            Path destination = uploadRoot.resolve(storedName).normalize();
            if (!destination.startsWith(uploadRoot)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid file path.");
            }
            Files.copy(file.getInputStream(), destination, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store audio clip.");
        }

        return ResponseEntity.ok(Map.of(
                "filename", storedName,
                "audioUrl", "/files/audio/" + storedName
        ));
    }

    @GetMapping("/{filename}")
    public ResponseEntity<Resource> getAudio(@PathVariable String filename) {
        if (filename == null || filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid filename.");
        }

        Path filePath = uploadRoot.resolve(filename).normalize();
        if (!filePath.startsWith(uploadRoot) || !Files.exists(filePath) || !Files.isReadable(filePath)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Audio clip not found.");
        }

        try {
            Resource resource = new UrlResource(filePath.toUri());
            String detectedType = Files.probeContentType(filePath);
            MediaType mediaType = detectedType != null ? MediaType.parseMediaType(detectedType) : MediaType.APPLICATION_OCTET_STREAM;

            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                    .body(resource);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to read audio clip.");
        }
    }

    private String extractExtension(String filename) {
        int lastDot = filename.lastIndexOf('.');
        if (lastDot < 0) return ".webm";
        return filename.substring(lastDot).toLowerCase();
    }
}
