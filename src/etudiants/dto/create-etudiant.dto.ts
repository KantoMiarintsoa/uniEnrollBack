/**
 * DTO (Data Transfer Object) = la forme du JSON reçu dans la requête.
 *
 * Utilisé par :
 *  - POST  /etudiants      (création)
 *  - PATCH /etudiants/:id  (modification : tous les champs deviennent optionnels)
 */
export class CreateEtudiantDto {
  nom: string;
  prenom: string;
  email: string;
  dateNaissance: string;
  telephone?: string;
  adresse?: string;
}

export class UpdateEtudiantDto {
  nom?: string;
  prenom?: string;
  dateNaissance?: string;
  telephone?: string;
  adresse?: string;
}
