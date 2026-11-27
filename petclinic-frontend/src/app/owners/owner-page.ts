import { components } from '../generated/api-types';
import { Owner } from './owner';

export type OwnerPage = Omit<components['schemas']['OwnerPageDto'], 'content'> & {
  content: Owner[];
};

export type OwnerSortColumn = 'name' | 'city';
export type OwnerSortDirection = 'asc' | 'desc';

/** The Owners grid's state, as kept in the URL; the backend rejects any other size or sort. */
export interface OwnerQuery {
  lastName: string;
  page: number;
  size: number;
  sort: `${OwnerSortColumn},${OwnerSortDirection}`;
}

export const PAGE_SIZES = [5, 10, 20];
export const DEFAULT_OWNER_QUERY: OwnerQuery = {lastName: '', page: 0, size: 10, sort: 'name,asc'};
