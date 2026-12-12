import React, { useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ActivityIndicator,
  Button,
  Card,
  Dialog,
  HelperText,
  IconButton,
  Portal,
  Switch,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import type { ServiceCategory } from "@/types/models";
import { categorySchema, type CategoryFormValues } from "./schemas";
import {
  useAdminCategoriesQuery,
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useUpdateCategoryMutation,
} from "./useAdmin";

function CategoryDialogBody({
  initialCategory,
  saving,
  dialogError,
  onDismiss,
  onSave,
}: {
  initialCategory: ServiceCategory | null;
  saving: boolean;
  dialogError: string | null;
  onDismiss: () => void;
  onSave: (values: CategoryFormValues) => Promise<void>;
}) {
  const { t } = useTranslation();
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: initialCategory?.name ?? "",
      description: initialCategory?.description ?? "",
      is_active: initialCategory?.is_active ?? true,
    },
  });

  return (
    <>
      <Dialog.Title>
        {initialCategory ? t("common.edit") : t("admin.addCategory")}
      </Dialog.Title>
      <Dialog.Content style={styles.dialogBody}>
        <ErrorBanner message={dialogError} />
        <Controller
          control={control}
          name="name"
          render={({ field: { value, onChange } }) => (
            <View>
              <TextInput
                label={t("admin.categoryName")}
                value={value}
                onChangeText={onChange}
                mode="outlined"
                testID="category-name-input"
              />
              {errors.name ? (
                <HelperText type="error" visible>
                  {errors.name.message}
                </HelperText>
              ) : null}
            </View>
          )}
        />

        <Controller
          control={control}
          name="description"
          render={({ field: { value, onChange } }) => (
            <TextInput
              label={t("owner.description")}
              value={value ?? ""}
              onChangeText={onChange}
              mode="outlined"
              testID="category-desc-input"
            />
          )}
        />

        <Controller
          control={control}
          name="is_active"
          render={({ field: { value, onChange } }) => (
            <View style={styles.rowBetween}>
              <Text variant="bodyMedium">{t("owner.active")}</Text>
              <Switch
                value={value}
                onValueChange={onChange}
                testID="category-active-switch"
              />
            </View>
          )}
        />
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onDismiss}>{t("common.cancel")}</Button>
        <Button
          mode="contained"
          loading={saving}
          onPress={() => void handleSubmit(onSave)()}
          testID="save-category-btn"
        >
          {t("common.save")}
        </Button>
      </Dialog.Actions>
    </>
  );
}

export function CategoriesScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const categoriesQuery = useAdminCategoriesQuery();
  const createMutation = useCreateCategoryMutation();
  const updateMutation = useUpdateCategoryMutation();
  const deleteMutation = useDeleteCategoryMutation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceCategory | null>(null);

  const handleSave = async (values: CategoryFormValues) => {
    const payload = {
      name: values.name.trim(),
      description: values.description?.trim() || undefined,
      is_active: values.is_active,
    };
    try {
      if (editing) {
        await updateMutation.mutateAsync({ categoryId: editing.id, payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      setDialogOpen(false);
      setEditing(null);
    } catch {
      // Error surfaced via ErrorBanner
    }
  };

  const apiErr = categoriesQuery.error
    ? normalizeApiError(categoriesQuery.error).message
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
          {t("admin.categoriesTitle")}
        </Text>
        <Button
          mode="contained"
          onPress={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
          testID="add-category-btn"
        >
          {t("admin.addCategory")}
        </Button>
      </View>

      <ErrorBanner message={apiErr} onRetry={() => void categoriesQuery.refetch()} />

      {categoriesQuery.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : (
        <FlatList
          data={categoriesQuery.data ?? []}
          keyExtractor={(item) => String(item.id)}
          onRefresh={() => void categoriesQuery.refetch()}
          refreshing={categoriesQuery.isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Card style={styles.card} testID={`admin-category-${item.id}`}>
              <Card.Content style={styles.rowBetween}>
                <View style={styles.flex}>
                  <Text variant="titleMedium" style={styles.bold}>
                    {item.name}
                  </Text>
                  {item.description ? (
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {item.description}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.actions}>
                  <IconButton
                    icon="pencil-outline"
                    onPress={() => {
                      setEditing(item);
                      setDialogOpen(true);
                    }}
                    testID={`edit-category-${item.id}`}
                  />
                  <IconButton
                    icon="delete-outline"
                    onPress={() => deleteMutation.mutate(item.id)}
                    testID={`delete-category-${item.id}`}
                  />
                </View>
              </Card.Content>
            </Card>
          )}
          ListEmptyComponent={<EmptyState title={t("admin.emptyQueue")} />}
        />
      )}

      <Portal>
        <Dialog visible={dialogOpen} onDismiss={() => setDialogOpen(false)}>
          {dialogOpen ? (
            <CategoryDialogBody
              initialCategory={editing}
              saving={createMutation.isPending || updateMutation.isPending}
              dialogError={
                createMutation.error
                  ? normalizeApiError(createMutation.error).message
                  : updateMutation.error
                    ? normalizeApiError(updateMutation.error).message
                    : null
              }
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
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { borderRadius: 14, marginBottom: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  actions: { flexDirection: "row" },
  dialogBody: { gap: 10 },
});
