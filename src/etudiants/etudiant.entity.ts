/**
 * Données d'un étudiant.
 *
 * Le service Étudiant est le PROPRIÉTAIRE de ces données :
 * c'est lui (et lui seul) qui les stocke et les modifie.
 * Les autres services (ex : Inscription) les obtiennent en appelant son API.
 */
export class Etudiant {
  id: number;
  matricule: string | null; // null tant que l'inscription n'est pas validée
  nom: string;
  prenom: string;
  email: string; // unique : sert à éviter les doublons
  dateNaissance: string; // format AAAA-MM-JJ
  telephone: string | null;
  adresse: string | null;
}
