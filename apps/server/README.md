# Nestjs App

## Tech Stack

| name    | description         |
| ------- | ------------------- |
| NestJS  | Backend framework.  |
| prisma  | ORM for PostgreSQL. |
| ioredis | Redis client.       |
| vitest  | Testing library.    |

## Prisma

See [Prisma CLI](https://www.prisma.io/docs/cli/v7) for command usages.

### Migration

Create a migration from changes in Prisma schema, apply it to the database, and trigger generators

```sh
pnpx prisma migrate dev --name migration_description
```
