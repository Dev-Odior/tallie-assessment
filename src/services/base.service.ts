import {
  FindAttributeOptions,
  FindOptions,
  GroupOption,
  Includeable,
  Model,
  ModelStatic,
  OrderItem,
  Transaction,
  WhereOptions,
} from 'sequelize';
import {
  NotFoundError,
  UnprocessableEntityError,
} from '../errors';
import {
  PaginatedResponse,
  ReqQueryOptions,
} from '../interfaces/generic/common.interface';

class BaseService<T extends Model> {
  protected defaultModel: ModelStatic<T> = null;

  constructor(
    private model: ModelStatic<T>,
    private name: string,
  ) {
    this.defaultModel = model;
  }

  async getAll(
    whereQuery: WhereOptions<T>,
    includeables?: Includeable[],
    limit?: number,
    order?: OrderItem[],
    attributes?: FindAttributeOptions,
    group?: GroupOption,
  ): Promise<T[]> {
    const query: FindOptions<T> = {
      where: whereQuery,
      include: includeables,
    };

    if (limit) {
      query.limit = limit;
    }

    if (order) {
      query.order = order;
    }

    if (attributes) {
      query.attributes = attributes;
    }

    if (group) {
      query.group = group;
    }

    const records: T[] = await this.model.findAll(query);

    return records;
  }

  async getAllPaginated(
    whereQuery: WhereOptions<T>,
    queryOpts: ReqQueryOptions,
    includeables?: Includeable[],
    order?: OrderItem[],
    attributes?: FindAttributeOptions,
  ): Promise<PaginatedResponse<T>> {
    const { limit, offset } = queryOpts;

    const { rows: result, count: totalCount }: { rows: T[]; count: number } =
      await this.model.findAndCountAll({
        where: whereQuery,
        attributes,
        limit,
        offset,
        include: includeables,
        order: order ? order : [['createdAt', 'DESC']],
        distinct: true,
      });

    return { result, totalCount };
  }

  async get(
    whereQuery: WhereOptions<T>,
    includeables?: Includeable[],
    order?: OrderItem[],
    attributes?: FindAttributeOptions,
    group?: GroupOption,
    transaction?: Transaction,
  ): Promise<T> {
    const record: T | null = await this.model.findOne({
      where: whereQuery,
      include: includeables,
      attributes,
      group,
      order,
      transaction,
    });

    return record;
  }

  async count(
    whereQuery: WhereOptions<T>,
    includeables?: Includeable[],
  ): Promise<number> {
    const count: number = await this.model.count({
      where: whereQuery,
      include: includeables,
    });

    return count;
  }

  async getOrError(
    whereQuery: WhereOptions<T>,
    includeables?: Includeable[],
    attributes?: FindAttributeOptions,
  ): Promise<T> {
    const record: T | null = await this.model.findOne({
      where: whereQuery,
      include: includeables,
      attributes,
    });

    if (!record) {
      throw new NotFoundError(
        `This ${this.name.toLowerCase()} could not be found.`,
      );
    }

    return record as T;
  }

  async validateField(
    whereQuery: WhereOptions<T>,
    fieldName: string = 'name',
    throwError: boolean = true,
  ): Promise<T> {
    const record: T | null = await this.model.findOne({
      where: whereQuery,
    });

    if (record && throwError) {
      throw new UnprocessableEntityError(
        `A ${this.name.toLowerCase()} with this ${fieldName} already exists.`,
      );
    }

    return record;
  }

  // eslint-disable-next-line @typescript-eslint/no-shadow
  protected generateIncludeable<T extends Model>(
    model: ModelStatic<T>,
    alias: string,
    attributes?: string[],
    where?: WhereOptions<T>,
    includeables?: Includeable[],
    required?: boolean,
    order?: OrderItem[],
  ): Includeable {
    const include: Includeable = {
      model,
      as: alias,
      attributes,
      where,
      order,
      separate: order ? true : false,
      required,
      ...(includeables && { include: includeables }),
    };

    return include;
  }
}

export default BaseService;
