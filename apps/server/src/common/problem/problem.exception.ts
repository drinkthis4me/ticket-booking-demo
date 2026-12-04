import { HttpException, HttpStatus } from "@nestjs/common";
import {
  HTTP_STATUS_TITLE,
  PROBLEM_TYPE_ABOUT_BLANK,
  type InternalErrorCode,
  type ProblemDetails,
  type ProblemFieldError,
} from "@ticket-booking/types";

export interface ProblemExceptionOptions {
  status: number;
  code: InternalErrorCode | string;
  detail?: string;
  title?: string;
  type?: string;
  instance?: string;
  traceId?: string;
  errors?: ProblemFieldError[];
}

export class ProblemException extends HttpException {
  readonly problem: Omit<ProblemDetails, "timestamp" | "instance" | "traceId"> & {
    instance?: string;
    traceId?: string;
  };

  constructor(options: ProblemExceptionOptions) {
    const title = options.title ?? HTTP_STATUS_TITLE[options.status] ?? "Error";
    const problem = {
      type: options.type ?? PROBLEM_TYPE_ABOUT_BLANK,
      title,
      status: options.status,
      detail: options.detail,
      instance: options.instance,
      code: options.code,
      traceId: options.traceId,
      errors: options.errors,
    };

    super(problem, options.status, { cause: undefined });
    this.problem = problem;
  }

  static badRequest(
    detail: string,
    code: InternalErrorCode | string = "BAD_REQUEST",
  ): ProblemException {
    return new ProblemException({ status: HttpStatus.BAD_REQUEST, code, detail });
  }

  static validation(
    errors: ProblemFieldError[],
    detail = "One or more fields are invalid.",
  ): ProblemException {
    return new ProblemException({
      status: HttpStatus.BAD_REQUEST,
      code: "VALIDATION_FAILED",
      detail,
      errors,
    });
  }

  static notFound(
    detail: string,
    code: InternalErrorCode | string = "NOT_FOUND",
  ): ProblemException {
    return new ProblemException({ status: HttpStatus.NOT_FOUND, code, detail });
  }

  static conflict(detail: string, code: InternalErrorCode | string): ProblemException {
    return new ProblemException({ status: HttpStatus.CONFLICT, code, detail });
  }

  static serviceUnavailable(
    detail = "Service temporarily unavailable.",
    code: InternalErrorCode | string = "SERVICE_UNAVAILABLE",
  ): ProblemException {
    return new ProblemException({ status: HttpStatus.SERVICE_UNAVAILABLE, code, detail });
  }

  static internal(detail = "An unexpected error occurred."): ProblemException {
    return new ProblemException({
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: "INTERNAL_SERVER_ERROR",
      detail,
    });
  }
}
