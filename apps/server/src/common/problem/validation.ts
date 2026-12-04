import { BadRequestException } from "@nestjs/common";
import { INTERNAL_ERROR_CODE, type ProblemFieldError } from "@ticket-booking/types";
import { ProblemException } from "./problem.exception";

type StandardSchemaIssue = {
  message: string;
  path?: ReadonlyArray<PropertyKey | { key: PropertyKey }>;
};

function pathSegmentToKey(segment: PropertyKey | { key: PropertyKey }): string {
  const key =
    typeof segment === "object" && segment !== null && "key" in segment ? segment.key : segment;
  return String(key);
}

export function issuePathToPointer(path: StandardSchemaIssue["path"]): string {
  if (!path || path.length === 0) return "#/";
  const encoded = [...path]
    .map(pathSegmentToKey)
    .map((key) => key.replace(/~/g, "~0").replace(/\//g, "~1"));
  return `#/${encoded.join("/")}`;
}

export function standardSchemaIssuesToFieldErrors(
  issues: readonly StandardSchemaIssue[],
): ProblemFieldError[] {
  return issues.map((issue) => ({
    detail: issue.message,
    pointer: issuePathToPointer(issue.path),
  }));
}

export function createValidationProblemException(
  issues: readonly StandardSchemaIssue[],
): BadRequestException {
  const errors = standardSchemaIssuesToFieldErrors(issues);
  return new ProblemException({
    status: 400,
    code: INTERNAL_ERROR_CODE.VALIDATION_FAILED,
    detail: "One or more fields are invalid.",
    errors,
  });
}
