package sn.casaagrischool.api.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import sn.casaagrischool.api.entity.enums.CategorieMarche;
import sn.casaagrischool.api.entity.enums.StatutProduitMarche;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "produits_marche")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProduitMarche {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(nullable = false)
    private String titre;

    @Column(columnDefinition = "TEXT")
    private String description;

    @NotNull
    @Column(name = "prix_unitaire", nullable = false)
    private Integer prixUnitaire;

    @NotBlank
    @Column(nullable = false, length = 50)
    @Builder.Default
    private String unite = "kg";

    @NotNull
    @Column(name = "quantite_disponible", nullable = false)
    private Double quantiteDisponible;

    @NotBlank
    @Column(nullable = false, length = 120)
    private String localisation;

    @NotBlank
    @Column(name = "telephone_contact", nullable = false, length = 30)
    private String telephoneContact;

    @Column(name = "whatsapp_contact", length = 30)
    private String whatsappContact;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    @Builder.Default
    private CategorieMarche categorie = CategorieMarche.LEGUMES;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private StatutProduitMarche statut = StatutProduitMarche.DISPONIBLE;

    @Column(name = "date_disponibilite")
    private LocalDate dateDisponibilite;

    @Column(name = "nb_contacts", nullable = false)
    @Builder.Default
    private Integer nbContacts = 0;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "culture_id")
    private Culture culture;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "producteur_id", nullable = false)
    @JsonIgnore
    private User producteur;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
