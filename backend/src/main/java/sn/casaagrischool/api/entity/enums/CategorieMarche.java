package sn.casaagrischool.api.entity.enums;

public enum CategorieMarche {
    LEGUMES("Légumes frais"),
    PIMENTS("Piments & Épices"),
    FRUITS("Fruits & Vergers"),
    SEMENCES("Semences & Plants"),
    INTRANTS("Compost & Intrants"),
    MATERIEL("Matériel agricole");

    private final String label;

    CategorieMarche(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
