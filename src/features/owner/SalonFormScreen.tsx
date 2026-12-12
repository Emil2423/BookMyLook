import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ActivityIndicator,
  Button,
  Chip,
  HelperText,
  Surface,
  Switch,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { ErrorBanner } from "@/components/ErrorBanner";
import { ImageUploadField } from "@/components/ImageUploadField";
import { useSalonDetailQuery } from "@/features/salons/useSalons";
import { useLocation } from "@/hooks/useLocation";
import type { GenderType } from "@/types/enums";
import type { LocalFileAsset, Salon, SalonOperatingHour } from "@/types/models";
import { salonFormSchema, type SalonFormValues } from "./schemas";
import {
  useCreateSalonMutation,
  useOwnerSalonsQuery,
  useSaveOperatingHoursMutation,
  useUpdateSalonMutation,
  useUploadSalonPhotoMutation,
} from "./useOwner";
import { useOwnerStore } from "@/store/ownerStore";

type HourDraft = Omit<SalonOperatingHour, "id" | "salon_id">;

function createDefaultHours(): HourDraft[] {
  return Array.from({ length: 7 }, (_, day) => ({
    day_of_week: day,
    open_time: "09:00",
    close_time: "20:00",
    is_closed: false,
  }));
}

const GENDER_TYPES: GenderType[] = ["MEN", "WOMEN", "UNISEX"];

function SalonFormInner({
  existingSalon,
  existingHours,
}: {
  existingSalon: Salon | null;
  existingHours?: SalonOperatingHour[];
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const setSelectedSalonId = useOwnerStore((s) => s.setSelectedSalonId);

  const createSalon = useCreateSalonMutation();
  const updateSalon = useUpdateSalonMutation();
  const saveHours = useSaveOperatingHoursMutation();
  const uploadPhoto = useUploadSalonPhotoMutation();
  const { coords, loading: gpsLoading, error: gpsError, requestLocation } = useLocation();

  const [manualCoords, setManualCoords] = useState<{ lat: number; lng: number } | null>(() =>
    existingSalon?.latitude && existingSalon?.longitude
      ? { lat: Number(existingSalon.latitude), lng: Number(existingSalon.longitude) }
      : null,
  );
  const [certAssets, setCertAssets] = useState<LocalFileAsset[]>([]);
  const [certError, setCertError] = useState<string | null>(null);
  const [coverAssets, setCoverAssets] = useState<LocalFileAsset[]>([]);
  const [galleryAssets, setGalleryAssets] = useState<LocalFileAsset[]>([]);
  const [customHours, setCustomHours] = useState<HourDraft[] | null>(() =>
    existingHours && existingHours.length > 0
      ? existingHours.map((oh) => ({
          day_of_week: oh.day_of_week,
          open_time: oh.open_time,
          close_time: oh.close_time,
          is_closed: oh.is_closed,
        }))
      : null,
  );

  const hours: HourDraft[] =
    customHours ??
    (existingHours && existingHours.length > 0
      ? existingHours.map((oh) => ({
          day_of_week: oh.day_of_week,
          open_time: oh.open_time,
          close_time: oh.close_time,
          is_closed: oh.is_closed,
        }))
      : createDefaultHours());

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SalonFormValues>({
    resolver: zodResolver(salonFormSchema),
    defaultValues: {
      name: existingSalon?.name ?? "",
      description: existingSalon?.description ?? "",
      gender_type: existingSalon?.gender_type ?? "UNISEX",
      address: existingSalon?.address ?? "",
      city: existingSalon?.city ?? "Baku",
      phone: existingSalon?.phone ?? "",
      email: existingSalon?.email ?? "",
      tax_id: existingSalon?.tax_id ?? "",
    },
  });

  const resolvedCoords = coords ?? manualCoords;

  const handleUseGps = async () => {
    const picked = await requestLocation();
    if (picked) {
      setManualCoords(picked);
    }
  };

  const updateDayHour = (day: number, patch: Partial<HourDraft>) => {
    setCustomHours((prev) =>
      (prev ?? hours).map((row) => (row.day_of_week === day ? { ...row, ...patch } : row)),
    );
  };

  const isSuspended = existingSalon?.status === "SUSPENDED";
  const isBusy =
    createSalon.isPending ||
    updateSalon.isPending ||
    saveHours.isPending ||
    uploadPhoto.isPending;

  const onSubmit = async (values: SalonFormValues) => {
    if (!existingSalon && certAssets.length === 0) {
      setCertError(t("owner.registrationCert"));
      return;
    }
    setCertError(null);

    try {
      const payload = {
        ...values,
        description: values.description?.trim() || undefined,
        latitude: resolvedCoords?.lat ?? 40.3777,
        longitude: resolvedCoords?.lng ?? 49.8519,
        registration_certificate: certAssets[0],
        cover_photo: coverAssets[0],
      };

      const saved = existingSalon
        ? await updateSalon.mutateAsync({ salonId: existingSalon.id, payload })
        : await createSalon.mutateAsync(payload);

      await saveHours.mutateAsync({ salonId: saved.id, operatingHours: hours });

      for (const asset of galleryAssets) {
        await uploadPhoto.mutateAsync({ salonId: saved.id, image: asset });
      }

      setSelectedSalonId(saved.id);
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(owner)/overview");
      }
    } catch {
      // Normalized error is surfaced via mutationErr ErrorBanner
    }
  };

  const mutationErr = createSalon.error
    ? normalizeApiError(createSalon.error).message
    : updateSalon.error
      ? normalizeApiError(updateSalon.error).message
      : saveHours.error
        ? normalizeApiError(saveHours.error).message
        : uploadPhoto.error
          ? normalizeApiError(uploadPhoto.error).message
          : null;

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.container}
    >
      <Text variant="headlineSmall" style={styles.title}>
        {t("owner.salonFormTitle")}
      </Text>

      <ErrorBanner message={mutationErr ?? gpsError} />

      <Surface style={styles.section} elevation={1}>
        <Controller
          control={control}
          name="name"
          render={({ field: { value, onChange } }) => (
            <View>
              <TextInput
                label={t("owner.salonName")}
                value={value}
                onChangeText={onChange}
                mode="outlined"
                testID="salon-name-input"
              />
              {errors.name ? (
                <HelperText type="error" visible testID="salon-name-error">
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
              multiline
              numberOfLines={2}
              testID="salon-description-input"
            />
          )}
        />

        <Text variant="labelLarge">{t("owner.genderType")}</Text>
        <Controller
          control={control}
          name="gender_type"
          render={({ field: { value, onChange } }) => (
            <View style={styles.chipRow}>
              {GENDER_TYPES.map((g) => (
                <Chip key={g} selected={value === g} onPress={() => onChange(g)}>
                  {t(`enums.gender.${g}`)}
                </Chip>
              ))}
            </View>
          )}
        />

        <Controller
          control={control}
          name="address"
          render={({ field: { value, onChange } }) => (
            <View>
              <TextInput
                label={t("owner.address")}
                value={value}
                onChangeText={onChange}
                mode="outlined"
                testID="salon-address-input"
              />
              {errors.address ? (
                <HelperText type="error" visible>
                  {errors.address.message}
                </HelperText>
              ) : null}
            </View>
          )}
        />

        <Controller
          control={control}
          name="city"
          render={({ field: { value, onChange } }) => (
            <View>
              <TextInput
                label={t("owner.city")}
                value={value}
                onChangeText={onChange}
                mode="outlined"
                testID="salon-city-input"
              />
              {errors.city ? (
                <HelperText type="error" visible>
                  {errors.city.message}
                </HelperText>
              ) : null}
            </View>
          )}
        />

        <Button
          mode="outlined"
          icon="crosshairs-gps"
          loading={gpsLoading}
          onPress={() => void handleUseGps()}
          testID="use-current-gps-btn"
        >
          {t("owner.useCurrentCoords")}
        </Button>
        {resolvedCoords ? (
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {resolvedCoords.lat.toFixed(4)}, {resolvedCoords.lng.toFixed(4)}
          </Text>
        ) : null}

        <Controller
          control={control}
          name="phone"
          render={({ field: { value, onChange } }) => (
            <View>
              <TextInput
                label={t("owner.phone")}
                value={value}
                onChangeText={onChange}
                mode="outlined"
                testID="salon-phone-input"
              />
              {errors.phone ? (
                <HelperText type="error" visible>
                  {errors.phone.message}
                </HelperText>
              ) : null}
            </View>
          )}
        />

        <Controller
          control={control}
          name="email"
          render={({ field: { value, onChange } }) => (
            <View>
              <TextInput
                label={t("owner.email")}
                value={value}
                onChangeText={onChange}
                mode="outlined"
                autoCapitalize="none"
                testID="salon-email-input"
              />
              {errors.email ? (
                <HelperText type="error" visible>
                  {errors.email.message}
                </HelperText>
              ) : null}
            </View>
          )}
        />

        <Controller
          control={control}
          name="tax_id"
          render={({ field: { value, onChange } }) => (
            <View>
              <TextInput
                label={t("owner.taxId")}
                value={value}
                onChangeText={onChange}
                mode="outlined"
                testID="salon-tax-input"
              />
              {errors.tax_id ? (
                <HelperText type="error" visible>
                  {errors.tax_id.message}
                </HelperText>
              ) : null}
            </View>
          )}
        />
      </Surface>

      <Surface style={styles.section} elevation={1}>
        <ImageUploadField
          label={t("owner.registrationCert")}
          assets={certAssets}
          multiple={false}
          onChange={(next) => {
            setCertAssets(next);
            if (next.length > 0) setCertError(null);
          }}
          testID="cert-picker"
        />
        {certError ? (
          <HelperText type="error" visible testID="cert-required-error">
            {certError}
          </HelperText>
        ) : null}
        <ImageUploadField
          label={t("owner.coverPhoto")}
          assets={coverAssets}
          multiple={false}
          onChange={setCoverAssets}
          testID="cover-picker"
        />
        <ImageUploadField
          label={t("owner.galleryPhotos")}
          assets={galleryAssets}
          multiple
          onChange={setGalleryAssets}
          testID="gallery-picker"
        />
      </Surface>

      <Surface style={styles.section} elevation={1}>
        <Text variant="titleMedium" style={styles.title}>
          {t("owner.operatingHours")}
        </Text>
        {hours.map((row) => (
          <View key={row.day_of_week} style={styles.hourRow}>
            <Text variant="labelLarge" style={styles.dayLabel}>
              {t(`common.days.${row.day_of_week}`).slice(0, 3)}
            </Text>
            <Switch
              value={!row.is_closed}
              onValueChange={(open) => updateDayHour(row.day_of_week, { is_closed: !open })}
            />
            {row.is_closed ? (
              <Text variant="bodySmall">{t("common.closed")}</Text>
            ) : (
              <View style={styles.hourInputs}>
                <TextInput
                  label={t("owner.openTime")}
                  value={row.open_time}
                  onChangeText={(v) => updateDayHour(row.day_of_week, { open_time: v })}
                  mode="outlined"
                  dense
                  style={styles.hourInput}
                />
                <TextInput
                  label={t("owner.closeTime")}
                  value={row.close_time}
                  onChangeText={(v) => updateDayHour(row.day_of_week, { close_time: v })}
                  mode="outlined"
                  dense
                  style={styles.hourInput}
                />
              </View>
            )}
          </View>
        ))}
      </Surface>

      <Button
        mode="contained"
        disabled={isBusy || isSuspended}
        loading={isBusy}
        onPress={() => void handleSubmit(onSubmit)()}
        testID="save-salon-btn"
      >
        {t("common.save")}
      </Button>
    </ScrollView>
  );
}

export function SalonFormScreen() {
  const params = useLocalSearchParams<{ salonId?: string }>();
  const editSalonId = params.salonId ? Number(params.salonId) : null;
  const salonsQuery = useOwnerSalonsQuery();

  const existingSalon =
    editSalonId !== null
      ? (salonsQuery.data ?? []).find((s) => s.id === editSalonId) ?? null
      : null;
  const detailQuery = useSalonDetailQuery(
    editSalonId && existingSalon?.status === "APPROVED" ? editSalonId : 0,
  );

  if (editSalonId !== null && salonsQuery.isLoading) {
    return <ActivityIndicator size="large" style={styles.loader} />;
  }

  const existingHours =
    existingSalon?.operating_hours && existingSalon.operating_hours.length > 0
      ? existingSalon.operating_hours
      : detailQuery.data?.operating_hours;

  return (
    <SalonFormInner
      key={existingSalon?.id ?? "new"}
      existingSalon={existingSalon}
      existingHours={existingHours}
    />
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: 48 },
  container: { padding: 16, gap: 14, paddingBottom: 36 },
  title: { fontWeight: "700" },
  section: { padding: 14, borderRadius: 14, gap: 10 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  hourRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  dayLabel: { width: 38 },
  hourInputs: { flex: 1, flexDirection: "row", gap: 8 },
  hourInput: { flex: 1 },
});
