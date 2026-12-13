import { Module } from '@nestjs/common';
import { EtudiantsController } from './etudiants.controller';
import { EtudiantsService } from './etudiants.service';

/**
 * Module Étudiant (FOURNISSEUR).
 * Remarque : il n'exporte rien et n'importe rien. Le module Inscription
 * ne l'utilise PAS directement en code : il passe par l'API HTTP,
 * comme le ferait un vrai service séparé.
 */
@Module({
  controllers: [EtudiantsController],
  providers: [EtudiantsService],
})
export class EtudiantsModule {}
