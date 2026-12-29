package sn.casaagrischool.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import sn.casaagrischool.api.entity.ProduitMarche;
import sn.casaagrischool.api.entity.enums.StatutProduitMarche;

import java.util.List;

@Repository
public interface ProduitMarcheRepository extends JpaRepository<ProduitMarche, Long> {
    List<ProduitMarche> findAllByOrderByCreatedAtDesc();
    List<ProduitMarche> findByProducteurIdOrderByCreatedAtDesc(Long producteurId);
    long countByStatutNot(StatutProduitMarche statut);
}
