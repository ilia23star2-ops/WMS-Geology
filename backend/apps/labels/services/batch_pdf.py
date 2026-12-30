"""
print-batch-topology: PDF партии «Только QR» со смешанными целями.

Тара — компактная QR-сетка этикеточного сервиса (без подписей),
топология — сетка 2×3 с адресами (storage qr_topology). Один документ:
сначала страницы тар, затем страницы топологии. label_service (>500
строк) не растёт — переиспользуем его константы и хелперы сетки.
"""

from io import BytesIO

from fpdf import FPDF

from apps.labels.services.label_service import (
    A4_H_MM,
    A4_W_MM,
    QR_GRID_GAP_MM,
    QR_GRID_MARGIN_MM,
    QR_GRID_SIZE_MM,
    _draw_qr_grid_cut_lines,
    _qr_grid_dimensions,
)
from apps.labels.services.qr_service import generate_qr_png, make_payload
from apps.storage.services.qr_topology import draw_topology_qr_pages


def _topology_items(items) -> list[dict]:
    """Элементы партии без тары → формат qr_topology."""
    result = []
    for item in items:
        if item.container_id:
            continue
        result.append({
            "type": item.target_type,
            "id": (
                item.cell_id or item.section_id
                or item.zone_id or item.zone_row_id
            ),
            "address": item.target_label,
        })
    return result


def render_mixed_qr_pdf(batch) -> BytesIO:
    """
    PDF смешанной партии QR_ONLY: страницы тар + страницы топологии.

    Вызывается только когда в партии есть цели топологии; чисто
    тарные партии рендерит прежний render_batch_qr_pdf (без регрессий).
    """
    items = list(
        batch.items.select_related(
            "container",
            "cell",
            "section__rack__room",
            "zone__room",
            "zone_row__zone__room",
        ).order_by("position", "id")
    )
    containers = [i.container for i in items if i.container_id]
    topology = _topology_items(items)

    pdf = FPDF(orientation="P", unit="mm", format=(A4_W_MM, A4_H_MM))
    pdf.set_auto_page_break(auto=False)

    # Страницы тар — раскладка 1:1 с render_batch_qr_pdf.
    cols, rows = _qr_grid_dimensions()
    per_page = max(1, cols * rows)
    cell = QR_GRID_SIZE_MM + QR_GRID_GAP_MM
    for page_start in range(0, len(containers), per_page):
        page_containers = containers[page_start:page_start + per_page]
        pdf.add_page()
        for idx, container in enumerate(page_containers):
            col = idx % cols
            row = idx // cols
            x = QR_GRID_MARGIN_MM + col * cell
            y = QR_GRID_MARGIN_MM + row * cell
            payload = make_payload("CONTAINER", container.id)
            qr_buf = generate_qr_png(payload, box_size=8, border=1)
            pdf.image(
                qr_buf, x=x, y=y, w=QR_GRID_SIZE_MM, h=QR_GRID_SIZE_MM,
            )
        _draw_qr_grid_cut_lines(pdf, cols, len(page_containers))

    # Страницы топологии (QR + адрес).
    draw_topology_qr_pages(pdf, topology)

    if not containers and not topology:
        pdf.add_page()
    return BytesIO(bytes(pdf.output()))