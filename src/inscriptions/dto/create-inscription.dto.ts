/**
 * JSON envoyé par le front quand l'étudiant s'inscrit (POST /inscriptions).
 *
 * Il contient DEUX parties :
 *  - les infos de l'étudiant  → seront transmises au service Étudiant
 *  - les infos de l'inscription → gardées par le service Inscription
 */
export class CreateInscriptionDto {
  // --- Partie "étudiant" (transmise au fournisseur Étudiant) ---
  nom: string;
  prenom: string;
  email: string;
  dateNaissance: string;
  telephone?: string;
  adresse?: string;

  // --- Partie "inscription" (propre à ce service) ---
  filiere: string;
  niveau: string;
}

/** JSON envoyé par l'admin pour rejeter (PATCH /inscriptions/:id/rejeter). */
export class RejeterInscriptionDto {
  motif: string;
}
