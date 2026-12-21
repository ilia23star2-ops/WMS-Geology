from django.urls import path

from .views_char_rules import OcrCharRuleResetView, OcrCharRulesView
from .views_zone_reread import OcrZoneRereadView
from .views import (
    OcrBatchDetailView,
    OcrBatchListCreateView,
    OcrRecognizeView,
    OcrTaskApproveView,
    OcrTaskDetailView,
    OcrTaskZonesView,
)

urlpatterns = [
    path('recognize/', OcrRecognizeView.as_view(), name='ocr-recognize'),
    path('batches/', OcrBatchListCreateView.as_view(), name='ocr-batch-list'),
    path('batches/<int:pk>/', OcrBatchDetailView.as_view(), name='ocr-batch-detail'),
    path('tasks/<int:pk>/', OcrTaskDetailView.as_view(), name='ocr-task-detail'),
    path('tasks/<int:pk>/approve/', OcrTaskApproveView.as_view(), name='ocr-task-approve'),
    path('tasks/<int:pk>/zones/', OcrTaskZonesView.as_view(), name='ocr-task-zones'),
    path('tasks/<int:pk>/reread-zone/', OcrZoneRereadView.as_view(), name='ocr-task-reread-zone'),
    path('char-rules/', OcrCharRulesView.as_view(), name='ocr-char-rules'),
    path('char-rules/<int:rule_id>/reset/', OcrCharRuleResetView.as_view(), name='ocr-char-rule-reset'),
]