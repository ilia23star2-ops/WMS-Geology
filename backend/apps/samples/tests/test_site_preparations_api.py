"""Тесты API видов подготовки (sites-rework П2b).

Покрытие:
  - CRUD с вложенным графом (steps + edges)
  - коды research_types в ответе
  - валидации: организация ∈ общего списка участка,
    тип шага ∈ общего списка участка, запрет циклов
  - PATCH без steps/edges не трогает граф
"""

import pytest
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient

from apps.samples.catalogs import (
    Organization,
    ResearchType,
    Site,
    SitePreparation,
    SitePreparationEdge,
    SitePreparationStep,
)

User = get_user_model()


@pytest.fixture
def api_client(db):
    client = APIClient()
    user = User.objects.create_user(username="tester", password="pw")
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def site_with_lists(db):
    site = Site.objects.create(code="12-Тест", name="Участок")
    org = Organization.objects.create(code="ЛАБ-1", name="Лаборатория")
    site.organizations.add(org)
    rt_a = ResearchType.objects.create(code="ГД", name="Гранулометрия")
    rt_b = ResearchType.objects.create(code="АД", name="Анализ давления")
    rt_other = ResearchType.objects.create(code="ИНОЕ", name="Иное")
    site.research_types.add(rt_a, rt_b)
    return {
        "site": site,
        "org": org,
        "rt_a": rt_a,
        "rt_b": rt_b,
        "rt_other": rt_other,
    }


URL = "/api/v1/site-preparations/"


def test_create_with_graph(api_client, site_with_lists):
    """POST со steps и edges: 201, шаги и рёбра в ответе."""
    s = site_with_lists
    payload = {
        "site": s["site"].pk,
        "organization": s["org"].pk,
        "code": "12-Тест0001",
        "steps": [
            {"research_type": s["rt_a"].code},
            {"research_type": s["rt_b"].code},
        ],
        "edges": [
            {
                "from_research_type": s["rt_a"].code,
                "to_research_type": s["rt_b"].code,
            }
        ],
    }
    resp = api_client.post(URL, payload, format="json")
    assert resp.status_code == status.HTTP_201_CREATED, resp.content
    data = resp.json()
    assert len(data["steps"]) == 2
    assert len(data["edges"]) == 1
    assert SitePreparation.objects.filter(pk=data["id"]).exists()
    assert SitePreparationStep.objects.filter(preparation_id=data["id"]).count() == 2
    assert SitePreparationEdge.objects.filter(preparation_id=data["id"]).count() == 1


def test_response_contains_codes(api_client, site_with_lists):
    """GET после создания: шаги и рёбра содержат коды research_types."""
    s = site_with_lists
    prep = SitePreparation.objects.create(
        site=s["site"], organization=s["org"], code="12-Тест0001"
    )
    step_a = SitePreparationStep.objects.create(
        preparation=prep, research_type=s["rt_a"]
    )
    step_b = SitePreparationStep.objects.create(
        preparation=prep, research_type=s["rt_b"]
    )
    SitePreparationEdge.objects.create(
        preparation=prep, from_step=step_a, to_step=step_b
    )
    resp = api_client.get(f"{URL}{prep.pk}/")
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()
    step_codes = {s["research_type"] for s in data["steps"]}
    assert step_codes == {s["rt_a"].code, s["rt_b"].code}
    assert data["edges"][0]["from_research_type"] == s["rt_a"].code
    assert data["edges"][0]["to_research_type"] == s["rt_b"].code


def test_validate_organization_not_in_site(api_client, site_with_lists):
    """Организация не в общем списке участка → 400 с текстом."""
    s = site_with_lists
    alien_org = Organization.objects.create(code="ЧУЖАЯ", name="Чужая")
    payload = {
        "site": s["site"].pk,
        "organization": alien_org.pk,
        "code": "",
    }
    resp = api_client.post(URL, payload, format="json")
    assert resp.status_code == status.HTTP_400_BAD_REQUEST
    text = resp.content.decode("utf-8")
    assert "не входит" in text or "организ" in text.lower()


def test_validate_step_type_not_in_site(api_client, site_with_lists):
    """Тип шага не в общем списке участка → 400."""
    s = site_with_lists
    payload = {
        "site": s["site"].pk,
        "organization": s["org"].pk,
        "steps": [{"research_type": s["rt_other"].code}],
        "edges": [],
    }
    resp = api_client.post(URL, payload, format="json")
    assert resp.status_code == status.HTTP_400_BAD_REQUEST
    assert "ИНОЕ" in resp.content.decode("utf-8")


def test_validate_cycle(api_client, site_with_lists):
    """Цикл A→B→A → 400 с текстом «Цикл в графе»."""
    s = site_with_lists
    payload = {
        "site": s["site"].pk,
        "organization": s["org"].pk,
        "steps": [
            {"research_type": s["rt_a"].code},
            {"research_type": s["rt_b"].code},
        ],
        "edges": [
            {"from_research_type": s["rt_a"].code, "to_research_type": s["rt_b"].code},
            {"from_research_type": s["rt_b"].code, "to_research_type": s["rt_a"].code},
        ],
    }
    resp = api_client.post(URL, payload, format="json")
    assert resp.status_code == status.HTTP_400_BAD_REQUEST
    assert "Цикл" in resp.content.decode("utf-8")


def test_patch_without_graph_keeps_graph(api_client, site_with_lists):
    """PATCH без steps/edges не трогает граф."""
    s = site_with_lists
    prep = SitePreparation.objects.create(
        site=s["site"], organization=s["org"], code="OLD"
    )
    SitePreparationStep.objects.create(preparation=prep, research_type=s["rt_a"])
    assert SitePreparationStep.objects.filter(preparation=prep).count() == 1
    resp = api_client.patch(f"{URL}{prep.pk}/", {"code": "NEW"}, format="json")
    assert resp.status_code == status.HTTP_200_OK, resp.content
    assert resp.json()["code"] == "NEW"
    assert SitePreparationStep.objects.filter(preparation=prep).count() == 1
