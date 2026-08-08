# truthlens-api

The optional self-hosted proxy for TruthLens (Mode B). Never required — the extension does
the whole job on the device in Mode A, which is what ships in the store.

Mode B exists so a team can share a cache, keep provider keys off individual machines, and run
the stance model server-side. We do not run a hosted instance, and this app logs no request
bodies: a proxy for a tool like this would otherwise be a very good record of what its users
were reading.

    uv sync --all-groups
    uv run uvicorn truthlens_api.main:app --reload

See `docs/ARCHITECTURE.md` in the repository root for how Mode A and Mode B relate.
