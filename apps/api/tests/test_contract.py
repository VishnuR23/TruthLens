"""The result contract, checked from the Python side.

packages/shared has the mirror of this test in TypeScript. Together they are the reason the
codegen exists: an extension and a proxy that disagree silently about the shape of a result
would produce panels that look fine and mean something else.
"""

from __future__ import annotations

import json
from copy import deepcopy
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from truthlens_api.main import app

client = TestClient(app)

FIXTURE: dict[str, Any] = json.loads(
    (Path(__file__).parent / "fixtures" / "sample-analysis.json").read_text()
)


def mutated(**changes: Any) -> dict[str, Any]:
    draft: dict[str, Any] = deepcopy(FIXTURE)
    draft.update(changes)
    return draft


def test_health_reports_the_contract_it_speaks() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["schemaTitle"] == "Analysis"


def test_schema_endpoint_serves_the_source_of_truth() -> None:
    response = client.get("/v1/schema")
    assert response.status_code == 200
    assert response.json()["title"] == "Analysis"
    assert "Source" in response.json()["$defs"]


def test_the_shared_fixture_validates() -> None:
    response = client.post("/v1/analyses/validate", json=FIXTURE)
    assert response.status_code == 200, response.json()
    assert response.json() == {"valid": True}


@pytest.mark.parametrize(
    ("label", "payload"),
    [
        ("no degradations array", {k: v for k, v in FIXTURE.items() if k != "degradations"}),
        ("an aggregate score smuggled in", mutated(truthScore=0.8)),
        ("a v4 id", mutated(id="00000000-0000-4000-8000-000000000000")),
        ("a non-semver engine version", mutated(engineVersion="v1")),
    ],
)
def test_rejects(label: str, payload: dict[str, Any]) -> None:
    response = client.post("/v1/analyses/validate", json=payload)
    assert response.status_code == 422, f"{label} should not validate"
    assert response.json()["valid"] is False
