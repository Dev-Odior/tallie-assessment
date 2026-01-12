import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from 'sequelize';
import { RestaurantAttributeI } from '../../../../interfaces';
import { registry } from '../../model-registry';

class Restaurant
  extends Model<
    InferAttributes<Restaurant>,
    InferCreationAttributes<Restaurant>
  >
  implements RestaurantAttributeI
{
  declare id: CreationOptional<number>;
  declare name: string;
  declare openingTime: string;
  declare closingTime: string;
  declare totalTables: number;
  declare daysOpen: number[];

  public readonly createdAt?: CreationOptional<Date>;
  public readonly updatedAt?: CreationOptional<Date>;
}

export function init(connection: Sequelize) {
  Restaurant.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      openingTime: {
        type: DataTypes.TIME,
        allowNull: false,
      },
      closingTime: {
        type: DataTypes.TIME,
        allowNull: false,
      },
      totalTables: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      daysOpen: {
        type: DataTypes.ARRAY(DataTypes.SMALLINT),
        allowNull: false,
        defaultValue: [],
      },
    },
    {
      tableName: 'restaurants',
      sequelize: connection,
      indexes: [
        {
          name: 'restaurants_idx1',
          fields: ['name'],
        },
      ],
    },
  );
}

export function associate() {
  const Table = registry.getModel('Table');

  const Reservation = registry.getModel('Reservation');

  const Waitlist = registry.getModel('Waitlist');

  Restaurant.hasMany(Table, {
    foreignKey: 'restaurantId',
    as: 'tables',
    onDelete: 'CASCADE',
  });

  Restaurant.hasMany(Reservation, {
    foreignKey: 'restaurantId',
    as: 'reservations',
  });

  Restaurant.hasMany(Waitlist, {
    foreignKey: 'restaurantId',
    as: 'waitlists',
  });
}

registry.register({
  name: 'Restaurant',
  model: Restaurant,
  init,
  associate,
});

export default Restaurant;
