import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import type { InscriptionDetaillee } from './../src/inscriptions/inscriptions.service';
import type { Etudiant } from './../src/etudiants/etudiant.entity';

// Types des réponses JSON (pour un accès typé à res.body)
type Detail = InscriptionDetaillee;

/**
 * Scénario complet : le service Inscription (consommateur) appelle
 * réellement le service Étudiant (fournisseur) en HTTP.
 */
describe('Inscription ↔ Étudiant (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // Vrai serveur HTTP sur un port libre, pour que EtudiantClient puisse l'appeler
    await app.listen(0);
    process.env.ETUDIANT_SERVICE_URL = await app.getUrl();
  });

  afterAll(async () => {
    await app.close();
    delete process.env.ETUDIANT_SERVICE_URL;
  });

  const nouvelleInscription = {
    nom: 'Rakoto',
    prenom: 'Jean',
    email: 'jean.rakoto@mail.com',
    dateNaissance: '2005-04-12',
    filiere: 'Informatique',
    niveau: 'L1',
  };

  it("crée l'étudiant chez le fournisseur puis l'inscription (EN_ATTENTE)", async () => {
    const res = await request(app.getHttpServer())
      .post('/inscriptions')
      .send(nouvelleInscription)
      .expect(201);

    expect((res.body as Detail).statut).toBe('EN_ATTENTE');
    expect((res.body as Detail).etudiant?.email).toBe('jean.rakoto@mail.com');
    expect((res.body as Detail).etudiant?.matricule).toBeNull();

    // L'étudiant existe bien dans le service Étudiant
    const etu = await request(app.getHttpServer())
      .get(`/etudiants/${(res.body as Detail).etudiantId}`)
      .expect(200);
    expect((etu.body as Etudiant).nom).toBe('Rakoto');
  });

  it('refuse une 2e inscription active la même année (409)', async () => {
    await request(app.getHttpServer())
      .post('/inscriptions')
      .send(nouvelleInscription)
      .expect(409);
  });

  it('valide → le fournisseur attribue un matricule', async () => {
    const res = await request(app.getHttpServer())
      .patch('/inscriptions/1/valider')
      .expect(200);

    expect((res.body as Detail).statut).toBe('VALIDEE');
    expect((res.body as Detail).etudiant?.matricule).toMatch(
      /^ETU-\d{4}-0001$/,
    );
  });

  it('refuse de rejeter une inscription déjà validée (400)', async () => {
    await request(app.getHttpServer())
      .patch('/inscriptions/1/rejeter')
      .send({ motif: 'Dossier incomplet' })
      .expect(400);
  });

  it('rejette une autre inscription avec motif', async () => {
    const cree = await request(app.getHttpServer())
      .post('/inscriptions')
      .send({
        ...nouvelleInscription,
        email: 'marie@mail.com',
        prenom: 'Marie',
      })
      .expect(201);

    const res = await request(app.getHttpServer())
      .patch(`/inscriptions/${(cree.body as Detail).id}/rejeter`)
      .send({ motif: 'Relevé de notes manquant' })
      .expect(200);

    expect((res.body as Detail).statut).toBe('REJETEE');
    expect((res.body as Detail).motifRejet).toBe('Relevé de notes manquant');
  });

  it("propage l'erreur 400 du fournisseur si les infos étudiant manquent", async () => {
    await request(app.getHttpServer())
      .post('/inscriptions')
      .send({ email: 'incomplet@mail.com', filiere: 'Maths', niveau: 'L1' })
      .expect(400);
  });

  it("liste les inscriptions filtrées par statut, avec l'étudiant", async () => {
    const res = await request(app.getHttpServer())
      .get('/inscriptions?statut=VALIDEE')
      .expect(200);

    expect(res.body).toHaveLength(1);
    expect((res.body as Detail[])[0].etudiant?.prenom).toBe('Jean');
  });
});
