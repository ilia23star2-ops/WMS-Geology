"""Маршрутизация API приложения samples."""

from rest_framework.routers import DefaultRouter

from .views import (
    OrganizationViewSet,
    ResearchTypeViewSet,
    SampleViewSet,
    SampleWorkOrderViewSet,
    SitePreparationViewSet,
    SiteViewSet,
    WellViewSet,
)

router = DefaultRouter()

# Справочники
router.register("research-types", ResearchTypeViewSet, basename="research-type")
router.register("sites", SiteViewSet, basename="site")
router.register("organizations", OrganizationViewSet, basename="organization")
router.register(
    "site-preparations",
    SitePreparationViewSet,
    basename="site-preparation",
)
router.register("laboratories", OrganizationViewSet, basename="laboratory")  # deprecated-alias: снять в П4 (orgs-rework)

# Модели
router.register("wells", WellViewSet, basename="well")
router.register("samples", SampleViewSet, basename="sample")
router.register(
    "sample-work-orders",
    SampleWorkOrderViewSet,
    basename="sample-work-order",
)

urlpatterns = router.urls