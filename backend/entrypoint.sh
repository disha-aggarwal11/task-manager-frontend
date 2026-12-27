#!/bin/sh
set -e

# Auto-map Neon/Vercel Postgres env vars to Spring Boot placeholders when DB_* are unset.
if [ -z "${DB_URL:-}" ]; then
  DB_NAME="${PGDATABASE:-${POSTGRES_DATABASE:-}}"
  DB_PORT="${PGPORT:-5432}"
  if [ -n "${PGHOST_UNPOOLED:-}" ] && [ -n "$DB_NAME" ]; then
    export DB_URL="jdbc:postgresql://${PGHOST_UNPOOLED}:${DB_PORT}/${DB_NAME}?sslmode=require"
  else
    DB_HOST="${PGHOST:-${POSTGRES_HOST:-}}"
    if [ -n "$DB_HOST" ] && [ -n "$DB_NAME" ]; then
      export DB_URL="jdbc:postgresql://${DB_HOST}:${DB_PORT}/${DB_NAME}?sslmode=require&prepareThreshold=0"
    fi
  fi
fi

if [ -z "${DB_USERNAME:-}" ]; then
  DB_USER="${PGUSER:-${POSTGRES_USER:-}}"
  if [ -n "$DB_USER" ]; then
    export DB_USERNAME="$DB_USER"
  fi
fi

if [ -z "${DB_PASSWORD:-}" ]; then
  DB_PASS="${PGPASSWORD:-${POSTGRES_PASSWORD:-}}"
  if [ -n "$DB_PASS" ]; then
    export DB_PASSWORD="$DB_PASS"
  fi
fi

exec java \
  -XX:MaxRAMPercentage=70.0 \
  -XX:TieredStopAtLevel=1 \
  -Djava.security.egd=file:/dev/./urandom \
  -Dserver.port="${PORT:-8080}" \
  -jar /app/app.jar
