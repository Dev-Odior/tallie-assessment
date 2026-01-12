import { ReqQueryOptions } from '../../interfaces/generic/common.interface';

declare module 'express' {
  export interface Request {
    queryOpts?: ReqQueryOptions;
    paramIds?: {
      [key: string]: number;
    };
  }
}
