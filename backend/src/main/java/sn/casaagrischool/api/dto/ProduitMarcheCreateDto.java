package sn.casaagrischool.api.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import sn.casaagrischool.api.entity.enums.CategorieMarche;
import sn.casaagrischool.api.entity.enums.StatutProduitMarche;

import java.time.LocalDate;

@Data
public class ProduitMarcheCreateDto {
    @NotBlank(message = "Le titre du produit est obligatoire")
    private String titre;

    private String description;

    @NotNull(message = "Le prix unitaire en FCFA est obligatoire")
    @Min(value = 50, message = "Le prix doit être supérieur ou égal à 50 FCFA")
    private Integer prixUnitaire;

    @NotBlank(message = "L'unité est obligatoire (ex: kg, sac, caisse)")
    private String unite;

    @NotNull(message = "La quantité disponible est obligatoire")
    private Double quantiteDisponible;

    @NotBlank(message = "La commune / localisation en Casamance est obligatoire")
    private String localisation;

    private String telephoneContact;

    private String whatsappContact;

    private String imageUrl;

    private CategorieMarche categorie;

    private StatutProduitMarche statut;

    private LocalDate dateDisponibilite;

    private Long cultureId;
}
