export const NATS_SUBJECTS = {
    GRANT: 'permissions.grant',
    REVOKE: 'permissions.revoke',
    CHECK: 'permissions.check',
    LIST: 'permissions.list',
  };

export enum ErrorCode {
    API_KEY_NOT_FOUND = 'api_key_not_found',
    DB_ERROR = 'db_error',
    CACHE_ERROR = 'cache_error',
    INVALID_PAYLOAD = 'invalid_payload',
    UNKNOWN_ERROR = 'unknown_error',
  }

export interface StatusOkResponse {
    status: 'ok';
  }

export interface ErrorResponse {
    error: {
      code: ErrorCode;
      message: string;
    };
  }
  
export interface GrantRequest {
    apiKey: string;
    module: string;
    action: string;
  }
export type GrantResponse = StatusOkResponse | ErrorResponse;

export interface RevokeRequest {
    apiKey: string;
    module: string;
    action: string;
  }
export type RevokeResponse = StatusOkResponse | ErrorResponse;

export interface CheckRequest {
    apiKey: string;
    module: string;
    action: string;
  }
export interface CheckResponseSuccess {
    allowed: boolean;
  }
export type CheckResponse = CheckResponseSuccess | ErrorResponse;

export interface ListRequest {
    apiKey: string;
  }
export interface Permission {
    module: string;
    action: string;
  }
export interface ListResponseSuccess {
    permissions: Permission[];
  }
export type ListResponse = ListResponseSuccess | ErrorResponse;