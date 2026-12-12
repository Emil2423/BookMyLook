import React, { useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  Chip,
  Dialog,
  HelperText,
  IconButton,
  Portal,
  Surface,
  Switch,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { GenderBadge } from "@/components/GenderBadge";
import type { GenderApplicability } from "@/types/enums";
import type { Service, ServiceCategory } from "@/types/models";
import { toNumber } from "@/utils/booking";
import { formatDuration, formatPrice } from "@/utils/format";
import { usePreferencesStore } from "@/store/preferencesStore";
import { serviceFormSchema } from "./schemas";
import {
  useActiveOwnerSalon,
  useCategoriesQuery,
  useCreateServiceMutation,
  useDeleteServiceMutation,
  useOwnerServicesQuery,
  useUpdateServiceMutation,
} from "./useOwner";

const APPLICABILITY: GenderApplicability[] = ["ALL", "MEN", "WOMEN"];

interface ServiceDialogBodyProps {
  initialService: Service | null;
  categories: ServiceCategory[];
  saving: boolean;
  dialogError: string | null;
  onDismiss: () => void;
  onSave: (payload: {
    category_id: number;
    name: string;
    description?: string;
    gender_applicability: GenderApplicability;
    price: number;
    duration_minutes: number;
    is_active: boolean;
  }) => Promise<void>;
}

function ServiceDialogBody({
  initialService,
  categories,
  saving,
  dialogError,
  onDismiss,
  onSave,
}: ServiceDialogBodyProps) {
  const { t } = useTranslation();
  const [categoryId, setCategoryId] = useState<number>(
    initialService?.category_id ?? categories[0]?.id ?? 1,
  );
  const [name, setName] = useState(initialService?.name ?? "");
  const [description, setDescription] = useState(initialService?.description ?? "");
  const [genderApplicability, setGenderApplicability] = useState<GenderApplicability>(
    initialService?.gender_applicability ?? "ALL",
  );
  const [priceText, setPriceText] = useState(
    initialService ? String(toNumber(initialService.price)) : "25",
  );
  const [durationText, setDurationText] = useState(
    initialService ? String(initialService.duration_minutes) : "30",
  );
  const [isActive, setIsActive] = useState(initialService?.is_active ?? true);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    price?: string;
    duration_minutes?: string;
  }>({});

  const handleSavePress = async () => {
    const parsedPrice = priceText.trim() === "" ? NaN : Number(priceText.trim());
    const parsedDuration = durationText.trim() === "" ? NaN : Number(durationText.trim());

    const result = serviceFormSchema.safeParse({
      category_id: categoryId,
      name,
      description: description.trim() || undefined,
      gender_applicability: genderApplicability,
      price: parsedPrice,
      duration_minutes: parsedDuration,
      is_active: isActive,
    });

    if (!result.success) {
      const nextErr: { name?: string; price?: string; duration_minutes?: string } = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0];
        if (key === "name" && !nextErr.name) nextErr.name = issue.message;
        if (key === "price" && !nextErr.price) nextErr.price = issue.message;
        if (key === "duration_minutes" && !nextErr.duration_minutes) {
          nextErr.duration_minutes = issue.message;
        }
      }
      setFieldErrors(nextErr);
      return;
    }

    setFieldErrors({});
    await onSave(result.data);
  };

  return (
    <>
      <Dialog.Title>
        {initialService ? t("common.edit") : t("owner.addService")}
      </Dialog.Title>
      <Dialog.Content style={styles.dialogContent}>
        <ErrorBanner message={dialogError} />
        <Text variant="labelLarge">{t("owner.category")}</Text>
        <View style={styles.chipRow}>
          {categories.map((cat) => (
            <Chip
              key={cat.id}
              selected={categoryId === cat.id}
              onPress={() => setCategoryId(cat.id)}
              testID={`service-cat-${cat.id}`}
            >
              {cat.name}
            </Chip>
          ))}
        </View>

        <TextInput
          label={t("owner.serviceName")}
          value={name}
          onChangeText={setName}
          mode="outlined"
          testID="service-name-input"
        />
        {fieldErrors.name ? (
          <HelperText type="error" visible>
            {fieldErrors.name}
          </HelperText>
        ) : null}

        <TextInput
          label={t("owner.description")}
          value={description}
          onChangeText={setDescription}
          mode="outlined"
          testID="service-description-input"
        />

        <View style={styles.chipRow}>
          {APPLICABILITY.map((g) => (
            <Chip
              key={g}
              selected={genderApplicability === g}
              onPress={() => setGenderApplicability(g)}
              testID={`service-gender-${g}`}
            >
              {t(`enums.gender.${g}`)}
            </Chip>
          ))}
        </View>

        <View style={styles.rowInputs}>
          <View style={styles.flex}>
            <TextInput
              label={t("owner.priceAzn")}
              value={priceText}
              onChangeText={setPriceText}
              keyboardType="decimal-pad"
              mode="outlined"
              testID="service-price-input"
            />
            {fieldErrors.price ? (
              <HelperText type="error" visible>
                {fieldErrors.price}
              </HelperText>
            ) : null}
          </View>
          <View style={styles.flex}>
            <TextInput
              label={t("owner.durationMin")}
              value={durationText}
              onChangeText={setDurationText}
              keyboardType="numeric"
              mode="outlined"
              testID="service-duration-input"
            />
            {fieldErrors.duration_minutes ? (
              <HelperText type="error" visible>
                {fieldErrors.duration_minutes}
              </HelperText>
            ) : null}
          </View>
        </View>

        <View style={styles.rowBetween}>
          <Text variant="bodyMedium">{t("owner.active")}</Text>
          <Switch
            value={isActive}
            onValueChange={setIsActive}
            testID="service-active-switch"
          />
        </View>
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onDismiss}>{t("common.cancel")}</Button>
        <Button
          mode="contained"
          loading={saving}
          onPress={() => void handleSavePress()}
          testID="save-service-btn"
        >
          {t("common.save")}
        </Button>
      </Dialog.Actions>
    </>
  );
}

export function OwnerServicesScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const locale = usePreferencesStore((s) => s.locale);
  const { activeSalon, isSuspended } = useActiveOwnerSalon();
  const salonId = activeSalon?.id ?? null;

  const servicesQuery = useOwnerServicesQuery(salonId);
  const categoriesQuery = useCategoriesQuery();
  const createMutation = useCreateServiceMutation(salonId);
  const updateMutation = useUpdateServiceMutation(salonId);
  const deleteMutation = useDeleteServiceMutation(salonId);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  const handleOpenCreate = () => {
    setEditingService(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (service: Service) => {
    setEditingService(service);
    setDialogOpen(true);
  };

  const handleSave = async (payload: {
    category_id: number;
    name: string;
    description?: string;
    gender_applicability: GenderApplicability;
    price: number;
    duration_minutes: number;
    is_active: boolean;
  }) => {
    try {
      if (editingService) {
        await updateMutation.mutateAsync({ serviceId: editingService.id, payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      setDialogOpen(false);
      setEditingService(null);
    } catch {
      // Normalized error displayed inside dialog and ErrorBanner
    }
  };

  const dialogErr = createMutation.error
    ? normalizeApiError(createMutation.error).message
    : updateMutation.error
      ? normalizeApiError(updateMutation.error).message
      : null;

  const apiErr = servicesQuery.error
    ? normalizeApiError(servicesQuery.error).message
    : createMutation.error
      ? normalizeApiError(createMutation.error).message
      : updateMutation.error
        ? normalizeApiError(updateMutation.error).message
        : deleteMutation.error
          ? normalizeApiError(deleteMutation.error).message
          : null;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.bold}>
          {t("owner.servicesTitle")}
        </Text>
        <Button
          mode="contained"
          disabled={isSuspended || salonId === null}
          onPress={handleOpenCreate}
          testID="owner-add-service-btn"
        >
          {t("owner.addService")}
        </Button>
      </View>

      {isSuspended ? (
        <Surface
          style={[styles.banner, { backgroundColor: theme.colors.errorContainer }]}
          elevation={0}
        >
          <Text variant="bodySmall" style={{ color: theme.colors.onErrorContainer }}>
            {t("owner.suspendedLockBanner")}
          </Text>
        </Surface>
      ) : null}

      <ErrorBanner message={apiErr} onRetry={() => void servicesQuery.refetch()} />

      {servicesQuery.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : (
        <FlatList
          data={servicesQuery.data ?? []}
          keyExtractor={(item) => String(item.id)}
          onRefresh={() => void servicesQuery.refetch()}
          refreshing={servicesQuery.isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Card style={styles.card} testID={`owner-service-${item.id}`}>
              <Card.Content style={styles.rowBetween}>
                <View style={styles.flex}>
                  <Text variant="titleMedium" style={styles.bold}>
                    {item.name}
                  </Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {formatDuration(item.duration_minutes, locale)} · {formatPrice(item.price)}
                  </Text>
                  <View style={styles.badgeWrap}>
                    <GenderBadge value={item.gender_applicability} />
                  </View>
                </View>
                <View style={styles.cardActions}>
                  <IconButton
                    icon="pencil-outline"
                    disabled={isSuspended}
                    onPress={() => handleOpenEdit(item)}
                    testID={`edit-service-${item.id}`}
                  />
                  <IconButton
                    icon="delete-outline"
                    disabled={isSuspended}
                    onPress={() => deleteMutation.mutate(item.id)}
                    testID={`delete-service-${item.id}`}
                  />
                </View>
              </Card.Content>
            </Card>
          )}
          ListEmptyComponent={<EmptyState title={t("common.noResults")} />}
        />
      )}

      <Portal>
        <Dialog visible={dialogOpen} onDismiss={() => setDialogOpen(false)}>
          {dialogOpen ? (
            <ServiceDialogBody
              initialService={editingService}
              categories={categoriesQuery.data ?? []}
              saving={createMutation.isPending || updateMutation.isPending}
              dialogError={dialogErr}
              onDismiss={() => setDialogOpen(false)}
              onSave={handleSave}
            />
          ) : null}
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  bold: { fontWeight: "700" },
  banner: { padding: 10, borderRadius: 10, marginBottom: 10 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { borderRadius: 14, marginBottom: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  badgeWrap: { marginTop: 4 },
  cardActions: { flexDirection: "row" },
  dialogContent: { gap: 10 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  rowInputs: { flexDirection: "row", gap: 8 },
});
