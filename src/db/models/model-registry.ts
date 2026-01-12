import { Sequelize } from 'sequelize';
import { logger } from '../../config';

interface ModelDefinition {
  name: string;
  model: any;
  init: (connection: Sequelize) => void;
  associate?: () => void;
}

class ModelRegistry {
  private models: ModelDefinition[] = [];

  private initialized = false;

  register(modelDef: ModelDefinition) {
    // Check for duplicate registrations //
    if (this.models.find((m) => m.name === modelDef.name)) {
      logger.warn(`Model ${modelDef.name} has already been registered`);
      return this;
    }

    this.models.push(modelDef);
    return this;
  }

  initializeAll(connection: Sequelize) {
    if (this.initialized) {
      logger.warn('Models have already been initialized');
      return;
    }

    // Initialize models in the correct order (if dependencies exist) //
    this.models.forEach((def) => {
      try {
        def.init(connection);
      } catch (error) {
        logger.error(error, `Failed to initialize model ${def.name}:`);
        throw error;
      }
    });

    this.initialized = true;
  }

  associateAll() {
    if (!this.initialized) {
      throw new Error(
        'Models must be initialized before associations can be created',
      );
    }

    this.models.forEach((def) => {
      try {
        // Check if the model has an associate method before calling it //
        if (typeof def.associate === 'function') {
          def.associate();
        } else {
          logger.warn(`Model ${def.name} does not have an associate method`);
        }
      } catch (error) {
        logger.error(error, `Failed to associate model ${def.name}:`);
        throw error;
      }
    });
  }

  getModel(name: string) {
    const modelDef = this.models.find((m) => m.name === name);
    return modelDef?.model;
  }

  getAllModels() {
    return this.models.reduce(
      (acc, def) => {
        acc[def.name] = def.model;
        return acc;
      },
      {} as Record<string, any>,
    );
  }
}

export const registry = new ModelRegistry();
