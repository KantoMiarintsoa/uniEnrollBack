import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { InscriptionsService } from './inscriptions.service';
import { StatutInscription } from './inscription.entity';
import {
  CreateInscriptionDto,
  RejeterInscriptionDto,
} from './dto/create-inscription.dto';

/**
 * CONTROLLER INSCRIPTION = l'API que le service Inscription FOURNIT au front.
 *
 *  Méthode  Route                          Utilisateur
 *  -------  -----------------------------  ------------------
 *  POST     /inscriptions                  Étudiant
 *  GET      /inscriptions/:id              Étudiant, Admin
 *  GET      /inscriptions?etudiantId=      Étudiant
 *  GET      /inscriptions?statut=&filiere= Admin
 *  PATCH    /inscriptions/:id/valider      Admin
 *  PATCH    /inscriptions/:id/rejeter      Admin
 *  PATCH    /inscriptions/:id/annuler      Étudiant, Admin
 */
@Controller('inscriptions')
export class InscriptionsController {
  constructor(private readonly inscriptionsService: InscriptionsService) {}

  @Post()
  create(@Body() dto: CreateInscriptionDto) {
    return this.inscriptionsService.create(dto);
  }

  @Get()
  findAll(
    @Query('statut') statut?: StatutInscription,
    @Query('filiere') filiere?: string,
    @Query('etudiantId') etudiantId?: string,
  ) {
    return this.inscriptionsService.findAll({
      statut,
      filiere,
      etudiantId: etudiantId ? Number(etudiantId) : undefined,
    });
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.inscriptionsService.findOne(id);
  }

  @Patch(':id/valider')
  valider(@Param('id', ParseIntPipe) id: number) {
    return this.inscriptionsService.valider(id);
  }

  @Patch(':id/rejeter')
  rejeter(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RejeterInscriptionDto,
  ) {
    return this.inscriptionsService.rejeter(id, dto);
  }

  @Patch(':id/annuler')
  annuler(@Param('id', ParseIntPipe) id: number) {
    return this.inscriptionsService.annuler(id);
  }
}
