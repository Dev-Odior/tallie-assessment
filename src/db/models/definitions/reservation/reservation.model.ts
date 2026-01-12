import {
  Model,
  InferAttributes,
  InferCreationAttributes,
  CreationOptional,
  DataTypes,
  Sequelize,
} from 'sequelize';
import { registry } from '../../model-registry';
import { ReservationAttributeI } from '../../../../interfaces';
import { ReservationStatusEnum } from '../../../../enums';

class Reservation
  extends Model<
    InferAttributes<Reservation>,
    InferCreationAttributes<Reservation>
  >
  implements ReservationAttributeI
{
  declare id: CreationOptional<number>;
  declare restaurantId: number;
  declare tableId: number;
  declare customerName: string;
  declare customerEmail: string;
  declare partySize: number;
  declare reservationDateWithTime: Date;
  declare durationMinutes: number;
  declare status: ReservationStatusEnum;

  public readonly createdAt?: CreationOptional<Date>;
  public readonly updatedAt?: CreationOptional<Date>;
}

export function init(connection: Sequelize) {
  Reservation.init(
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
      tableId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      customerName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      customerEmail: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      partySize: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      reservationDateWithTime: {
        type: DataTypes.DATE,
        allowNull: false,
      },

      durationMinutes: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      status: {
        type: DataTypes.ENUM(...Object.values(ReservationStatusEnum)),
        allowNull: false,
        defaultValue: 'pending',
      },
    },
    {
      tableName: 'reservations',
      sequelize: connection,
      indexes: [
        {
          name: 'reservations_idx1',
          fields: ['restaurantId', 'reservationDateWithTime'],
        },
        {
          name: 'reservations_idx2',
          fields: ['tableId', 'reservationDateWithTime'],
        },
        {
          name: 'reservations_idx3',
          fields: ['status'],
        },
      ],
    },
  );
}

export function associate() {
  const Restaurant = registry.getModel('Restaurant');
  const Table = registry.getModel('Table');

  Reservation.belongsTo(Restaurant, {
    foreignKey: 'restaurantId',
    as: 'restaurant',
    onDelete: 'CASCADE',
  });

  Reservation.belongsTo(Table, {
    foreignKey: 'tableId',
    as: 'table',
    onDelete: 'CASCADE',
  });
}

registry.register({
  name: 'Reservation',
  model: Reservation,
  init,
  associate,
});

export default Reservation;
