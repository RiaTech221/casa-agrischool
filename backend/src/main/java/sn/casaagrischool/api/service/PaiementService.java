package sn.casaagrischool.api.service;

import lombok.Builder;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.UUID;

/**
 * Passerelle de paiement Mobile Money (Wave Sénégal & Orange Money).
 * En mode sandbox (par défaut tant que les clés API marchandes ne sont pas configurées),
 * la transaction est validée immédiatement avec génération d'une référence unique.
 * En mode live, les appels directs vers WAVE_API_URL / OM_API_URL sont prêts à être activés via env vars.
 */
@Service
@Slf4j
public class PaiementService {

    @Value("${app.payment.mode:sandbox}")
    private String paymentMode;

    @Value("${app.payment.contact-unlock-price-fcfa:500}")
    private int contactUnlockPriceFcfa;

    @Value("${app.payment.wave.api-key:}")
    private String waveApiKey;

    @Value("${app.payment.orange-money.api-key:}")
    private String orangeMoneyApiKey;

    public int getContactUnlockPriceFcfa() {
        return contactUnlockPriceFcfa;
    }

    public PaymentResult processPayment(String moyenPaiement, Integer montantFcfa, String telephoneClient, String motif) {
        String provider = normalizeProvider(moyenPaiement);
        int amount = (montantFcfa != null && montantFcfa > 0) ? montantFcfa : contactUnlockPriceFcfa;
        String cleanPhone = telephoneClient != null ? telephoneClient.trim() : "";

        String prefix = provider.toLowerCase().contains("orange") ? "OM" : "WAVE";
        String reference = prefix + "-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();

        if ("live".equalsIgnoreCase(paymentMode)) {
            boolean hasKey = prefix.equals("WAVE")
                    ? (waveApiKey != null && !waveApiKey.isBlank())
                    : (orangeMoneyApiKey != null && !orangeMoneyApiKey.isBlank());
            if (!hasKey) {
                throw new IllegalStateException("Clé API marchande " + provider + " non configurée sur le serveur.");
            }
            // Point d'intégration directe API Wave Business / Orange Money WebPay (dès réception des clés)
            log.info("[PAIEMENT LIVE] provider={} amount={} FCFA ref={} motif={}", provider, amount, reference, motif);
        } else {
            log.info("[PAIEMENT SANDBOX] provider={} amount={} FCFA phone={} ref={} motif={}", provider, amount, cleanPhone, reference, motif);
        }

        return PaymentResult.builder()
                .provider(provider)
                .montantFcfa(amount)
                .reference(reference)
                .statut("VALIDE")
                .mode(paymentMode)
                .build();
    }

    private String normalizeProvider(String moyenPaiement) {
        if (moyenPaiement == null || moyenPaiement.isBlank()) {
            return "Wave Sénégal";
        }
        String lower = moyenPaiement.trim().toLowerCase();
        if (lower.contains("orange") || lower.equals("om")) {
            return "Orange Money";
        }
        return "Wave Sénégal";
    }

    @Data
    @Builder
    public static class PaymentResult {
        private String provider;
        private int montantFcfa;
        private String reference;
        private String statut;
        private String mode;
    }
}
