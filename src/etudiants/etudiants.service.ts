import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Etudiant } from './etudiant.entity';
import {
  CreateEtudiantDto,
  UpdateEtudiantDto,
} from './dto/create-etudiant.dto';

/**
 * SERVICE ÉTUDIANT = le FOURNISSEUR.
 *
 * Contient la logique métier sur les étudiants.
 * Il ne connaît PAS le service Inscription : il se contente de fournir
 * ses données à qui les demande (règle : le fournisseur ne dépend pas
 * de son consommateur).
 *
 * Stockage en mémoire (tableau) pour rester simple ; on pourrait
 * le remplacer par une base de données sans changer l'API.
 */
@Injectable()
export class EtudiantsService {
  private etudiants: Etudiant[] = [];
  private prochainId = 1;
  private compteurMatricule = 0;

  /** Feature 1 — Créer un étudiant (consommée par Inscription). */
  create(dto: CreateEtudiantDto): Etudiant {
    // Vérification des champs obligatoires
    for (const champ of ['nom', 'prenom', 'email', 'dateNaissance'] as const) {
      if (!dto?.[champ]) {
        throw new BadRequestException(`Le champ "${champ}" est obligatoire`);
      }
    }

    // L'email est unique : un étudiant ne peut exister qu'une seule fois
    if (this.findByEmail(dto.email)) {
      throw new ConflictException(
        `Un étudiant avec l'email ${dto.email} existe déjà`,
      );
    }

    const etudiant: Etudiant = {
      id: this.prochainId++,
      matricule: null, // sera attribué quand l'inscription sera validée
      nom: dto.nom,
      prenom: dto.prenom,
      email: dto.email.toLowerCase(),
      dateNaissance: dto.dateNaissance,
      telephone: dto.telephone ?? null,
      adresse: dto.adresse ?? null,
    };
    this.etudiants.push(etudiant);
    return etudiant;
  }

  /** Feature 6 — Lister les étudiants (admin). */
  findAll(): Etudiant[] {
    return this.etudiants;
  }

  /** Feature 2 — Consulter un étudiant par ID (consommée par Inscription). */
  findOne(id: number): Etudiant {
    const etudiant = this.etudiants.find((e) => e.id === id);
    if (!etudiant) {
      throw new NotFoundException(`Étudiant ${id} introuvable`);
    }
    return etudiant;
  }

  /** Feature 3 — Rechercher par email (consommée par Inscription, anti-doublon). */
  findByEmail(email: string): Etudiant | undefined {
    return this.etudiants.find((e) => e.email === email.toLowerCase());
  }

  /** Feature 5 — Modifier ses informations (front étudiant). */
  update(id: number, dto: UpdateEtudiantDto): Etudiant {
    const etudiant = this.findOne(id);
    // On ne modifie que les champs autorisés (pas l'id, l'email ni le matricule)
    const { nom, prenom, dateNaissance, telephone, adresse } = dto ?? {};
    Object.assign(
      etudiant,
      Object.fromEntries(
        Object.entries({
          nom,
          prenom,
          dateNaissance,
          telephone,
          adresse,
        }).filter(([, v]) => v !== undefined),
      ),
    );
    return etudiant;
  }

  /**
   * Feature 4 — Attribuer un matricule (consommée par Inscription
   * au moment où l'admin valide l'inscription).
   *
   * C'est le service Étudiant qui GÉNÈRE le matricule, car le matricule
   * fait partie des données de l'étudiant (il en est le propriétaire).
   * Si l'étudiant a déjà un matricule, on le garde (opération idempotente).
   */
  attribuerMatricule(id: number): Etudiant {
    const etudiant = this.findOne(id);
    if (!etudiant.matricule) {
      this.compteurMatricule++;
      const annee = new Date().getFullYear();
      etudiant.matricule = `ETU-${annee}-${String(this.compteurMatricule).padStart(4, '0')}`;
    }
    return etudiant;
  }

  /** Feature 7 — Supprimer un étudiant (admin). */
  remove(id: number): void {
    this.findOne(id); // lève 404 si inexistant
    this.etudiants = this.etudiants.filter((e) => e.id !== id);
  }
}
