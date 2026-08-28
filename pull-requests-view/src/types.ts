export type PrState = 'open' | 'closed' | 'draft' | 'merged';
export type CiStatus = 'passing' | 'failing' | 'none';

export interface PullRequest {
  id: number;
  number: number;
  title: string;
  author: string;
  openedAt: string;
  state: PrState;
  reviewStatus: string;
  ci: CiStatus;
  archived: boolean;
}
