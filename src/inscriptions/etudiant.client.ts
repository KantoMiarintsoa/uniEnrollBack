import {
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';

/** Forme de l'étudiant telle que renvoyée par l'API du service Étudiant. */
export interface EtudiantDistant {
  id: number;
  matricule: string | null;
  nom: string;
  prenom: string;
  email: string;
  dateNaissance: string;
  telephone: string | null;
  adresse: string | null;
}

export interface NouvelEtudiant {
  nom: string;
  prenom: string;
  email: string;
  dateNaissance: string;
  telephone?: string;
  adresse?: string;
}

/**
 * ============================================================
 *  CLIENT ÉTUDIANT = la partie "CONSOMMATEUR" du service Inscription
 * ============================================================
 *
 * Toutes les fonctions de l'étudiant dont l'inscription a besoin
 * sont ici. Chaque méthode = UN appel HTTP vers le service Étudiant
 * (le fournisseur).
 *
 *   Méthode du client         Appel HTTP vers le fournisseur
 *   ------------------------  -----------------------------------
 *   rechercherParEmail()      GET   /etudiants?email=...
 *   creer()                   POST  /etudiants
 *   trouverParId()            GET   /etudiants/:id
 *   attribuerMatricule()      PATCH /etudiants/:id/matricule
 *
 * Pourquoi un client HTTP et pas un appel direct à EtudiantsService ?
 * → Pour respecter l'architecture fournisseur/consommateur d'un web service :
 *   les deux services ne partagent que leur API (le "contrat").
 *   Demain on peut déployer le service Étudiant sur un autre serveur :
 *   il suffit de changer ETUDIANT_SERVICE_URL, sans toucher au code.
 */
@Injectable()
export class EtudiantClient {
  /** Adresse du fournisseur (lue à chaque appel pour rester configurable). */
  private get baseUrl(): string {
    return (
      process.env.ETUDIANT_SERVICE_URL ??
      `http://localhost:${process.env.PORT ?? 3000}`
    );
  }

  /** GET /etudiants?email= → l'étudiant, ou null s'il n'existe pas (404). */
  async rechercherParEmail(email: string): Promise<EtudiantDistant | null> {
    return this.appeler<EtudiantDistant>(
      'GET',
      `/etudiants?email=${encodeURIComponent(email)}`,
      undefined,
      true,
    );
  }

  /** POST /etudiants → crée l'étudiant chez le fournisseur et renvoie son id. */
  async creer(data: NouvelEtudiant): Promise<EtudiantDistant> {
    return (await this.appeler<EtudiantDistant>('POST', '/etudiants', data))!;
  }

  /** GET /etudiants/:id → infos de l'étudiant, ou null s'il n'existe plus. */
  async trouverParId(id: number): Promise<EtudiantDistant | null> {
    return this.appeler<EtudiantDistant>(
      'GET',
      `/etudiants/${id}`,
      undefined,
      true,
    );
  }

  /** PATCH /etudiants/:id/matricule → le fournisseur génère le matricule. */
  async attribuerMatricule(id: number): Promise<EtudiantDistant> {
    return (await this.appeler<EtudiantDistant>(
      'PATCH',
      `/etudiants/${id}/matricule`,
    ))!;
  }

  /**
   * Fonction commune qui fait la requête HTTP et gère les erreurs.
   *
   *  - fournisseur injoignable  → 503 Service Unavailable
   *  - 404 et `nullSi404`       → renvoie null (ex : étudiant pas encore créé)
   *  - autre erreur (400, 409…) → on renvoie la même erreur au front
   */
  private async appeler<T>(
    methode: 'GET' | 'POST' | 'PATCH',
    chemin: string,
    corps?: unknown,
    nullSi404 = false,
  ): Promise<T | null> {
    let reponse: Response;
    try {
      reponse = await fetch(`${this.baseUrl}${chemin}`, {
        method: methode,
        headers: { 'Content-Type': 'application/json' },
        body: corps === undefined ? undefined : JSON.stringify(corps),
      });
    } catch {
      throw new ServiceUnavailableException(
        'Le service Étudiant est indisponible, réessayez plus tard',
      );
    }

    if (reponse.status === 404 && nullSi404) {
      return null;
    }

    const contenu = (await reponse.json().catch(() => null)) as unknown;
    if (!reponse.ok) {
      // On propage l'erreur du fournisseur (même code, même message)
      throw new HttpException(
        (contenu as Record<string, unknown> | null) ??
          'Erreur du service Étudiant',
        reponse.status,
      );
    }
    return contenu as T;
  }
}
