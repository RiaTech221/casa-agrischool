package sn.casaagrischool.api.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import sn.casaagrischool.api.entity.Culture;
import sn.casaagrischool.api.entity.enums.CategorieMarche;
import sn.casaagrischool.api.entity.enums.StatutProduitMarche;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProduitMarcheDto {
    private Long id;
    private String titre;
    private String description;
    private Integer prixUnitaire;
    private Integer prixProducteur;
    private Integer commissionPlateformeFcfa;
    private Integer tauxCommissionPourcent;
    private String unite;
    private Double quantiteDisponible;
    private String localisation;
    private String telephoneContact;
    private String whatsappContact;
    private boolean contactDebloque;
    private Integer prixDeblocageContactFcfa;
    private CategorieMarche categorie;
    private String categorieLabel;
    private String imageUrl;
    private StatutProduitMarche statut;
    private LocalDate dateDisponibilite;
    private Integer nbContacts;
    private Culture culture;
    private Long producteurId;
    private String producteurNom;
    private boolean producteurForme;
    private LocalDateTime createdAt;
}
