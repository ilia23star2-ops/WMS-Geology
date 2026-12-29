/**
 * Диалог создания / редактирования записи справочника (пачка 2f-3a).
 *
 * Один компонент на три справочника: `research-types`, `sites`,
 * `organizations`. Различия в спец. полях:
 * - `Site` — `match_patterns: string[]`;
 * - `Organization` — `prefixes: string[]`.
 *
 * Массивы строк редактируются через `TextField` с запятыми.
 */
import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  InputLabel,
  ListItemText,
  MenuItem,
  Select,
  Stack,
  TextField,
} from "@mui/material";

import {
  useCreateCatalog,
  useUpdateCatalog,
  type CatalogKind,
  type CatalogPayload,
} from "../api";

export interface CatalogEntityInitial {
  id: number;
  code: string;
  name: string;
  description: string;
  sort_order?: number;
  is_active: boolean;
  match_patterns?: string[];
  prefixes?: string[];
  organizations?: number[];
  research_types?: number[];
}

interface CatalogEntityDialogProps {
  open: boolean;
  kind: CatalogKind;
  title: string;
  /** null — создание, объект — редактирование. */
  initial: CatalogEntityInitial | null;
  organizationOptions: { id: number; code: string; name: string }[];
  researchTypeOptions: { id: number; code: string; name: string }[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

interface FormState {
  code: string;
  name: string;
  description: string;
  sortOrder: string;
  isActive: boolean;
  /** Только для `Site`. */
  matchPatternsText: string;
  /** Только для `Organization`. */
  prefixesText: string;
  /** Только для `Site`. */
  organizationIds: number[];
  researchTypeIds: number[];
}

const EMPTY_FORM: FormState = {
  code: "",
  name: "",
  description: "",
  sortOrder: "100",
  isActive: true,
  matchPatternsText: "",
  prefixesText: "",
  organizationIds: [],
  researchTypeIds: [],
};

function formFrom(initial: CatalogEntityInitial | null): FormState {
  if (!initial) return EMPTY_FORM;
  return {
    code: initial.code,
    name: initial.name,
    description: initial.description ?? "",
    sortOrder: String(initial.sort_order ?? 100),
    isActive: initial.is_active,
    matchPatternsText: (initial.match_patterns ?? []).join(", "),
    prefixesText: (initial.prefixes ?? []).join(", "),
    organizationIds: initial.organizations ?? [],
    researchTypeIds: initial.research_types ?? [],
  };
}

import { buildCatalogPayload } from "../utils/catalogPayload";
import { extractError } from "../utils/extractError";

export default function CatalogEntityDialog({
  open,
  kind,
  title,
  initial,
  organizationOptions,
  researchTypeOptions,
  onClose,
  onSuccess,
}: CatalogEntityDialogProps) {
  const createMutation = useCreateCatalog(kind);
  const updateMutation = useUpdateCatalog(kind);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);

  const isEdit = initial !== null;
  const busy = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (open) {
      setForm(formFrom(initial));
      setError(null);
    }
  }, [open, initial]);

  const canSave = form.code.trim().length > 0 && form.name.trim().length > 0 && !busy;

  async function handleSave() {
    setError(null);
    const payload: CatalogPayload = buildCatalogPayload(kind, {
      code: form.code,
      name: form.name,
      description: form.description,
      sortOrder: form.sortOrder,
      isActive: form.isActive,
      matchPatternsText: form.matchPatternsText,
      prefixesText: form.prefixesText,
      selectedOrganizationIds: form.organizationIds,
      selectedResearchTypeIds: form.researchTypeIds,
    });

    try {
      if (isEdit && initial) {
        await updateMutation.mutateAsync({
          id: initial.id,
          payload,
        });
        onSuccess(`«${payload.name}» сохранено.`);
      } else {
        await createMutation.mutateAsync(payload);
        onSuccess(`«${payload.name}» создано.`);
      }
      onClose();
    } catch (err) {
      setError(extractError(err) ?? "Не удалось сохранить запись.");
    }
  }

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {isEdit ? `Редактировать: ${title}` : `Создать: ${title}`}
      </DialogTitle>

      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField
            label="Код"
            size="small"
            fullWidth
            value={form.code}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                code: e.target.value,
              }))
            }
            helperText="Короткое уникальное обозначение (например, ШЛ)."
          />

          <TextField
            label="Название"
            size="small"
            fullWidth
            value={form.name}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                name: e.target.value,
              }))
            }
          />

          <TextField
            label="Описание"
            size="small"
            fullWidth
            multiline
            minRows={2}
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                description: e.target.value,
              }))
            }
          />

          {(kind === "sites" || kind === "research-types") && (
            <TextField
              label={kind === "sites" ? "Паттерны распознавания" : "Слова поиска"}
              size="small"
              fullWidth
              value={form.matchPatternsText}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  matchPatternsText: e.target.value,
                }))
              }
              helperText={
                kind === "sites"
                  ? "Через запятую. Например: TST, Тест."
                  : "Через запятую. Например: шлиф, шлифы."
              }
            />
          )}

          {kind === "sites" && (
            <FormControl fullWidth size="small">
              <InputLabel id="site-orgs-label">Организации участка</InputLabel>
              <Select
                labelId="site-orgs-label"
                label="Организации участка"
                multiple
                value={form.organizationIds}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    organizationIds:
                      typeof e.target.value === "string" ? [] : e.target.value,
                  }))
                }
                renderValue={(selected) =>
                  selected
                    .map(
                      (id) =>
                        organizationOptions.find((o) => o.id === id)?.code ?? String(id),
                    )
                    .join(", ")
                }
              >
                {organizationOptions.map((o) => (
                  <MenuItem key={o.id} value={o.id}>
                    <Checkbox checked={form.organizationIds.includes(o.id)} />
                    <ListItemText primary={o.code + " — " + o.name} />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          {kind === "sites" && (
            <FormControl fullWidth size="small">
              <InputLabel id="site-rt-label">Типы исследования (ТИ)</InputLabel>
              <Select
                labelId="site-rt-label"
                label="Типы исследования (ТИ)"
                multiple
                value={form.researchTypeIds}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    researchTypeIds:
                      typeof e.target.value === "string" ? [] : e.target.value,
                  }))
                }
                renderValue={(selected) =>
                  selected
                    .map(
                      (id) =>
                        researchTypeOptions.find((r) => r.id === id)?.code ?? String(id),
                    )
                    .join(", ")
                }
              >
                {researchTypeOptions.map((r) => (
                  <MenuItem key={r.id} value={r.id}>
                    <Checkbox checked={form.researchTypeIds.includes(r.id)} />
                    <ListItemText primary={r.code + " — " + r.name} />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          {kind === "organizations" && (
            <TextField
              label="Префиксы"
              size="small"
              fullWidth
              value={form.prefixesText}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  prefixesText: e.target.value,
                }))
              }
              helperText="Через запятую. Например: TAA-A, TAA-B."
            />
          )}

          {kind === "organizations" && (
            <TextField
              label="Порядок сортировки"
              size="small"
              type="number"
              fullWidth
              value={form.sortOrder}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  sortOrder: e.target.value,
                }))
              }
              helperText="Меньше — выше в списке."
            />
          )}

          <FormControlLabel
            control={
              <Checkbox
                checked={form.isActive}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    isActive: e.target.checked,
                  }))
                }
              />
            }
            label="Активен"
          />
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Отмена
        </Button>
        <Button variant="contained" onClick={() => void handleSave()} disabled={!canSave}>
          {busy ? "Сохраняем..." : "Сохранить"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
