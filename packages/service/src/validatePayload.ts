import { JSONCodec, Msg } from 'nats';
import { AppError } from './errors';
import { ErrorCode, GrantRequest, ListRequest } from '@project/types';

const jc = JSONCodec();

export function decodeOrThrow(msg: Msg): unknown {
    if (msg.data.length === 0) {
      throw new AppError(ErrorCode.INVALID_PAYLOAD, "Тело запроса не может быть пустым.");
    }
    try {
      return jc.decode(msg.data);
    } catch (error) {
      throw new AppError(ErrorCode.INVALID_PAYLOAD, 'Некорректный формат JSON в теле запроса.');
    }
}

export function validateGrantPayload(data: any): asserts data is GrantRequest {
    if (!data?.apiKey || typeof data.apiKey !== 'string') {
        throw new AppError(ErrorCode.INVALID_PAYLOAD, 'Поле apiKey отсутствует или имеет неверный тип.');
    }
    if (!data.module || typeof data.module !== 'string') {
        throw new AppError(ErrorCode.INVALID_PAYLOAD, 'Поле module отсутствует или имеет неверный тип.');
    }
    if (!data.action || typeof data.action !== 'string') {
        throw new AppError(ErrorCode.INVALID_PAYLOAD, 'Поле action отсутствует или имеет неверный тип.');
    }
}

export function validateListPayload(data: any): asserts data is ListRequest {
    if (!data?.apiKey || typeof data.apiKey !== 'string') {
        throw new AppError(ErrorCode.INVALID_PAYLOAD, 'Поле apiKey отсутствует или имеет неверный тип.');
    }
}