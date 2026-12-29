package sn.casaagrischool.api.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeblocageContactResponse {
    private ProduitMarcheDto produit;
    private boolean compteCreeAuto;
    private String token;
    private Long userId;
    private String prenom;
    private String nom;
    private String email;
    private String telephone;
    private List<String> roles;
}
