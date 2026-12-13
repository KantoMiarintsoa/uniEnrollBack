import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { EtudiantsModule } from './etudiants/etudiants.module';
import { InscriptionsModule } from './inscriptions/inscriptions.module';

/**
 * Les deux services tournent dans la même application pour simplifier,
 * mais ils ne communiquent QUE par HTTP (Inscription → Étudiant).
 * On pourrait les séparer en deux applications sans changer leur code.
 */
@Module({
  imports: [EtudiantsModule, InscriptionsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
