/**
 * Dependency Injection Container
 * Clean Architecture - Infrastructure Layer
 * 
 * Tüm bağımlılıkları yönetir (Dependency Inversion Principle)
 * Singleton pattern ile tek instance kullanır
 */

import { db } from '../firebase-config.js';

// Repositories
import { FirebaseUlkeRepository } from '../data/repositories/FirebaseUlkeRepository.js';
import { FirebaseIlRepository } from '../data/repositories/FirebaseIlRepository.js';
import { FirebaseIlceRepository } from '../data/repositories/FirebaseIlceRepository.js';
import { FirebaseHaritaRepository } from '../data/repositories/FirebaseHaritaRepository.js';

// Ulke Use Cases
import { GetAllUlkeler } from '../domain/usecases/ulke/GetAllUlkeler.js';
import { GetUlkeById } from '../domain/usecases/ulke/GetUlkeById.js';
import { CreateUlke } from '../domain/usecases/ulke/CreateUlke.js';
import { UpdateUlke } from '../domain/usecases/ulke/UpdateUlke.js';
import { DeleteUlke } from '../domain/usecases/ulke/DeleteUlke.js';

// Il Use Cases
import { GetAllIller } from '../domain/usecases/il/GetAllIller.js';
import { GetIlById } from '../domain/usecases/il/GetIlById.js';
import { GetIllerByUlkeId } from '../domain/usecases/il/GetIllerByUlkeId.js';
import { CreateIl } from '../domain/usecases/il/CreateIl.js';
import { UpdateIl } from '../domain/usecases/il/UpdateIl.js';
import { DeleteIl } from '../domain/usecases/il/DeleteIl.js';

// Ilce Use Cases
import { GetAllIlceler } from '../domain/usecases/ilce/GetAllIlceler.js';
import { GetIlceById } from '../domain/usecases/ilce/GetIlceById.js';
import { GetIlcelerByIlId } from '../domain/usecases/ilce/GetIlcelerByIlId.js';
import { CreateIlce } from '../domain/usecases/ilce/CreateIlce.js';
import { UpdateIlce } from '../domain/usecases/ilce/UpdateIlce.js';
import { DeleteIlce } from '../domain/usecases/ilce/DeleteIlce.js';

// Harita Use Cases
import { GetHaritaEslesme } from '../domain/usecases/harita/GetHaritaEslesme.js';
import { SaveHaritaEslesme } from '../domain/usecases/harita/SaveHaritaEslesme.js';

class DIContainer {
  constructor() {
    this._repositories = {};
    this._useCases = {};
    this._initialize();
  }

  _initialize() {
    // Repositories (Singleton)
    this._repositories.ulke = new FirebaseUlkeRepository(db);
    this._repositories.il = new FirebaseIlRepository(db);
    this._repositories.ilce = new FirebaseIlceRepository(db);
    this._repositories.harita = new FirebaseHaritaRepository(db);

    // Ulke Use Cases
    this._useCases.getAllUlkeler = new GetAllUlkeler(this._repositories.ulke);
    this._useCases.getUlkeById = new GetUlkeById(this._repositories.ulke);
    this._useCases.createUlke = new CreateUlke(this._repositories.ulke);
    this._useCases.updateUlke = new UpdateUlke(this._repositories.ulke);
    this._useCases.deleteUlke = new DeleteUlke(
      this._repositories.ulke,
      this._repositories.il
    );

    // Il Use Cases
    this._useCases.getAllIller = new GetAllIller(this._repositories.il);
    this._useCases.getIlById = new GetIlById(this._repositories.il);
    this._useCases.getIllerByUlkeId = new GetIllerByUlkeId(this._repositories.il);
    this._useCases.createIl = new CreateIl(
      this._repositories.il,
      this._repositories.ulke
    );
    this._useCases.updateIl = new UpdateIl(
      this._repositories.il,
      this._repositories.ulke
    );
    this._useCases.deleteIl = new DeleteIl(
      this._repositories.il,
      this._repositories.ilce
    );

    // Ilce Use Cases
    this._useCases.getAllIlceler = new GetAllIlceler(this._repositories.ilce);
    this._useCases.getIlceById = new GetIlceById(this._repositories.ilce);
    this._useCases.getIlcelerByIlId = new GetIlcelerByIlId(this._repositories.ilce);
    this._useCases.createIlce = new CreateIlce(
      this._repositories.ilce,
      this._repositories.il
    );
    this._useCases.updateIlce = new UpdateIlce(
      this._repositories.ilce,
      this._repositories.il
    );
    this._useCases.deleteIlce = new DeleteIlce(
      this._repositories.ilce,
      this._repositories.harita
    );

    // Harita Use Cases
    this._useCases.getHaritaEslesme = new GetHaritaEslesme(this._repositories.harita);
    this._useCases.saveHaritaEslesme = new SaveHaritaEslesme(
      this._repositories.harita,
      this._repositories.ilce
    );
  }

  // Public getters for use cases
  get ulke() {
    return {
      getAll: () => this._useCases.getAllUlkeler,
      getById: () => this._useCases.getUlkeById,
      create: () => this._useCases.createUlke,
      update: () => this._useCases.updateUlke,
      delete: () => this._useCases.deleteUlke,
    };
  }

  get il() {
    return {
      getAll: () => this._useCases.getAllIller,
      getById: () => this._useCases.getIlById,
      getByUlkeId: () => this._useCases.getIllerByUlkeId,
      create: () => this._useCases.createIl,
      update: () => this._useCases.updateIl,
      delete: () => this._useCases.deleteIl,
    };
  }

  get ilce() {
    return {
      getAll: () => this._useCases.getAllIlceler,
      getById: () => this._useCases.getIlceById,
      getByIlId: () => this._useCases.getIlcelerByIlId,
      create: () => this._useCases.createIlce,
      update: () => this._useCases.updateIlce,
      delete: () => this._useCases.deleteIlce,
    };
  }

  get harita() {
    return {
      get: () => this._useCases.getHaritaEslesme,
      save: () => this._useCases.saveHaritaEslesme,
    };
  }
}

// Singleton instance
let container = null;

export function getContainer() {
  if (!container) {
    container = new DIContainer();
  }
  return container;
}
