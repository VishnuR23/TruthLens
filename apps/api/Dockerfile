# A single Dockerfile so the optional proxy deploys anywhere, not only under compose.
FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim AS build

WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy

# Dependencies first, so a source edit does not re-resolve the environment.
COPY apps/api/pyproject.toml apps/api/uv.lock apps/api/README.md ./
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --locked --no-dev --no-install-project

COPY apps/api/src ./src
RUN --mount=type=cache,target=/root/.cache/uv uv sync --locked --no-dev

FROM python:3.12-slim-bookworm AS runtime

# The proxy handles other people's reading history. It does not need to be root to do that.
RUN useradd --create-home --uid 10001 truthlens
WORKDIR /app

COPY --from=build --chown=truthlens:truthlens /app /app
# Served by GET /v1/schema so an extension can check it is talking to a compatible proxy.
COPY --chown=truthlens:truthlens packages/shared/schema /packages/shared/schema

ENV PATH="/app/.venv/bin:$PATH" PYTHONUNBUFFERED=1
USER truthlens
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
    CMD python -c "import urllib.request;urllib.request.urlopen('http://localhost:8000/health')"

CMD ["uvicorn", "truthlens_api.main:app", "--host", "0.0.0.0", "--port", "8000"]
