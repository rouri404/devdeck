const TOTALS = `fragment Totals on ContributionsCollection {
  totalCommitContributions totalPullRequestContributions
  totalPullRequestReviewContributions totalIssueContributions totalRepositoryContributions
}`;

const REPO_FIELDS = `name stargazerCount isArchived createdAt pushedAt
        primaryLanguage { name color }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          totalSize
          edges { size node { name color } }
        }`;

const REPOS_ARGS = "privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false, orderBy: { field: STARGAZERS, direction: DESC }";

export const Q1_CARD_VOLATILE = `query CardVolatile($login: String!, $from: DateTime!, $to: DateTime!, $yearFrom: DateTime!) {
  owner: repositoryOwner(login: $login) { __typename }
  user(login: $login) {
    databaseId login name avatarUrl(size: 256) createdAt
    followers { totalCount }
    repositories(first: 100, ${REPOS_ARGS}) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes { ${REPO_FIELDS} }
    }
    lastYear: contributionsCollection(from: $from, to: $to) {
      ...Totals
      contributionYears
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
    currentYear: contributionsCollection(from: $yearFrom, to: $to) { ...Totals }
  }
  rateLimit { cost remaining resetAt }
}
${TOTALS}`;

// Para perfis em que a consulta única passa do tempo limite do GitHub: perfil à parte e o ano em pedaços.
export const Q1_PROFILE = `query CardProfile($login: String!) {
  owner: repositoryOwner(login: $login) { __typename }
  user(login: $login) {
    databaseId login name avatarUrl(size: 256) createdAt
    followers { totalCount }
    repositories(first: 100, ${REPOS_ARGS}) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes { ${REPO_FIELDS} }
    }
    years: contributionsCollection { contributionYears }
  }
  rateLimit { cost remaining resetAt }
}`;

export const Q1_PERIOD = `query CardPeriod($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    part: contributionsCollection(from: $from, to: $to) {
      ...Totals
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
  }
  rateLimit { cost remaining resetAt }
}
${TOTALS}`;

export const Q1B_REPOS_PAGE = `query CardReposPage($login: String!, $after: String!) {
  user(login: $login) {
    repositories(first: 100, after: $after, ${REPOS_ARGS}) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes { ${REPO_FIELDS} }
    }
  }
  rateLimit { cost remaining resetAt }
}`;

// Os anos vêm da API, nunca da entrada do usuário.
export function buildHistoryQuery(years: number[]): string {
  for (const y of years) {
    if (!Number.isInteger(y) || y < 2005 || y > 2100) throw new Error(`Ano inválido para a consulta de histórico: ${y}`);
  }
  const aliases = years
    .map((y) => `    y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") { ...Totals }`)
    .join("\n");
  return `query CardHistory($login: String!) {
  user(login: $login) {
${aliases}
  }
  rateLimit { cost remaining resetAt }
}
${TOTALS}`;
}
