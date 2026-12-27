package com.disha.taskmanager.service;

import com.disha.taskmanager.dto.LoginRequest;
import com.disha.taskmanager.dto.LoginResponse;
import com.disha.taskmanager.dto.SignupRequest;
import com.disha.taskmanager.entity.Organisation;
import com.disha.taskmanager.entity.RefreshToken;
import com.disha.taskmanager.entity.Role;
import com.disha.taskmanager.entity.UserEntity;
import com.disha.taskmanager.exception.InvalidCredentialsException;
import com.disha.taskmanager.repository.DepartmentRepository;
import com.disha.taskmanager.repository.OrganisationRepository;
import com.disha.taskmanager.repository.UserRepository;
import com.disha.taskmanager.security.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository repository;

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private OrganisationRepository organisationRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @Mock
    private RefreshTokenService refreshTokenService;

    @InjectMocks
    private AuthService authService;

    @Test
    void signupShouldThrowConflictWhenEmailAlreadyExists() {
        SignupRequest request = new SignupRequest("Kiara", "kiara@gmail.com", "kiara123");
        UserEntity existingUser = new UserEntity();
        existingUser.setEmail("kiara@gmail.com");

        when(repository.findByEmailIgnoreCase("kiara@gmail.com")).thenReturn(Optional.of(existingUser));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> authService.signup(request)
        );
        assertEquals(409, ex.getStatusCode().value());
        verify(repository, never()).saveAndFlush(any(UserEntity.class));
    }

    @Test
    void signupShouldCreatePersonalWorkspaceAndReturnTokens() {
        SignupRequest request = new SignupRequest("Kiara", "kiara@gmail.com", "kiara123");
        Organisation org = new Organisation("Kiara's Workspace", "KIAR-1234");
        org.setId(9L);

        when(repository.findByEmailIgnoreCase("kiara@gmail.com")).thenReturn(Optional.empty());
        when(organisationRepository.existsByJoinCodeIgnoreCase(anyString())).thenReturn(false);
        when(organisationRepository.save(any(Organisation.class))).thenReturn(org);
        when(passwordEncoder.encode("kiara123")).thenReturn("encodedPassword");

        when(repository.saveAndFlush(any(UserEntity.class))).thenAnswer(inv -> {
            UserEntity u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });

        RefreshToken rt = new RefreshToken();
        rt.setToken("refresh-token");
        when(jwtService.generateAccessToken(any(UserEntity.class))).thenReturn("access-token");
        when(refreshTokenService.createRefreshToken(any(UserEntity.class), eq(false))).thenReturn(rt);

        LoginResponse response = authService.signup(request);

        ArgumentCaptor<UserEntity> captor = ArgumentCaptor.forClass(UserEntity.class);
        verify(repository).saveAndFlush(captor.capture());
        UserEntity saved = captor.getValue();

        assertEquals("Kiara", saved.getUsername());
        assertEquals("kiara@gmail.com", saved.getEmail());
        assertEquals("encodedPassword", saved.getPassword());
        assertEquals(Role.EMPLOYEE, saved.getRole());

        assertEquals("access-token", response.accessToken());
        assertEquals("refresh-token", response.refreshToken());
        assertEquals(1L, response.user().id());
    }

    @Test
    void loginShouldReturnTokensWhenCredentialsAreValid() {
        LoginRequest request = new LoginRequest("kiara@gmail.com", "kiara123");
        Organisation org = new Organisation("Acme", "ACME-1234");
        org.setId(1L);

        UserEntity user = new UserEntity();
        user.setId(1L);
        user.setUsername("Kiara");
        user.setEmail("kiara@gmail.com");
        user.setPassword("encodedPassword");
        user.setRole(Role.EMPLOYEE);
        user.setActive(true);
        user.setOrganisation(org);

        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setToken("refresh-token");

        when(repository.findByEmailIgnoreCase("kiara@gmail.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("kiara123", "encodedPassword")).thenReturn(true);
        when(jwtService.generateAccessToken(user)).thenReturn("access-token");
        when(refreshTokenService.createRefreshToken(eq(user), anyBoolean())).thenReturn(refreshToken);

        LoginResponse response = authService.login(request);

        assertEquals("access-token", response.accessToken());
        assertEquals("refresh-token", response.refreshToken());
    }

    @Test
    void loginShouldRunDummyHashWhenUserDoesNotExist() {
        LoginRequest request = new LoginRequest("unknown@gmail.com", "password123");
        when(repository.findByEmailIgnoreCase("unknown@gmail.com")).thenReturn(Optional.empty());

        assertThrows(InvalidCredentialsException.class, () -> authService.login(request));

        // Timing mitigation verifies BCrypt runs even for unknown users
        verify(passwordEncoder).matches(eq("password123"), anyString());
        verify(jwtService, never()).generateAccessToken(any());
        verify(refreshTokenService, never()).createRefreshToken(any(), anyBoolean());
    }

    @Test
    void loginShouldRejectIncorrectPassword() {
        LoginRequest request = new LoginRequest("kiara@gmail.com", "wrongPassword");
        UserEntity user = new UserEntity();
        user.setEmail("kiara@gmail.com");
        user.setPassword("encodedPassword");
        user.setActive(true);

        when(repository.findByEmailIgnoreCase("kiara@gmail.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrongPassword", "encodedPassword")).thenReturn(false);

        assertThrows(InvalidCredentialsException.class, () -> authService.login(request));

        verify(jwtService, never()).generateAccessToken(any());
        verify(refreshTokenService, never()).createRefreshToken(any(), anyBoolean());
    }
}
