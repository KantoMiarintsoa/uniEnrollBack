import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { EtudiantsService } from './etudiants.service';
import {
  CreateEtudiantDto,
  UpdateEtudiantDto,
} from './dto/create-etudiant.dto';

/**
 * CONTROLLER ÉTUDIANT = l'API REST que le service Étudiant FOURNIT.
 *
 * Chaque méthode = une route HTTP = une "feature" exposée.
 * Le controller ne fait que recevoir la requête et déléguer au service.
 *
 *  Méthode  Route                          Consommée par
 *  -------  -----------------------------  ----------------------
 *  POST     /etudiants                     Inscription
 *  GET      /etudiants?email=              Inscription (anti-doublon)
 *  GET      /etudiants/:id                 Inscription
 *  PATCH    /etudiants/:id/matricule       Inscription (validation)
 *  PATCH    /etudiants/:id                 Front étudiant
 *  GET      /etudiants                     Front admin
 *  DELETE   /etudiants/:id                 Front admin
 */
@Controller('etudiants')
export class EtudiantsController {
  constructor(private readonly etudiantsService: EtudiantsService) {}

  @Post()
  create(@Body() dto: CreateEtudiantDto) {
    return this.etudiantsService.create(dto);
  }

  /**
   * GET /etudiants            → liste complète
   * GET /etudiants?email=x@y  → l'étudiant qui a cet email (404 sinon)
   */
  @Get()
  findAll(@Query('email') email?: string) {
    if (email) {
      const etudiant = this.etudiantsService.findByEmail(email);
      if (!etudiant) {
        throw new NotFoundException(`Aucun étudiant avec l'email ${email}`);
      }
      return etudiant;
    }
    return this.etudiantsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.etudiantsService.findOne(id);
  }

  // Déclarée AVANT ':id' générique pour éviter toute ambiguïté de route
  @Patch(':id/matricule')
  attribuerMatricule(@Param('id', ParseIntPipe) id: number) {
    return this.etudiantsService.attribuerMatricule(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEtudiantDto,
  ) {
    return this.etudiantsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    this.etudiantsService.remove(id);
  }
}
