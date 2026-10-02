// Shared API envelope matching Api/Common/ApiResponse.cs
export interface ApiResponse<T> {
  message: string;
  errors?: Record<string, string[]> | null;
  data?: T | null;
}

export interface PagedList<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}
