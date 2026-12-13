export enum StatutInscription {
  EN_ATTENTE = 'EN_ATTENTE', // dossier soumis, en attente de l'admin
  VALIDEE = 'VALIDEE', //       acceptée → l'étudiant reçoit un matricule
  REJETEE = 'REJETEE', //       refusée avec un motif
  ANNULEE = 'ANNULEE', //       abandon par l'étudiant ou l'admin
}

/**
 * Données d'une inscription.
 *
 * IMPORTANT : on ne stocke que `etudiantId`, PAS le nom/prénom/email.
 * Ces informations appartiennent au service Étudiant (le fournisseur) ;
 * le service Inscription les redemande quand il en a besoin.
 * → Pas de données dupliquées, une seule source de vérité.
 */
export class Inscription {
  id: number;
  etudiantId: number; // référence vers le service Étudiant
  filiere: string; // ex : "Informatique"
  niveau: string; // ex : "L1"
  anneeUniversitaire: string; // ex : "2026-2027"
  statut: StatutInscription;
  motifRejet: string | null;
  dateInscription: string; // date ISO
}
