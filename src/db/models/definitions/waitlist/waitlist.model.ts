import {
  Model,
  InferAttributes,
  InferCreationAttributes,
  CreationOptional,
  Sequelize,
  DataTypes,
} from 'sequelize';
import { registry } from '../../model-registry';
import { WaitlistAttributeI } from '../../../../interfaces';
import { WaitlistStatusEnum } from '../../../../enums';

class Waitlist
  extends Model<InferAttributes<Waitlist>, InferCreationAttributes<Waitlist>>
  implements WaitlistAttributeI
{
  declare id: CreationOptional<number>;
  declare restaurantId: number;
  declare customerName: string;
  declare customerEmail: string;
  declare partySize: number;
  declare requestedDateWithTime: Date;
  declare status: WaitlistStatusEnum;

  public readonly createdAt?: CreationOptional<Date>;
  public readonly updatedAt?: CreationOptional<Date>;
}

export function init(connection: Sequelize) {
  Waitlist.init(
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
      requestedDateWithTime: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM(...Object.values(WaitlistStatusEnum)),
        allowNull: false,
        defaultValue: WaitlistStatusEnum.WAITING,
      },
    },
    {
      tableName: 'waitlists',
      sequelize: connection,
      indexes: [
        {
          name: 'waitlists_idx1',
          fields: ['restaurantId', 'status'],
        },
        {
          name: 'waitlists_idx2',
          fields: ['requestedDateWithTime'],
        },
      ],
    },
  );
}

export function associate() {
  const Restaurant = registry.getModel('Restaurant');

  Waitlist.belongsTo(Restaurant, {
    foreignKey: 'restaurantId',
    as: 'restaurant',
    onDelete: 'CASCADE',
  });
}

registry.register({
  name: 'Waitlist',
  model: Waitlist,
  init,
  associate,
});

export default Waitlist;
