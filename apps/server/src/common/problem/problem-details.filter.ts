import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";

type ProblemRequest = {
  method: string;
  url?: string;
  originalUrl?: string;
  headers: Record<string, string | string[] | undefined>;
};

type ProblemResponse = {
  status: (code: number) => ProblemResponse;
  type: (contentType: string) => ProblemResponse;
  json: (body: unknown) => ProblemResponse;
};
import {
  HTTP_STATUS_TITLE,
  INTERNAL_ERROR_CODE,
  PROBLEM_TYPE_ABOUT_BLANK,
  type ProblemDetails,
  type ProblemFieldError,
} from "@ticket-booking/types";
import { ProblemException } from "./problem.exception";

function getStatusCodeTitle(status: number): string {
  return HTTP_STATUS_TITLE[status] ?? "Error";
}

function defaultCodeForStatus(status: number): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return INTERNAL_ERROR_CODE.BAD_REQUEST;
    case HttpStatus.UNAUTHORIZED:
      return INTERNAL_ERROR_CODE.UNAUTHORIZED;
    case HttpStatus.FORBIDDEN:
      return INTERNAL_ERROR_CODE.FORBIDDEN;
    case HttpStatus.NOT_FOUND:
      return INTERNAL_ERROR_CODE.NOT_FOUND;
    case HttpStatus.CONFLICT:
      return INTERNAL_ERROR_CODE.CONFLICT;
    case HttpStatus.TOO_MANY_REQUESTS:
      return INTERNAL_ERROR_CODE.TOO_MANY_REQUESTS;
    case HttpStatus.SERVICE_UNAVAILABLE:
      return INTERNAL_ERROR_CODE.SERVICE_UNAVAILABLE;
    default:
      return status >= 500
        ? INTERNAL_ERROR_CODE.INTERNAL_SERVER_ERROR
        : INTERNAL_ERROR_CODE.BAD_REQUEST;
  }
}

function asProblemFieldErrors(value: unknown): ProblemFieldError[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const errors = value.filter(
    (item): item is ProblemFieldError =>
      !!item &&
      typeof item === "object" &&
      typeof (item as ProblemFieldError).detail === "string" &&
      typeof (item as ProblemFieldError).pointer === "string",
  );
  return errors.length > 0 ? errors : undefined;
}

function getRequestPath(request: ProblemRequest): string {
  // Path only, per decision.
  return request.originalUrl?.split("?")[0] || request.url?.split("?")[0] || "/";
}

function getTraceId(request: ProblemRequest): string {
  const header = request.headers["x-request-id"];
  if (typeof header === "string" && header.trim()) return header;
  if (Array.isArray(header) && typeof header[0] === "string" && header[0].trim()) return header[0];
  return randomUUID();
}

function normalizeHttpException(exception: HttpException, request: ProblemRequest): ProblemDetails {
  const status = exception.getStatus();
  const response = exception.getResponse();
  const traceId = getTraceId(request);
  const instance = getRequestPath(request);

  if (exception instanceof ProblemException) {
    return {
      type: exception.problem.type ?? PROBLEM_TYPE_ABOUT_BLANK,
      title: exception.problem.title ?? getStatusCodeTitle(status),
      status,
      detail: exception.problem.detail,
      instance,
      code: exception.problem.code,
      timestamp: new Date().toISOString(),
      traceId: exception.problem.traceId ?? traceId,
      errors: exception.problem.errors,
    };
  }

  if (typeof response === "string") {
    return {
      type: PROBLEM_TYPE_ABOUT_BLANK,
      title: getStatusCodeTitle(status),
      status,
      detail: response,
      instance,
      code: defaultCodeForStatus(status),
      timestamp: new Date().toISOString(),
      traceId,
    };
  }

  const body = (response ?? {}) as Record<string, unknown>;
  const bodyErrors = asProblemFieldErrors(body.errors);
  const message = body.message;
  const detail =
    typeof body.detail === "string"
      ? body.detail
      : typeof message === "string"
        ? message
        : Array.isArray(message)
          ? message.filter((m): m is string => typeof m === "string").join("; ")
          : exception.message;

  return {
    type: typeof body.type === "string" ? body.type : PROBLEM_TYPE_ABOUT_BLANK,
    title: typeof body.title === "string" ? body.title : getStatusCodeTitle(status),
    status,
    detail: typeof detail === "string" && detail.length > 0 ? detail : undefined,
    instance: typeof body.instance === "string" ? body.instance : instance,
    code: typeof body.code === "string" ? body.code : defaultCodeForStatus(status),
    timestamp: typeof body.timestamp === "string" ? body.timestamp : new Date().toISOString(),
    traceId: typeof body.traceId === "string" ? body.traceId : traceId,
    errors: bodyErrors,
  };
}

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<ProblemResponse>();
    const request = ctx.getRequest<ProblemRequest>();

    const problem = this.toProblemDetails(exception, request);

    if (problem.status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} ${problem.status} ${problem.code}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else {
      this.logger.warn(
        `${request.method} ${request.url} ${problem.status} ${problem.code}: ${problem.detail ?? problem.title}`,
      );
    }

    response.status(problem.status).type("application/problem+json").json(problem);
  }

  private toProblemDetails(exception: unknown, request: ProblemRequest): ProblemDetails {
    if (exception instanceof HttpException) {
      return normalizeHttpException(exception, request);
    }

    const traceId = getTraceId(request);
    return {
      type: PROBLEM_TYPE_ABOUT_BLANK,
      title: getStatusCodeTitle(HttpStatus.INTERNAL_SERVER_ERROR),
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      detail: "An unexpected error occurred.",
      instance: getRequestPath(request),
      code: INTERNAL_ERROR_CODE.INTERNAL_SERVER_ERROR,
      timestamp: new Date().toISOString(),
      traceId,
    };
  }
}
