// Shared API envelope matching Api/Common/ApiResponse.cs (camelCased by ASP.NET)
export interface ApiResponse<T> {
  message: string;
  errors?: Record<string, string[]> | string | null;
  data?: T | null;
}

// Matches Application/Common/Pagination/PagedList.cs + Pagination.cs (camelCased)
export interface PagedList<T> {
  items: T[];
  pagination: {
    totalCount: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
    hasPreviousPage: boolean;
    hasNextPage: boolean;
  };
}

type Baseresponse = { id: string };
