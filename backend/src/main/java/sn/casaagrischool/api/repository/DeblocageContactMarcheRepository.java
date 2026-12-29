package sn.casaagrischool.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import sn.casaagrischool.api.entity.DeblocageContactMarche;

import java.util.List;
import java.util.Optional;

@Repository
public interface DeblocageContactMarcheRepository extends JpaRepository<DeblocageContactMarche, Long> {
    boolean existsByAcheteurIdAndProduitId(Long acheteurId, Long produitId);
    Optional<DeblocageContactMarche> findByAcheteurIdAndProduitId(Long acheteurId, Long produitId);
    List<DeblocageContactMarche> findByAcheteurId(Long acheteurId);
}
