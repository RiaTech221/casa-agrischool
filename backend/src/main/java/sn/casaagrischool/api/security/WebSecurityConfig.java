package sn.casaagrischool.api.security;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import sn.casaagrischool.api.security.jwt.AuthEntryPointJwt;
import sn.casaagrischool.api.security.jwt.AuthTokenFilter;
import sn.casaagrischool.api.security.services.UserDetailsServiceImpl;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class WebSecurityConfig {

    private final UserDetailsServiceImpl userDetailsService;
    private final AuthEntryPointJwt unauthorizedHandler;
    private final AuthTokenFilter authTokenFilter;

    @Value("${app.cors.allowed-origins:http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173}")
    private String allowedOrigins;

    @Bean
    public DaoAuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();
        authProvider.setUserDetailsService(userDetailsService);
        authProvider.setPasswordEncoder(passwordEncoder());
        return authProvider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration authConfig) throws Exception {
        return authConfig.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        List<String> origins = Arrays.asList(allowedOrigins.split(","));
        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("Authorization", "Content-Type", "Accept", "X-Requested-With", "Origin"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http.cors(cors -> cors.configurationSource(corsConfigurationSource()))
            // CSRF désactivé car l'app utilise JWT via Authorization header (pas de cookies de session).
            // Ce choix est documenté et justifié par l'architecture stateless.
            .csrf(csrf -> csrf.disable())
            // SEC-06: Security Headers
            .headers(headers -> {
                headers.contentTypeOptions(ct -> {}); // X-Content-Type-Options: nosniff
                headers.frameOptions(fo -> fo.sameOrigin()); // X-Frame-Options: SAMEORIGIN
                headers.httpStrictTransportSecurity(hsts -> hsts
                    .includeSubDomains(true)
                    .maxAgeInSeconds(31536000)); // HSTS 1 an
                headers.referrerPolicy(rp -> rp.policy(
                    org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN));
                headers.permissionsPolicy(pp -> pp.policy("camera=(), microphone=(), geolocation=()"));
                headers.contentSecurityPolicy(csp -> csp.policyDirectives("default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:"));
            })
            .exceptionHandling(exception -> exception.authenticationEntryPoint(unauthorizedHandler))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> 
                auth.requestMatchers("/actuator/health", "/actuator/info").permitAll()
                    .requestMatchers("/api/auth/**").permitAll()
                    .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/cultures", "/api/cultures/**").permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/formations/mes-cours", "/api/formations/*/progression").authenticated()
                    .requestMatchers(HttpMethod.GET, "/api/formations", "/api/formations/**").permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/modules", "/api/modules/**").permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/lecons", "/api/lecons/**").permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/alertes/public").permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/public/stats").permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/assistant/**").permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/marche", "/api/marche/categories", "/api/marche/{id:[0-9]+}").permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/marche/{id:[0-9]+}/contact", "/api/marche/{id:[0-9]+}/debloquer-contact").permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/forum/categories", "/api/forum/categories/**").permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/forum/questions", "/api/forum/questions/**").permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/forum/questions", "/api/forum/questions/**").permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/forum/answers", "/api/forum/answers/**").permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/files/download/**").permitAll()
                    .requestMatchers("/api/admin/**").hasRole("ADMIN")
                    .anyRequest().authenticated()
            );

        http.authenticationProvider(authenticationProvider());
        http.addFilterBefore(authTokenFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}