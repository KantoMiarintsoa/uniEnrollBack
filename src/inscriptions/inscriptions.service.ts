import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EtudiantClient, EtudiantDistant } from './etudiant.client';
import { Inscription, StatutInscription } from './inscription.entity';
import {
  CreateInscriptionDto,
  RejeterInscriptionDto,
} from './dto/create-inscription.dto';

/** Une inscription + les infos de l'étudiant récupérées chez le fournisseur. */
export type InscriptionDetaillee = Inscription & {
  etudiant: EtudiantDistant | null;
};

/**
 * SERVICE INSCRIPTION : il a DEUX rôles
 *  - CONSOMMATEUR du service Étudiant (via EtudiantClient)
 *  - FOURNISSEUR de l'API /inscriptions pour le front (étudiant + admin)
 *
 * Cycle de vie d'une inscription :
 *
 *                 POST /inscriptions
 *                        │
 *                   EN_ATTENTE
 *          valider ┌─────┼─────┐ annuler
 *                  ▼     ▼     ▼
 *              VALIDEE REJETEE ANNULEE
 *                  │ annuler
 *                  ▼
 *               ANNULEE
 */
@Injectable()
export class InscriptionsService {
  private inscriptions: Inscription[] = [];
  private prochainId = 1;

  // Injection du client : c'est par lui que passent TOUS les appels à Étudiant
  constructor(private readonly etudiantClient: EtudiantClient) {}

  /**
   * Feature 1 — Créer une inscription.
   *
   * C'est ici qu'on voit le mieux le rôle de CONSOMMATEUR :
   *   1. GET  /etudiants?email=  → l'étudiant existe-t-il déjà ?
   *   2. POST /etudiants         → sinon, on demande au fournisseur de le créer
   *   3. on enregistre l'inscription avec seulement l'etudiantId
   */
  async create(dto: CreateInscriptionDto): Promise<InscriptionDetaillee> {
    if (!dto?.filiere || !dto?.niveau) {
      throw new BadRequestException(
        'Les champs "filiere" et "niveau" sont obligatoires',
      );
    }
    if (!dto.email) {
      throw new BadRequestException('Le champ "email" est obligatoire');
    }

    // (1) Consommation : recherche anti-doublon
    let etudiant = await this.etudiantClient.rechercherParEmail(dto.email);

    // (2) Consommation : création si nouvel étudiant
    //     (le fournisseur vérifie lui-même nom, prénom, date de naissance…)
    if (!etudiant) {
      etudiant = await this.etudiantClient.creer({
        nom: dto.nom,
        prenom: dto.prenom,
        email: dto.email,
        dateNaissance: dto.dateNaissance,
        telephone: dto.telephone,
        adresse: dto.adresse,
      });
    }

    // Règle métier : une seule inscription active par étudiant et par année
    const annee = this.anneeUniversitaireCourante();
    const dejaInscrit = this.inscriptions.some(
      (i) =>
        i.etudiantId === etudiant.id &&
        i.anneeUniversitaire === annee &&
        (i.statut === StatutInscription.EN_ATTENTE ||
          i.statut === StatutInscription.VALIDEE),
    );
    if (dejaInscrit) {
      throw new ConflictException(
        `L'étudiant ${etudiant.email} a déjà une inscription active pour ${annee}`,
      );
    }

    // (3) Enregistrement : on ne garde que la RÉFÉRENCE à l'étudiant
    const inscription: Inscription = {
      id: this.prochainId++,
      etudiantId: etudiant.id,
      filiere: dto.filiere,
      niveau: dto.niveau,
      anneeUniversitaire: annee,
      statut: StatutInscription.EN_ATTENTE,
      motifRejet: null,
      dateInscription: new Date().toISOString(),
    };
    this.inscriptions.push(inscription);

    return { ...inscription, etudiant };
  }

  /**
   * Feature 2 — Consulter une inscription.
   * Consommation : GET /etudiants/:id pour afficher nom, prénom, matricule…
   */
  async findOne(id: number): Promise<InscriptionDetaillee> {
    return this.avecEtudiant(this.trouver(id));
  }

  /**
   * Features 3 & 4 — Lister les inscriptions, avec filtres optionnels
   * (ex : GET /inscriptions?statut=EN_ATTENTE&filiere=Informatique
   *       GET /inscriptions?etudiantId=1).
   */
  async findAll(filtres: {
    statut?: StatutInscription;
    filiere?: string;
    etudiantId?: number;
  }): Promise<InscriptionDetaillee[]> {
    const resultat = this.inscriptions.filter(
      (i) =>
        (!filtres.statut || i.statut === filtres.statut) &&
        (!filtres.filiere || i.filiere === filtres.filiere) &&
        (!filtres.etudiantId || i.etudiantId === filtres.etudiantId),
    );
    // Un appel au fournisseur par inscription, lancés en parallèle
    return Promise.all(resultat.map((i) => this.avecEtudiant(i)));
  }

  /**
   * Feature 5 — Valider une inscription (admin).
   *
   * Consommation : PATCH /etudiants/:id/matricule
   * On appelle d'abord le fournisseur, PUIS on change le statut :
   * si le service Étudiant est en panne, l'inscription reste EN_ATTENTE
   * (pas d'inscription "validée" sans matricule).
   */
  async valider(id: number): Promise<InscriptionDetaillee> {
    const inscription = this.trouver(id);
    this.verifierStatut(inscription, [StatutInscription.EN_ATTENTE], 'valider');

    const etudiant = await this.etudiantClient.attribuerMatricule(
      inscription.etudiantId,
    );
    inscription.statut = StatutInscription.VALIDEE;

    return { ...inscription, etudiant };
  }

  /** Feature 6 — Rejeter une inscription avec un motif (admin). */
  async rejeter(
    id: number,
    dto: RejeterInscriptionDto,
  ): Promise<InscriptionDetaillee> {
    const inscription = this.trouver(id);
    this.verifierStatut(inscription, [StatutInscription.EN_ATTENTE], 'rejeter');
    if (!dto?.motif) {
      throw new BadRequestException('Le motif du rejet est obligatoire');
    }

    inscription.statut = StatutInscription.REJETEE;
    inscription.motifRejet = dto.motif;
    return this.avecEtudiant(inscription);
  }

  /** Feature 7 — Annuler une inscription (étudiant ou admin). */
  async annuler(id: number): Promise<InscriptionDetaillee> {
    const inscription = this.trouver(id);
    this.verifierStatut(
      inscription,
      [StatutInscription.EN_ATTENTE, StatutInscription.VALIDEE],
      'annuler',
    );

    inscription.statut = StatutInscription.ANNULEE;
    return this.avecEtudiant(inscription);
  }

  // ---------------------------------------------------------------
  //  Fonctions internes
  // ---------------------------------------------------------------

  private trouver(id: number): Inscription {
    const inscription = this.inscriptions.find((i) => i.id === id);
    if (!inscription) {
      throw new NotFoundException(`Inscription ${id} introuvable`);
    }
    return inscription;
  }

  /** Empêche les transitions interdites (ex : valider une inscription rejetée). */
  private verifierStatut(
    inscription: Inscription,
    autorises: StatutInscription[],
    action: string,
  ): void {
    if (!autorises.includes(inscription.statut)) {
      throw new BadRequestException(
        `Impossible de ${action} une inscription au statut ${inscription.statut}`,
      );
    }
  }

  /** Ajoute les infos de l'étudiant en les demandant au fournisseur. */
  private async avecEtudiant(
    inscription: Inscription,
  ): Promise<InscriptionDetaillee> {
    const etudiant = await this.etudiantClient.trouverParId(
      inscription.etudiantId,
    );
    return { ...inscription, etudiant };
  }

  /** De septembre à décembre 2026 → "2026-2027" ; de janvier à août 2027 → "2026-2027". */
  private anneeUniversitaireCourante(): string {
    const maintenant = new Date();
    const annee = maintenant.getFullYear();
    const debut = maintenant.getMonth() >= 8 ? annee : annee - 1; // 8 = septembre
    return `${debut}-${debut + 1}`;
  }
}
