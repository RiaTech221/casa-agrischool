package sn.casaagrischool.api.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "deblocages_contact_marche",
        uniqueConstraints = @UniqueConstraint(name = "uk_deblocage_acheteur_produit", columnNames = {"acheteur_id", "produit_id"})
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeblocageContactMarche {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "acheteur_id", nullable = false)
    private User acheteur;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "produit_id", nullable = false)
    private ProduitMarche produit;

    @Column(name = "montant_fcfa", nullable = false)
    @Builder.Default
    private Integer montantFcfa = 500;

    @Column(name = "moyen_paiement", nullable = false, length = 40)
    private String moyenPaiement;

    @Column(name = "telephone_paiement", length = 30)
    private String telephonePaiement;

    @Column(name = "reference_paiement", nullable = false, length = 80)
    private String referencePaiement;

    @Column(name = "statut_paiement", nullable = false, length = 30)
    @Builder.Default
    private String statutPaiement = "VALIDE";

    @CreationTimestamp
    @Column(name = "date_deblocage", updatable = false)
    private LocalDateTime dateDeblocage;
}
