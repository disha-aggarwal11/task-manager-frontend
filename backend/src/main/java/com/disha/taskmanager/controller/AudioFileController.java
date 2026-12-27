package com.disha.taskmanager.controller;

import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.repository.InformationRepository;
import com.disha.taskmanager.repository.TaskRepository;
import com.disha.taskmanager.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.BufferedInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/files/audio")
public class AudioFileController {

    private static final Logger log = LoggerFactory.getLogger(AudioFileController.class);

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            ".webm", ".mp3", ".wav", ".m4a", ".ogg", ".aac", ".mp4"
    );
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "audio/webm", "video/webm", "audio/mpeg", "audio/mp3", "audio/wav",
            "audio/x-wav", "audio/wave", "audio/mp4", "audio/x-m4a", "audio/m4a",
            "audio/ogg", "audio/aac", "audio/x-aac"
    );
    private static final Map<String, MediaType> EXTENSION_MEDIA_TYPES = Map.of(
            ".webm", MediaType.parseMediaType("audio/webm"),
            ".mp3", MediaType.parseMediaType("audio/mpeg"),
            ".wav", MediaType.parseMediaType("audio/wav"),
            ".m4a", MediaType.parseMediaType("audio/mp4"),
            ".ogg", MediaType.parseMediaType("audio/ogg"),
            ".aac", MediaType.parseMediaType("audio/aac"),
            ".mp4", MediaType.parseMediaType("audio/mp4")
    );
    private static final Pattern SAFE_FILENAME = Pattern.compile(
            "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\\.(webm|mp3|wav|m4a|ogg|aac|mp4)$"
    );

    private static final long MAX_BYTES = 15L * 1024L * 1024L;

    private final Path uploadRoot;
    private final UserRepository userRepository;
    private final TaskRepository taskRepository;
    private final InformationRepository informationRepository;

    public AudioFileController(
            @Value("${app.upload-dir:./uploads/audio}") String uploadDir,
            UserRepository userRepository,
            TaskRepository taskRepository,
            InformationRepository informationRepository) {
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
        this.informationRepository = informationRepository;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, String>> uploadAudio(
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Audio file is required.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Audio file must be 15 MB or smaller.");
        }

        String rawContentType = file.getContentType();
        String baseMime = rawContentType != null ? rawContentType.split(";")[0].trim().toLowerCase() : "";
        if (baseMime.isEmpty() || !ALLOWED_MIME_TYPES.contains(baseMime)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only valid audio files are allowed.");
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "recording.webm";
        String ext = extractExtension(originalName);
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            ext = ".webm";
        }

        String storedName = UUID.randomUUID() + ext;

        try (InputStream rawIn = file.getInputStream();
             BufferedInputStream in = new BufferedInputStream(rawIn)) {
            if (!hasValidAudioSignature(in)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File content is not a recognized audio format.");
            }
            Files.createDirectories(uploadRoot);
            Path destination = uploadRoot.resolve(storedName).normalize();
            if (!destination.startsWith(uploadRoot)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid file path.");
            }
            Files.copy(in, destination, StandardCopyOption.REPLACE_EXISTING);
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (IOException ex) {
            log.error("Failed to store audio clip", ex);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store audio clip.");
        }

        return ResponseEntity.ok(Map.of(
                "filename", storedName,
                "audioUrl", "/files/audio/" + storedName
        ));
    }

    @GetMapping("/{filename}")
    @Transactional(readOnly = true)
    public ResponseEntity<Resource> getAudio(
            @PathVariable String filename,
            Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        if (filename == null || !SAFE_FILENAME.matcher(filename).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid filename.");
        }

        UserEntity caller = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required."));

        String audioUrl = "/files/audio/" + filename;
        Long orgId = caller.getOrganisation() != null ? caller.getOrganisation().getId() : null;
        boolean isExec = caller.getRole() != null && caller.getRole().isExecutive();

        boolean allowed = taskRepository.canUserAccessAudio(audioUrl, caller.getId(), orgId, isExec)
                || informationRepository.canUserAccessAudio(audioUrl, caller.getId(), orgId, isExec);
        if (!allowed) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this audio clip.");
        }

        Path filePath = uploadRoot.resolve(filename).normalize();
        if (!filePath.startsWith(uploadRoot) || !Files.exists(filePath) || !Files.isReadable(filePath)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Audio clip not found.");
        }

        try {
            Resource resource = new UrlResource(filePath.toUri());
            String ext = extractExtension(filename);
            MediaType mediaType = EXTENSION_MEDIA_TYPES.getOrDefault(ext, MediaType.APPLICATION_OCTET_STREAM);

            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .cacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).cachePrivate())
                    .header("X-Content-Type-Options", "nosniff")
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                    .body(resource);
        } catch (IOException ex) {
            log.error("Failed to read audio clip", ex);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to read audio clip.");
        }
    }

    private String extractExtension(String filename) {
        int lastDot = filename.lastIndexOf('.');
        if (lastDot < 0) return ".webm";
        return filename.substring(lastDot).toLowerCase();
    }

    /** Inspects leading magic bytes to block disguised HTML/executables/scripts. */
    private boolean hasValidAudioSignature(BufferedInputStream in) throws IOException {
        in.mark(16);
        byte[] header = new byte[12];
        int read = in.readNBytes(header, 0, header.length);
        in.reset();
        if (read < 4) {
            return false;
        }
        // WebM / Matroska EBML: 1A 45 DF A3
        if ((header[0] & 0xFF) == 0x1A && (header[1] & 0xFF) == 0x45
                && (header[2] & 0xFF) == 0xDF && (header[3] & 0xFF) == 0xA3) {
            return true;
        }
        // OGG: "OggS"
        if (header[0] == 'O' && header[1] == 'g' && header[2] == 'g' && header[3] == 'S') {
            return true;
        }
        // WAV: "RIFF....WAVE"
        if (read >= 12 && header[0] == 'R' && header[1] == 'I' && header[2] == 'F' && header[3] == 'F'
                && header[8] == 'W' && header[9] == 'A' && header[10] == 'V' && header[11] == 'E') {
            return true;
        }
        // MP3: "ID3" or MPEG frame sync FF Ex / FF Fx
        if (header[0] == 'I' && header[1] == 'D' && header[2] == '3') {
            return true;
        }
        if ((header[0] & 0xFF) == 0xFF && (header[1] & 0xE0) == 0xE0) {
            return true;
        }
        // MP4 / M4A: "ftyp" at offset 4
        if (read >= 8 && header[4] == 'f' && header[5] == 't' && header[6] == 'y' && header[7] == 'p') {
            return true;
        }
        return false;
    }
}
