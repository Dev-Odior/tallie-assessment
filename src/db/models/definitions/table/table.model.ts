import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from 'sequelize';
import { registry } from '../../model-registry';
import { TableAttributeI } from '../../../../interfaces';
import { Reservation } from '../reservation';

class Table
  extends Model<InferAttributes<Table>, InferCreationAttributes<Table>>
  implements TableAttributeI
{
  declare id: CreationOptional<number>;
  declare restaurantId: number;
  declare tableNumber: number;
  declare capacity: number;

  public readonly createdAt?: CreationOptional<Date>;
  public readonly updatedAt?: CreationOptional<Date>;
  public readonly reservations?: Reservation[];
}

export function init(connection: Sequelize) {
  Table.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      restaurantId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      tableNumber: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      capacity: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      tableName: 'tables',
      sequelize: connection,
      indexes: [
        {
          unique: true,
          name: 'tables_idx1',
          fields: ['restaurantId', 'tableNumber'],
        },
      ],
    },
  );
}

export function associate() {
  const Restaurant = registry.getModel('Restaurant');
  const Reservation = registry.getModel('Reservation');

  Table.belongsTo(Restaurant, {
    foreignKey: 'restaurantId',
    as: 'restaurant',
    onDelete: 'CASCADE',
  });

  Table.hasMany(Reservation, {
    foreignKey: 'tableId',
    as: 'reservations',
    onDelete: 'CASCADE',
  });
}

registry.register({
  name: 'Table',
  model: Table,
  init,
  associate,
});

export default Table;
