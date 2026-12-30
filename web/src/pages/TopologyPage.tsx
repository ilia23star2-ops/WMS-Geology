/**
 * Топология склада (пачка 2f-4a + 2f-4b + 2f-4c-2 + 2f-11 + topology-ux-web).
 * ТД-37: оптимизация N+1 (данные поддона берутся из Cell).
 * topology-ux-web: сетка карточек ячеек вместо DataGrid (без h-scroll).
 */
import { useMemo, useState, useEffect } from "react";
import { parseWmsg } from "../utils/wmsgParse";
import { resolveCellChain, resolveSectionChain } from "../api";
import TopologyScheme from "../components/topology/TopologyScheme";
import { buildSchemeRows } from "../utils/schemeRows";
import { availableRackLevels, clampRackLevel, sectionPickState, tierPickState, tierSliceTierIds, sameTierInSection, RACK_SCHEME_LEVEL_LABELS, type RackSchemeLevel } from "../utils/schemeLevel";
import { sortCatalog, sortTiers } from "../utils/topologyOrder";
import { useCellsForTiers, useAllTiers } from "../api";
import { useSearchParams } from "react-router-dom";
import {
    Alert,
    Box,
    Button,
    ToggleButton,
    ToggleButtonGroup,
    Card,
    TextField,
    CardContent,
    CircularProgress,
    IconButton,
    List,
    ListItemButton,
    ListItemText,
    Snackbar,
    Stack,
    Tooltip,
    Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import PrintIcon from "@mui/icons-material/Print";
import QrCode2Icon from "@mui/icons-material/QrCode2";

import {
    useCells,
    useDeleteCell,
    useDeleteRack,
    useDeleteRoom,
    useDeleteSection,
    useDeleteTier,
    usePalletByCell,
    useRacks,
    useRooms,
    useSections,
    useTiers,
    useCell,
    useTier,
    useSection,
    useRack,
    type Cell,
    type Rack,
    type Room,
    type Section,
    type Tier,
} from "../api";
import PalletDialog from "../components/PalletDialog";
import TopologyEntityDialog, {
    type TopologyInitial,
    type TopologyKind,
} from "../components/TopologyEntityDialog";
import CellContentsDialog from "../components/CellContentsDialog";
import CellCard from "../components/topology/CellCard";
import ZoneScheme from "../components/topology/ZoneScheme";
import RowStackGrid from "../components/topology/RowStackGrid";
import { availableZoneLevels, clampZoneLevel, rowPickState, placePickState, ZONE_VIEW_LEVEL_LABELS, type ZoneViewLevel } from "../utils/zoneViewLevel";
import CreateInCellDialog from "../components/CreateInCellDialog";
import ContainerDetailDialog from "../components/ContainerDetailDialog";
import { useZones, useZoneRows, useZoneScheme, useDeleteZone, useDeleteZoneRow, useDeleteFloorPlace } from "../api/zones";
import ZoneEntityDialog, { type ZoneDialogState } from "../components/ZoneEntityDialog";
import CreateNodeDialog, { type CreateNodeRoom } from "../components/CreateNodeDialog";
import PlaceCardDialog from "../components/PlaceCardDialog";
import TopologyPrintDialog, { type TopologyPrintRequest } from "../components/TopologyPrintDialog";

function extractError(err: unknown): string | null {
    const anyErr = err as {
        response?: { data?: { error?: string; detail?: string } };
    };
    return (
        anyErr?.response?.data?.error
        ?? anyErr?.response?.data?.detail
        ?? null
    );
}

function ZoneSchemeView({ zoneId, selectedRowId, level, selectedPlaceId, onPickRow, onPickPlace, onPlaceAt, onOpenContainer, onAddPlace, onCreateRow, onCreatePlace, onOpenPlace }: { zoneId: number; selectedRowId: number | null; level: ZoneViewLevel | null; selectedPlaceId: number | null; onPickRow: (rowId: number) => void; onPickPlace: (placeId: number) => void; onPlaceAt: (placeId: number, level: number, placeCode: number) => void; onOpenContainer: (id: number) => void; onAddPlace: () => void; onCreateRow: () => void; onCreatePlace: (rowId: number) => void; onOpenPlace: (placeId: number) => void }) {
    const scheme = useZoneScheme(zoneId);
    if (scheme.isLoading) {
        return <Typography color="text.secondary">Загрузка схемы зоны…</Typography>;
    }
    const createRowBtn = (
        <Box>
            <Button variant="outlined" startIcon={<AddIcon />} onClick={onCreateRow}>Создать ряд</Button>
        </Box>
    );
    if (!scheme.data || scheme.data.rows.length === 0) {
        return (
            <Stack spacing={1}>
                <Alert severity="info">В зоне пока нет рядов и мест.</Alert>
                {createRowBtn}
            </Stack>
        );
    }
    const activeRow = selectedRowId === null ? null : scheme.data.rows.find((r) => r.id === selectedRowId) ?? null;
    if (activeRow && level === "place" && selectedPlaceId !== null) {
        const place = activeRow.places.find((pl) => pl.id === selectedPlaceId) ?? null;
        if (place) {
            return <RowStackGrid row={{ ...activeRow, places: [place] }} onPlaceAt={onPlaceAt} onOpenContainer={onOpenContainer} onAddPlace={onAddPlace} onOpenPlace={onOpenPlace} onPickPlace={onPickPlace} currentPlaceId={selectedPlaceId} />;
        }
    }
    if (activeRow && level !== "zone") {
        return <RowStackGrid row={activeRow} onPlaceAt={onPlaceAt} onOpenContainer={onOpenContainer} onAddPlace={onAddPlace} onOpenPlace={onOpenPlace} onPickPlace={onPickPlace} currentPlaceId={selectedPlaceId} />;
    }
    return <ZoneScheme scheme={scheme.data} onCreateRow={onCreateRow} onCreatePlace={onCreatePlace} onPickRow={onPickRow} currentRowId={selectedRowId} />;
}

export default function TopologyPage() {
    const [searchParams] = useSearchParams();
    const targetCellId = searchParams.get("cell_id") ? Number(searchParams.get("cell_id")) : null;

    const [selectedRoom, setSelectedRoom] = useState<number | null>(null);
    const [selectedRack, setSelectedRack] = useState<number | null>(null);
    const [selectedSection, setSelectedSection] = useState<number | null>(null);
    const [selectedTier, setSelectedTier] = useState<number | null>(null);
    const [schemeLevel, setSchemeLevel] = useState<RackSchemeLevel | null>(null);
    const [tierSlice, setTierSlice] = useState(false);
    const [selectedZone, setSelectedZone] = useState<number | null>(null);
    const [selectedZoneRow, setSelectedZoneRow] = useState<number | null>(null);
    const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(null);
    const [zoneLevel, setZoneLevel] = useState<ZoneViewLevel | null>(null);
    const zoneRows = useZoneRows();
    const [floorTarget, setFloorTarget] = useState<{ placeId: number; level: number; placeCode: number } | null>(null);
    const [detailContainerId, setDetailContainerId] = useState<number | null>(null);
    const zones = useZones();
    const [zoneDialog, setZoneDialog] = useState<ZoneDialogState | null>(null);
    const [createNode, setCreateNode] = useState<CreateNodeRoom | null>(null);
    const [placeCard, setPlaceCard] = useState<{ zoneId: number; placeId: number } | null>(null);
    const [printRequest, setPrintRequest] = useState<TopologyPrintRequest | null>(null);
    const deleteZone = useDeleteZone();
    const deleteRow = useDeleteZoneRow();
    const deletePlace = useDeleteFloorPlace();
    const zoneScheme = useZoneScheme(selectedZone);
    const zoneSelection = useMemo(
        () => ({ zoneId: selectedZone, rowId: selectedZoneRow, placeId: selectedPlaceId }),
        [selectedZone, selectedZoneRow, selectedPlaceId],
    );
    const zoneLevels = useMemo(() => availableZoneLevels(zoneSelection), [zoneSelection]);
    const effectiveZoneLevel = clampZoneLevel(zoneLevel, zoneSelection);
    const handleZoneDelete = (id: number, code: string) => {
        if (!window.confirm(`Удалить зону ${code}?`)) return;
        deleteZone.mutate(id, { onSuccess: () => setMessage(`Зона ${code} удалена.`) });
    };
    const handleRowDelete = (id: number, code: string) => {
        if (!window.confirm(`Удалить ряд ${code}? Стопки и тары должны быть сняты/удалены.`)) return;
        deleteRow.mutate(id, {
            onSuccess: () => setMessage(`Ряд ${code} удалён.`),
            onError: (err) => setError(extractError(err) ?? "Не удалось удалить ряд."),
        });
    };
    const handlePlaceDelete = (id: number, code: number) => {
        if (!window.confirm(`Удалить стопку ${code}? Тары должны быть сняты с места.`)) return;
        deletePlace.mutate(id, {
            onSuccess: () => setMessage(`Стопка ${code} удалена.`),
            onError: (err) => setError(extractError(err) ?? "Не удалось удалить стопку."),
        });
    };

    const [dialogOpen, setDialogOpen] = useState(false);
    const [dialogKind, setDialogKind] = useState<TopologyKind>("room");
    const [dialogParentId, setDialogParentId] = useState<number | null>(null);
    const [dialogInitial, setDialogInitial] = useState<TopologyInitial | null>(null);
    const [dialogAddressPrefix, setDialogAddressPrefix] = useState<string>("");

    const [palletCell, setPalletCell] = useState<Cell | null>(null);
    const [viewCell, setViewCell] = useState<Cell | null>(null);
    const [viewPalletId, setViewPalletId] = useState<number | null>(null);

    const [cellSelection, setCellSelection] = useState<Set<number>>(new Set());

    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Хуки для авто-раскрытия
    const targetCellQuery = useCell(targetCellId);
    const targetTierQuery = useTier(targetCellQuery.data?.tier ?? null);
    const targetSectionQuery = useSection(targetTierQuery.data?.section ?? null);
    const targetRackQuery = useRack(targetSectionQuery.data?.rack ?? null);
    const targetPalletQuery = usePalletByCell(targetCellId);

    useEffect(() => {
        if (
            targetCellQuery.data &&
            targetTierQuery.data &&
            targetSectionQuery.data &&
            targetRackQuery.data
        ) {
            setSelectedRoom(targetRackQuery.data.room);
            setSelectedRack(targetRackQuery.data.id);
            setSelectedSection(targetSectionQuery.data.id);
            setSelectedTier(targetTierQuery.data.id);
        }
    }, [targetCellQuery.data, targetTierQuery.data, targetSectionQuery.data, targetRackQuery.data]);

    useEffect(() => {
        if (targetCellQuery.data && targetPalletQuery.data) {
            setViewCell(targetCellQuery.data);
            setViewPalletId(targetPalletQuery.data.id);
        }
    }, [targetCellQuery.data, targetPalletQuery.data]);

    const rooms = useRooms();
    const racks = useRacks(selectedRoom);
    const sections = useSections(selectedRack);
    const tiers = useTiers(selectedSection);
    const cells = useCells(selectedTier);
    const [scanInput, setScanInput] = useState("");
    const [scanError, setScanError] = useState<string | null>(null);

    /// Сканирование/ввод кода: переход к секции или ячейке.
    async function handleScan() {
        const parsed = parseWmsg(scanInput.trim());
        if (!parsed) {
            setScanError("Неверный формат. Ожидается WMSG:<ТИП>:<ID>.");
            return;
        }
        try {
            if (parsed.type === "CELL") {
                const chain = await resolveCellChain(parsed.id);
                setSelectedRack(chain.section.rack);
                setSelectedSection(chain.section.id);
                setSelectedTier(chain.tier.id);
                setViewCell(chain.cell);
                setViewPalletId(chain.cell.pallet_id);
                setScanError(null);
            } else if (parsed.type === "SECTION") {
                const chain = await resolveSectionChain(parsed.id);
                setSelectedRack(chain.section.rack);
                setSelectedSection(chain.section.id);
                setSelectedTier(null);
                setScanError(null);
            } else {
                setScanError("Тип кода не для топологии: " + parsed.type + ".");
            }
        } catch {
            setScanError("Не найдено по коду.");
        }
    }
    const rackSelection = useMemo(
        () => ({ rackId: selectedRack, sectionId: selectedSection, tierId: selectedTier }),
        [selectedRack, selectedSection, selectedTier],
    );
    const schemeLevels = useMemo(() => availableRackLevels(rackSelection), [rackSelection]);
    const effectiveLevel = clampRackLevel(schemeLevel, rackSelection);
    const allTiers = useAllTiers();
    const tierIds = useMemo(
        () => (tiers.data ?? []).map((t) => t.id),
        [tiers.data],
    );
    const multiCells = useCellsForTiers(effectiveLevel === "section" ? tierIds : []);
    const schemeGroups = useMemo(
        () =>
            selectedSection === null
                ? []
                : [
                      {
                          sectionId: selectedSection,
                          label: "",
                          rows: buildSchemeRows(sortTiers(tiers.data ?? []), multiCells.data ?? []),
                      },
                  ],
        [selectedSection, tiers.data, multiCells.data],
    );

    const tierSliceCode = useMemo(
        () => (allTiers.data ?? []).find((t) => t.id === selectedTier)?.code ?? null,
        [allTiers.data, selectedTier],
    );
    const tierSliceIds = useMemo(
        () => {
            if (effectiveLevel !== "tier" || tierSliceCode === null || !tierSlice) return [];
            return tierSliceTierIds(allTiers.data ?? [], (sections.data ?? []).map((s) => s.id), tierSliceCode);
        },
        [effectiveLevel, tierSliceCode, allTiers.data, sections.data],
    );
    const tierSliceCells = useCellsForTiers(tierSliceIds);
    const tierGroups = useMemo(
        () => {
            if (effectiveLevel !== "tier" || tierSliceCode === null) return [];
            const secs = sortCatalog(sections.data ?? []);
            if (!tierSlice || secs.length === 0) {
                return [
                    {
                        sectionId: selectedSection,
                        label: "",
                        rows: buildSchemeRows(sortTiers((tiers.data ?? []).filter((t) => t.id === selectedTier)), cells.data ?? []),
                    },
                ];
            }
            const tset = sortTiers((allTiers.data ?? []).filter((t) => secs.some((s) => s.id === t.section) && t.code === tierSliceCode));
            return secs.map((sec) => ({
                sectionId: sec.id,
                label: "Секция " + sec.code,
                rows: buildSchemeRows(tset.filter((t) => t.section === sec.id), tierSliceCells.data ?? []),
            }));
        },
        [effectiveLevel, tierSliceCode, tierSlice, sections.data, allTiers.data, tierSliceCells.data, selectedSection, selectedTier, tiers.data, cells.data],
    );

    const rackTierIds = useMemo(
        () => {
            if (selectedRack === null || effectiveLevel !== "rack") return [];
            const secs = sortCatalog(sections.data ?? []);
            return (allTiers.data ?? [])
                .filter((t) => secs.some((s) => s.id === t.section))
                .map((t) => t.id);
        },
        [selectedRack, effectiveLevel, sections.data, allTiers.data],
    );
    const rackCells = useCellsForTiers(rackTierIds);
    const rackGroups = useMemo(
        () => {
            if (selectedRack === null || effectiveLevel !== "rack") return [];
            const secs = sortCatalog(sections.data ?? []);
            const tset = sortTiers((allTiers.data ?? []).filter((t) => secs.some((s) => s.id === t.section)));
            return secs.map((sec) => ({
                sectionId: sec.id,
                label: "Секция " + sec.code,
                rows: buildSchemeRows(
                    tset.filter((t) => t.section === sec.id),
                    rackCells.data ?? [],
                ),
            }));
        },
        [selectedRack, effectiveLevel, sections.data, allTiers.data, rackCells.data],
    );

    function handlePickCell(cell: Cell) {
        const t = (allTiers.data ?? []).find((x) => x.id === cell.tier);
        if (t) setSelectedSection(t.section);
        setSelectedTier(cell.tier);
        if (cell.pallet_id !== null) {
            setViewCell(cell);
            setViewPalletId(cell.pallet_id);
        }
    }

    function handlePickSection(sectionId: number) {
        if (tierSlice && tierSliceCode !== null) {
            const target = sameTierInSection(allTiers.data ?? [], sectionId, tierSliceCode);
            setSelectedSection(sectionId);
            setSelectedTier(target);
            setTierSlice(false);
            setSchemeLevel(target === null ? "section" : "tier");
            return;
        }
        const next = sectionPickState(sectionId);
        setSelectedSection(next.sectionId);
        setSelectedTier(next.tierId);
        setTierSlice(false);
        setSchemeLevel(next.level);
    }

    function handlePickTier(tierId: number) {
        const t = (allTiers.data ?? []).find((x) => x.id === tierId);
        if (!t) return;
        if (selectedSection !== null && !tierSlice) {
            const target = sameTierInSection(allTiers.data ?? [], selectedSection, t.code);
            setSelectedTier(target ?? tierId);
            setTierSlice(false);
            setSchemeLevel("tier");
            return;
        }
        const next = tierPickState(tierId, t.section);
        setSelectedSection(next.sectionId);
        setSelectedTier(next.tierId);
        setTierSlice(true);
        setSchemeLevel(next.level);
    }

    function handlePickRow(rowId: number) {
        const next = rowPickState(rowId);
        setSelectedZoneRow(next.rowId);
        setSelectedPlaceId(next.placeId);
        setZoneLevel(next.level);
    }

    function handlePickPlace(placeId: number) {
        if (selectedZoneRow === null) return;
        const next = placePickState(placeId, selectedZoneRow);
        setSelectedZoneRow(next.rowId);
        setSelectedPlaceId(next.placeId);
        setZoneLevel(next.level);
    }

    const delRoom = useDeleteRoom();
    const delRack = useDeleteRack();
    const delSection = useDeleteSection();
    const delTier = useDeleteTier();
    const delCell = useDeleteCell();

    const selectedCellIds = useMemo(
        () => Array.from(cellSelection),
        [cellSelection],
    );

    function toggleCell(id: number) {
        setCellSelection((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }

    function openCreate(kind: TopologyKind, parentId: number | null, addressPrefix?: string) {
        setDialogKind(kind);
        setDialogParentId(parentId);
        setDialogInitial(null);
        setDialogAddressPrefix(addressPrefix ?? "");
        setDialogOpen(true);
    }

    function openEdit(kind: TopologyKind, initial: TopologyInitial) {
        setDialogKind(kind);
        setDialogInitial(initial);
        setDialogAddressPrefix("");
        setDialogOpen(true);
    }

    async function handleDelete(kind: TopologyKind, id: number, label: string) {
        const ok = window.confirm(
            `Удалить «${label}»?\n\n` +
            `ВНИМАНИЕ: Все вложенные объекты (секции, ярусы, ячейки, тары и пробы) также будут удалены. Это действие необратимо!`
        );
        if (!ok) return;
        try {
            if (kind === "room") await delRoom.mutateAsync({ id, force: true });
            else if (kind === "rack") await delRack.mutateAsync({ id, force: true });
            else if (kind === "section") await delSection.mutateAsync({ id, force: true });
            else if (kind === "tier") await delTier.mutateAsync({ id, force: true });
            else await delCell.mutateAsync({ id, force: true });
            setMessage(`«${label}» удалено.`);
        } catch (err) {
            setError(extractError(err) ?? "Не удалось удалить.");
        }
    }

    function handleSectionQr(section: Section) {
        setPrintRequest({ kind: "section", sectionId: section.id, sectionCode: section.code });
    }

    function handleCellQr(cell: Cell) {
        setPrintRequest({ kind: "cells", cellIds: [cell.id], label: `Ячейка ${cell.code}` });
    }

    function handleBatchQr() {
        if (selectedCellIds.length === 0) return;
        setPrintRequest({ kind: "cells", cellIds: selectedCellIds, label: `Выбрано ячеек: ${selectedCellIds.length}` });
    }

    function TreeNode({
        label,
        depth,
        hasChildren,
        onSelect,
        onAdd,
        onEdit,
        onDelete,
        onQr,
        secondary,
        selected,
    }: {
        label: string;
        depth: number;
        hasChildren: boolean;
        onSelect?: () => void;
        onAdd: () => void;
        onEdit: () => void;
        onDelete: () => void;
        onQr?: () => void;
        secondary?: string;
        selected?: boolean;
    }) {
        return (
            <ListItemButton selected={selected} onClick={onSelect} sx={{ pl: 2 + depth * 2 }}>
                {hasChildren ? (
                    selected ? <ExpandMoreIcon fontSize="small" /> : <ChevronRightIcon fontSize="small" />
                ) : (
                    <Box sx={{ width: 20 }} />
                )}
                <ListItemText primary={label} secondary={secondary} slotProps={{ primary: { variant: "body2" }, secondary: { variant: "caption" } }} />
                <Tooltip title="Добавить вложенное">
                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); onAdd(); }}>
                        <AddIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
                {onQr && (
                    <Tooltip title="QR-код">
                        <IconButton size="small" onClick={(e) => { e.stopPropagation(); onQr(); }}>
                            <QrCode2Icon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                )}
                <Tooltip title="Редактировать">
                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); onEdit(); }}>
                        <EditIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Удалить">
                    <IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); onDelete(); }}>
                        <DeleteIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
            </ListItemButton>
        );
    }

    return (
        <Box sx={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2, flexWrap: "wrap", rowGap: 1 }}>
                <Typography variant="h2" component="h1">Топология склада</Typography>
                <Tooltip title="Добавить комнату">
                    <IconButton color="primary" onClick={() => openCreate("room", null)}><AddIcon /></IconButton>
                </Tooltip>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

            <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ alignItems: { xs: "stretch", md: "flex-start" } }}>
                <Card sx={{ width: { xs: "100%", md: 460 }, flexShrink: 0 }}>
                    <CardContent>
                        <Stack direction="row" spacing={1} sx={{ mb: 1, alignItems: "center" }}>
                            <Typography variant="h3" sx={{ flexGrow: 1 }}>Иерархия</Typography>
                            <TextField size="small" placeholder="Скан: WMSG:…" value={scanInput} onChange={(ev) => setScanInput(ev.target.value)} sx={{ width: 190 }} />
                            <Button variant="outlined" onClick={() => void handleScan()}>Найти</Button>
                        </Stack>
                        {scanError && <Alert severity="error" sx={{ mb: 1 }}>{scanError}</Alert>}
                        <List dense disablePadding>
                            {(rooms.data ?? []).map((room: Room) => {
                                const roomSelected = selectedRoom === room.id;
                                const roomRacks = roomSelected ? sortCatalog(racks.data ?? []) : [];
                                const roomZones = roomSelected ? (zones.data ?? []).filter((z) => z.room === room.id) : [];
                                return (
                                    <Box key={room.id}>
                                        <TreeNode
                                            label={room.name}
                                            depth={0}
                                            hasChildren={true}
                                            selected={roomSelected}
                                            onSelect={() => {
                                                setSelectedRoom(room.id);
                                                setSelectedZone(null);
                                                setSelectedZoneRow(null); setSelectedPlaceId(null);
                                                setSelectedRack(null);
                                                setSelectedSection(null);
                                                setSelectedTier(null);
                                            }}
                                            onAdd={() => setCreateNode({ id: room.id, name: room.name, kind: "rack" })}
                                            onEdit={() => openEdit("room", { id: room.id, name: room.name, description: room.description })}
                                            onDelete={() => void handleDelete("room", room.id, room.name)}
                                        />

                                        {roomSelected && roomRacks.map((rack: Rack) => {
                                            const rackSelected = selectedRack === rack.id;
                                            const rackSections = rackSelected ? sortCatalog(sections.data ?? []) : [];
                                            return (
                                                <Box key={rack.id}>
                                                    <TreeNode
                                                        label={`Стеллаж ${rack.code}`}
                                                        depth={1}
                                                        hasChildren={true}
                                                        selected={rackSelected}
                                                        onSelect={() => {
                                                            setSelectedRack(rack.id);
                                                            setSelectedZone(null);
                                                            setSelectedZoneRow(null); setSelectedPlaceId(null);
                                                            setSelectedSection(null);
                                                            setSelectedTier(null);
                                                        }}
                                                        onAdd={() => openCreate("section", rack.id)}
                                                        onEdit={() => openEdit("rack", { id: rack.id, code: rack.code, description: rack.description })}
                                                        onDelete={() => void handleDelete("rack", rack.id, `Стеллаж ${rack.code}`)}
                                                    />

                                                    {rackSelected && rackSections.map((section: Section) => {
                                                        const sectionSelected = selectedSection === section.id;
                                                        const sectionTiers = sectionSelected ? sortTiers(tiers.data ?? []) : [];
                                                        return (
                                                            <Box key={section.id}>
                                                                <TreeNode
                                                                    label={`Секция ${section.code}`}
                                                                    depth={2}
                                                                    hasChildren={true}
                                                                    selected={sectionSelected}
                                                                    onSelect={() => {
                                                                        setSelectedSection(section.id);
                                                                        setSelectedZone(null);
                                                                        setSelectedZoneRow(null); setSelectedPlaceId(null);
                                                                        setSelectedTier(null);
                                                                    }}
                                                                    onAdd={() => openCreate("tier", section.id)}
                                                                    onQr={() => void handleSectionQr(section)}
                                                                    onEdit={() => openEdit("section", { id: section.id, code: section.code, qr_code: section.qr_code, description: section.description })}
                                                                    onDelete={() => void handleDelete("section", section.id, `Секция ${section.code}`)}
                                                                />

                                                                {sectionSelected && sectionTiers.map((tier: Tier) => {
                                                                    const tierSelected = selectedTier === tier.id;
                                                                    return (
                                                                        <TreeNode
                                                                            key={tier.id}
                                                                            label={`Ярус ${tier.code}`}
                                                                            depth={3}
                                                                            hasChildren={false}
                                                                            selected={tierSelected}
                                                                            onSelect={() => {
                                                                                setSelectedTier(tier.id);
                                                                                setTierSlice(false);
                                                                                setSelectedZone(null);
                                                                                setSelectedZoneRow(null); setSelectedPlaceId(null);
                                                                                setCellSelection(new Set());
                                                                            }}
                                                                            onAdd={() => openCreate("cell", tier.id, `${room.name} / ${rack.code} / ${section.code} / ${tier.code}`)}
                                                                            onEdit={() => openEdit("tier", { id: tier.id, code: tier.code, level_number: tier.level_number, description: tier.description })}
                                                                            onDelete={() => void handleDelete("tier", tier.id, `Ярус ${tier.code}`)}
                                                                        />
                                                                    );
                                                                })}
                                                            </Box>
                                                        );
                                                    })}
                                                </Box>
                                            );
                                        })}

                                        {roomSelected && roomZones.map((zone) => {
                                            const zoneSelected = selectedZone === zone.id;
                                            const zoneRowList = zoneSelected ? sortCatalog((zoneRows.data ?? []).filter((r) => r.zone === zone.id)) : [];
                                            return (
                                                <Box key={zone.id}>
                                                    <TreeNode
                                                        label={`Зона ${zone.code}`}
                                                        depth={1}
                                                        hasChildren={true}
                                                        selected={zoneSelected}
                                                        onSelect={() => {
                                                            setSelectedZone(zone.id);
                                                            setSelectedZoneRow(null); setSelectedPlaceId(null);
                                                            setSelectedRack(null);
                                                            setSelectedSection(null);
                                                            setSelectedTier(null);
                                                        }}
                                                    onAdd={() => setZoneDialog({ kind: "zone-row", parentId: zone.id, initial: null })}
                                                    onEdit={() => setZoneDialog({ kind: "zone", parentId: room.id, initial: { id: zone.id, code: zone.code, name: zone.name, description: zone.description } })}
                                                        onDelete={() => handleZoneDelete(zone.id, zone.code)}
                                                    />
                                                    {zoneRowList.map((zr) => (
                                                        <Box key={zr.id}>
                                                            <TreeNode
                                                                label={`Ряд ${zr.code}`}
                                                                secondary={zr.description || undefined}
                                                                depth={2}
                                                                hasChildren={true}
                                                                selected={selectedZoneRow === zr.id}
                                                                onSelect={() => { setSelectedZoneRow(zr.id); setSelectedPlaceId(null); setZoneLevel("row"); }}
                                                                onAdd={() => setZoneDialog({ kind: "floor-place", parentId: zr.id, initial: null })}
                                                                onEdit={() => setZoneDialog({ kind: "zone-row", parentId: zone.id, initial: { id: zr.id, code: zr.code, orientation: zr.orientation, description: zr.description } })}
                                                                onDelete={() => handleRowDelete(zr.id, zr.code)}
                                                            />
                                                            {selectedZoneRow === zr.id && (zoneScheme.data?.rows.find((r) => r.id === zr.id)?.places ?? []).map((pl) => (
                                                                <TreeNode
                                                                    key={pl.id}
                                                                    label={`Стопка ${pl.code}`}
                                                                    secondary={pl.description || undefined}
                                                                    depth={3}
                                                                    hasChildren={false}
                                                                    onSelect={() => { setSelectedPlaceId(pl.id); setZoneLevel("place"); setPlaceCard({ zoneId: zone.id, placeId: pl.id }); }}
                                                                    onAdd={() => setZoneDialog({ kind: "floor-place", parentId: zr.id, initial: null })}
                                                                    onEdit={() => setZoneDialog({ kind: "floor-place", parentId: zr.id, initial: { id: pl.id, code: String(pl.code), description: pl.description } })}
                                                                    onDelete={() => handlePlaceDelete(pl.id, pl.code)}
                                                                />
                                                            ))}
                                                        </Box>
                                                    ))}
                                                </Box>
                                            );
                                        })}
                                    </Box>
                                );
                            })}
                        </List>

                        {rooms.isLoading && <Typography variant="body2" color="text.secondary">Загрузка...</Typography>}
                        {!rooms.isLoading && (rooms.data?.length ?? 0) === 0 && (
                            <Alert severity="info">Пока нет ни одной комнаты. Начните с «+» в шапке.</Alert>
                        )}
                    </CardContent>
                </Card>

                <Card sx={{ flex: 1, minWidth: 0, width: { xs: "100%", md: "auto" } }}>
                    <CardContent>
                        <Typography variant="h3" sx={{ mb: 1 }}>Ячейки {selectedTier !== null && `яруса #${selectedTier}`}</Typography>

                        {selectedRack !== null && (
                            <ToggleButtonGroup size="small" exclusive value={effectiveLevel} onChange={(_, v) => { if (v !== null) { setSchemeLevel(v as RackSchemeLevel); if (v !== "tier") setTierSlice(false); } }} sx={{ mb: 1 }}>
                                {(["rack", "section", "tier"] as RackSchemeLevel[]).map((lvl) => (
                                    <ToggleButton key={lvl} value={lvl} disabled={!schemeLevels.includes(lvl)}>
                                        {RACK_SCHEME_LEVEL_LABELS[lvl]}
                                    </ToggleButton>
                                ))}
                            </ToggleButtonGroup>
                        )}

                        {selectedTier === null ? (
                            selectedRack === null ? (selectedZone !== null ? (
                                    <>
                                        <ToggleButtonGroup size="small" exclusive value={effectiveZoneLevel} onChange={(_, v) => { if (v !== null) setZoneLevel(v as ZoneViewLevel); }} sx={{ mb: 1 }}>
                                            {(["zone", "row", "place"] as ZoneViewLevel[]).map((lvl) => (
                                                <ToggleButton key={lvl} value={lvl} disabled={!zoneLevels.includes(lvl)}>
                                                    {ZONE_VIEW_LEVEL_LABELS[lvl]}
                                                </ToggleButton>
                                            ))}
                                        </ToggleButtonGroup>
                                        <ZoneSchemeView zoneId={selectedZone} selectedRowId={selectedZoneRow} level={effectiveZoneLevel} selectedPlaceId={selectedPlaceId} onPickRow={handlePickRow} onPickPlace={handlePickPlace} onPlaceAt={(placeId, level, placeCode) => setFloorTarget({ placeId, level, placeCode })} onOpenContainer={(id) => setDetailContainerId(id)} onAddPlace={() => setZoneDialog({ kind: "floor-place", parentId: selectedZoneRow as number, initial: null })} onCreateRow={() => setZoneDialog({ kind: "zone-row", parentId: selectedZone, initial: null })} onCreatePlace={(rowId) => setZoneDialog({ kind: "floor-place", parentId: rowId, initial: null })} onOpenPlace={(placeId) => { if (selectedZone !== null) setPlaceCard({ zoneId: selectedZone, placeId }); }} />
                                    </>
                                ) : (
                                    <Alert severity="info">Выберите стеллаж, секцию или ярус в дереве, чтобы увидеть схему.</Alert>
                                )) : (
                            <TopologyScheme groups={effectiveLevel === "rack" ? rackGroups : effectiveLevel === "section" ? schemeGroups : tierGroups} currentCellId={viewCell ? viewCell.id : null} onPickCell={handlePickCell} currentSectionId={selectedSection} currentTierId={selectedTier} onPickSection={handlePickSection} onPickTier={handlePickTier} />
                        )
                        ) : (
                            <>
                                <TopologyScheme groups={effectiveLevel === "rack" ? rackGroups : effectiveLevel === "section" ? schemeGroups : tierGroups} currentCellId={viewCell ? viewCell.id : null} onPickCell={handlePickCell} currentSectionId={selectedSection} currentTierId={selectedTier} onPickSection={handlePickSection} onPickTier={handlePickTier} />
                                <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", alignItems: "center", mb: 1, flexWrap: "wrap", rowGap: 1 }}>
                                    {selectedCellIds.length > 0 && (
                                        <>
                                            <Typography variant="body2" color="text.secondary">Выбрано: {selectedCellIds.length}</Typography>
                                            <Button variant="outlined" size="small" startIcon={<PrintIcon />} onClick={() => void handleBatchQr()}>Печать QR ({selectedCellIds.length})</Button>
                                        </>
                                    )}
                                    <Tooltip title="Добавить ячейку">
                                        <IconButton
                                            color="primary"
                                            onClick={() => {
                                                const tier = (tiers.data ?? []).find((t) => t.id === selectedTier);
                                                const section = (sections.data ?? []).find((s) => s.id === tier?.section);
                                                const rack = (racks.data ?? []).find((r) => r.id === section?.rack);
                                                const room = (rooms.data ?? []).find((r) => r.id === rack?.room);
                                                const prefix = room && rack && section && tier ? `${room.name} / ${rack.code} / ${section.code} / ${tier.code}` : "";
                                                openCreate("cell", selectedTier, prefix);
                                            }}
                                        >
                                            <AddIcon />
                                        </IconButton>
                                    </Tooltip>
                                </Stack>
                                {effectiveLevel !== "tier" ? null : cells.isLoading ? (
                                    <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}><CircularProgress /></Box>
                                ) : (cells.data?.length ?? 0) === 0 ? (
                                    <Alert severity="info">В этом ярусе пока нет ячеек. Создайте кнопкой «+».</Alert>
                                ) : (
                                    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 1.5, alignItems: "stretch" }}>
                                        {sortCatalog(cells.data ?? []).map((cell: Cell) => (
                                            <CellCard
                                                key={cell.id}
                                                cell={cell}
                                                selected={cellSelection.has(cell.id)}
                                                onToggleSelect={() => toggleCell(cell.id)}
                                                tierCells={cells.data ?? []}
                                                onToggleSelectCell={(id) => toggleCell(id)}
                                                onOpenPallet={(c) => setPalletCell(c)}
                                                onViewContents={(c, pId) => { setViewCell(c); setViewPalletId(pId); }}
                                                onQr={(c) => void handleCellQr(c)}
                                                onEdit={(c) => openEdit("cell", { ...c })}
                                                onDelete={(c) => void handleDelete("cell", c.id, c.full_address)}
                                            />
                                        ))}
                                    </Box>
                                )}
                            </>
                        )}
                    </CardContent>
                </Card>
            </Stack>

            <CreateInCellDialog
                open={floorTarget !== null}
                cell={null}
                floorPlaceId={floorTarget?.placeId ?? null}
                floorLevel={floorTarget?.level ?? null}
                placeLabel={String(floorTarget?.placeCode ?? "")}
                onClose={() => setFloorTarget(null)}
                onSuccess={() => { setFloorTarget(null); setMessage("Тара поставлена на пол."); }}
            />

            <ContainerDetailDialog
                open={detailContainerId !== null}
                containerId={detailContainerId}
                onClose={() => setDetailContainerId(null)}
                onOpenPlace={(pid) => { if (selectedZone !== null) setPlaceCard({ zoneId: selectedZone, placeId: pid }); }}
            />

            <CreateNodeDialog
                open={createNode !== null}
                room={createNode}
                onClose={() => setCreateNode(null)}
                onSuccess={(m) => { setCreateNode(null); setMessage(m); }}
            />

            <PlaceCardDialog
                open={placeCard !== null}
                zoneId={placeCard?.zoneId ?? null}
                placeId={placeCard?.placeId ?? null}
                roomName={(rooms.data ?? []).find((r) => r.id === selectedRoom)?.name ?? ""}
                onClose={() => setPlaceCard(null)}
            />

            <ZoneEntityDialog
                open={zoneDialog !== null}
                state={zoneDialog}
                onClose={() => setZoneDialog(null)}
                onSuccess={(m) => { setZoneDialog(null); setMessage(m); }}
            />

            <TopologyEntityDialog
                open={dialogOpen}
                kind={dialogKind}
                parentId={dialogParentId}
                initial={dialogInitial}
                addressPrefix={dialogAddressPrefix}
                usedTierCodes={dialogKind === "tier" ? (tiers.data ?? []).map((t) => t.code) : []}
                onClose={() => setDialogOpen(false)}
                onSuccess={(msg) => setMessage(msg)}
            />

            <PalletDialog
                open={palletCell !== null}
                cell={palletCell}
                onClose={() => setPalletCell(null)}
                onSuccess={(msg) => setMessage(msg)}
            />

            <CellContentsDialog
                open={viewCell !== null}
                cell={viewCell}
                palletId={viewPalletId}
                onClose={() => {
                    setViewCell(null);
                    setViewPalletId(null);
                    window.history.replaceState(null, "", "/topology");
                }}
            />

            <TopologyPrintDialog
                request={printRequest}
                onClose={() => setPrintRequest(null)}
                onSuccess={(msg) => { setPrintRequest(null); setCellSelection(new Set()); setMessage(msg); }}
            />
            <Snackbar open={message !== null} autoHideDuration={6000} onClose={() => setMessage(null)} message={message ?? ""} />
        </Box>
    );
}