import { Module } from '@nestjs/common';
import { InscriptionsController } from './inscriptions.controller';
import { InscriptionsService } from './inscriptions.service';
import { EtudiantClient } from './etudiant.client';

/**
 * Module Inscription (CONSOMMATEUR de Étudiant).
 * Remarque : il n'importe PAS EtudiantsModule. Le seul lien avec
 * le service Étudiant est EtudiantClient, qui passe par HTTP.
 */
@Module({
  controllers: [InscriptionsController],
  providers: [InscriptionsService, EtudiantClient],
})
export class InscriptionsModule {}
