"""API выученных пар «буква→цифра» (rules-persist, заход 3).

GET — применённые пары (hit_count>=2); POST — обучение из правок оператора.
Хранилище — OcrMemoryEntry(zone_type='sample_char'), решение А.
"""
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .services.char_rules import applied_char_pairs, learn_char_pairs


class OcrCharRulesView(APIView):
    """GET — применённые пары; POST — обучение из правок оператора."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        pairs = applied_char_pairs()
        return Response({
            'applied': [{'from': f, 'to': t} for f, t in pairs.items()],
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
        })