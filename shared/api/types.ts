export interface ApiResponse<T> {
  code: string;
  message: string;
  data: T;
  errors?: FieldErrorDetail[];
}

// 서버 원형의 rejectedValue 에는 비밀번호도 입력값 그대로 실려 오므로 평문이 흘러갈 타입 경로를 두지 않는다
export interface FieldErrorDetail {
  field: string;
  reason: string;
}

export interface PaginationMeta {
  page: number;
  perPage: number;
  total: number;
  totalPage: number;
}

export interface PaginatedData<T> {
  list: T[];
  pagination: PaginationMeta;
}
