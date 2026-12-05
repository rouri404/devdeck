export type GithubErrorCode = "INVALID_LOGIN" | "USER_NOT_FOUND" | "ORG_NOT_SUPPORTED" | "BAD_TOKEN" | "RATE_LIMITED" | "UPSTREAM";

/** Erros do GitHub com código próprio. A mensagem nunca carrega o token. */
export class GithubError extends Error {
  readonly code: GithubErrorCode;
  readonly resetAt?: string;

  constructor(code: GithubErrorCode, message: string, resetAt?: string) {
    super(message);
    this.name = "GithubError";
    this.code = code;
    this.resetAt = resetAt;
  }
}
