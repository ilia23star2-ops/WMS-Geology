"""API выученных пар «буква→цифра» (rules-persist, заход 3; learned-ui, 2026-12-21).

GET — применённые пары (hit_count>=2) плюс все правила с метаданными для экрана;
POST — обучение из правок оператора; POST char-rules/<id>/reset/ — откат правила.
Хранилище — OcrMemoryEntry(zone_type='sample_char'), решение А.
"""
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .services.char_rules import (
    applied_char_pairs,
    learn_char_pairs,
    list_char_rules,
    reset_char_rule,
)


class OcrCharRulesView(APIView):
    """GET — применённые пары и список правил; POST — обучение из правок."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        pairs = applied_char_pairs()
        return Response({
            'applied': [{'from': f, 'to': t} for f, t in pairs.items()],
            # learned-ui: экрану нужны счётчики и конфликты, а не только применённые.
            'rules': list_char_rules(),
        })

    def post(self, request):
        edits = request.data.get('edits')
        if not isinstance(edits, list):
            return Response(
                {'error': 'edits must be a list of {original, clean}'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        cleaned = [
            {'original': e.get('original', ''), 'clean': e.get('clean', '')}
            for e in edits
            if isinstance(e, dict)
        ]
        n = learn_char_pairs(cleaned, request.user)
        pairs = applied_char_pairs()
        return Response({
            'learned': n,
            'applied': [{'from': f, 'to': t} for f, t in pairs.items()],
            'rules': list_char_rules(),
        })


class OcrCharRuleResetView(APIView):
    """POST — откат правила: hit_count=0, пара падает ниже порога (learned-ui)."""

    permission_classes = [IsAuthenticated]

    def post(self, request, rule_id):
        if not reset_char_rule(rule_id):
            return Response(
                {'error': 'rule not found'},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response({'ok': True, 'rules': list_char_rules()})