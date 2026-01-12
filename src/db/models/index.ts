import { Sequelize } from 'sequelize';
import { registry } from './model-registry';

export * from './definitions';

export function init(connection: Sequelize) {
  registry.initializeAll(connection);

  registry.associateAll();

  return registry.getAllModels();
}
