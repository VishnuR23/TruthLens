"""The optional self-hosted proxy.

Mode B exists so a team can share a cache, keep provider keys off individual machines, and
run the stance model server-side. It is never required: the extension ships in Mode A and does
the whole job on the device. We do not run a hosted instance of this, and the compose file
logs no request bodies, because a proxy for a tool like this would otherwise become a very
good record of what its users were reading.

Phase 1 is the contract surface only. Caching, retrieval fan-out, and stance classification
arrive with the pipeline stages that need them.
"""

from __future__ import annotations

import json
from importlib.metadata import PackageNotFoundError, version
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.responses import JSONResponse
from pydantic import ValidationError

from truthlens_api.generated.analysis import Analysis

SCHEMA_PATH = (
    Path(__file__).resolve().parents[3].parent / "packages/shared/schema/analysis.schema.json"
)


def _version() -> str:
    try:
        return version("truthlens-api")
    except PackageNotFoundError:  # running from a source checkout without an install
        return "0.0.0+source"


app = FastAPI(
    title="TruthLens proxy",
    version=_version(),
    description=__doc__,
)


@app.get("/health")
def health() -> dict[str, str]:
    """Liveness, and which contract this proxy speaks."""
    return {"status": "ok", "version": _version(), "schemaTitle": Analysis.__name__}


@app.get("/v1/schema")
def schema() -> dict[str, Any]:
    """The JSON Schema this proxy validates against.

    An extension can fetch this and compare it with its own copy before trusting a proxy it
    did not build. Two components disagreeing silently about the result contract is exactly
    the failure the codegen exists to prevent, and this is that check across the wire.
    """
    parsed: dict[str, Any] = json.loads(SCHEMA_PATH.read_text())
    return parsed


@app.post("/v1/analyses/validate")
def validate_analysis(payload: dict[str, Any]) -> JSONResponse:
    """Checks an Analysis against the generated Pydantic models.

    Deliberately takes an untyped body and validates by hand rather than letting FastAPI coerce
    it: the answer we want is whether the document conforms, and a framework that quietly fixes
    it up would give the wrong one.
    """
    try:
        Analysis.model_validate(payload)
    except ValidationError as error:
        return JSONResponse(status_code=422, content={"valid": False, "errors": error.errors()})
    return JSONResponse(status_code=200, content={"valid": True})
