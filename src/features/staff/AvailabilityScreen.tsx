import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ActivityIndicator,
  Button,
  Card,
  Chip,
  HelperText,
  IconButton,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { useAuthStore } from "@/store/authStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import type { TimeOffType } from "@/types/enums";
import { formatDateTime } from "@/utils/format";
import { JoinSalonScreen } from "./JoinSalonScreen";
import {
  shiftSchema,
  timeOffSchema,
  type ShiftFormValues,
  type TimeOffFormValues,
} from "./schemas";
import {
  useCreateShiftMutation,
  useCreateTimeOffMutation,
  useDeleteShiftMutation,
  useDeleteTimeOffMutation,
  useStaffShiftsQuery,
  useStaffTimeOffQuery,
} from "./useStaff";

const DAYS = [0, 1, 2, 3, 4, 5, 6] as const;
const TIME_OFF_TYPES: TimeOffType[] = ["BREAK", "LUNCH", "VACATION", "DAY_OFF"];

function defaultTimeOffRange(): { start: string; end: string } {
  const base = Date.now() + 2 * 60 * 60 * 1000;
  return {
    start: new Date(base).toISOString(),
    end: new Date(base + 60 * 60 * 1000).toISOString(),
  };
}

export function AvailabilityScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const locale = usePreferencesStore((s) => s.locale);
  const user = useAuthStore((s) => s.user);
  const staffProfile = user?.staff_profile ?? null;
  const [defaultRange] = useState(defaultTimeOffRange);

  const shiftsQuery = useStaffShiftsQuery(Boolean(staffProfile));
  const timeOffQuery = useStaffTimeOffQuery(Boolean(staffProfile));
  const createShift = useCreateShiftMutation();
  const deleteShift = useDeleteShiftMutation();
  const createTimeOff = useCreateTimeOffMutation();
  const deleteTimeOff = useDeleteTimeOffMutation();

  const shiftForm = useForm<ShiftFormValues>({
    resolver: zodResolver(shiftSchema),
    defaultValues: {
      day_of_week: 0,
      start_time: "09:00",
      end_time: "18:00",
    },
  });

  const timeOffForm = useForm<TimeOffFormValues>({
    resolver: zodResolver(timeOffSchema),
    defaultValues: {
      start_datetime: defaultRange.start,
      end_datetime: defaultRange.end,
      type: "BREAK",
      reason: "",
    },
  });

  if (!staffProfile) {
    return <JoinSalonScreen />;
  }

  const onCreateShift = async (values: ShiftFormValues) => {
    try {
      await createShift.mutateAsync(values);
    } catch {
      // Error surfaced via createShift.error
    }
  };

  const onCreateTimeOff = async (values: TimeOffFormValues) => {
    try {
      await createTimeOff.mutateAsync({
        start_datetime: values.start_datetime.trim(),
        end_datetime: values.end_datetime.trim(),
        type: values.type,
        reason: values.reason?.trim() || undefined,
      });
      timeOffForm.setValue("reason", "");
    } catch {
      // Error surfaced via createTimeOff.error
    }
  };

  const apiErr = shiftsQuery.error
    ? normalizeApiError(shiftsQuery.error).message
    : timeOffQuery.error
      ? normalizeApiError(timeOffQuery.error).message
      : createShift.error
        ? normalizeApiError(createShift.error).message
        : deleteShift.error
          ? normalizeApiError(deleteShift.error).message
          : createTimeOff.error
            ? normalizeApiError(createTimeOff.error).message
            : deleteTimeOff.error
              ? normalizeApiError(deleteTimeOff.error).message
              : null;

  const shiftErr =
    shiftForm.formState.errors.end_time?.message ??
    shiftForm.formState.errors.start_time?.message ??
    null;
  const timeOffErr =
    timeOffForm.formState.errors.end_datetime?.message ??
    timeOffForm.formState.errors.start_datetime?.message ??
    null;

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.container}
    >
      <Text variant="headlineSmall" style={styles.heading}>
        {t("tabs.staff.availability")}
      </Text>

      <ErrorBanner
        message={apiErr}
        onRetry={() => {
          void shiftsQuery.refetch();
          void timeOffQuery.refetch();
        }}
      />

      <Surface style={styles.sectionCard} elevation={1}>
        <Text variant="titleMedium" style={styles.bold}>
          {t("staff.shifts")}
        </Text>

        <Controller
          control={shiftForm.control}
          name="day_of_week"
          render={({ field: { value, onChange } }) => (
            <View style={styles.chipRow}>
              {DAYS.map((d) => (
                <Chip
                  key={d}
                  selected={value === d}
                  onPress={() => onChange(d)}
                  testID={`shift-day-${d}`}
                >
                  {t(`common.days.${d}`).slice(0, 3)}
                </Chip>
              ))}
            </View>
          )}
        />

        <View style={styles.rowInputs}>
          <Controller
            control={shiftForm.control}
            name="start_time"
            render={({ field: { value, onChange } }) => (
              <TextInput
                label={t("staff.startTime")}
                value={value}
                onChangeText={onChange}
                mode="outlined"
                style={styles.flexInput}
                testID="shift-start-input"
              />
            )}
          />
          <Controller
            control={shiftForm.control}
            name="end_time"
            render={({ field: { value, onChange } }) => (
              <TextInput
                label={t("staff.endTime")}
                value={value}
                onChangeText={onChange}
                mode="outlined"
                style={styles.flexInput}
                testID="shift-end-input"
              />
            )}
          />
        </View>

        {shiftErr ? (
          <HelperText type="error" visible>
            {shiftErr}
          </HelperText>
        ) : null}

        <Button
          mode="contained"
          loading={createShift.isPending}
          onPress={() => void shiftForm.handleSubmit(onCreateShift)()}
          testID="add-shift-btn"
        >
          {t("staff.addShift")}
        </Button>

        {shiftsQuery.isLoading ? (
          <ActivityIndicator style={styles.loader} />
        ) : (shiftsQuery.data ?? []).length === 0 ? (
          <EmptyState title={t("common.noResults")} />
        ) : (
          (shiftsQuery.data ?? []).map((shift) => (
            <Card key={shift.id} style={styles.itemCard} testID={`staff-shift-${shift.id}`}>
              <Card.Content style={styles.itemRow}>
                <View>
                  <Text variant="titleSmall" style={styles.bold}>
                    {t(`common.days.${shift.day_of_week}`)}
                  </Text>
                  <Text variant="bodyMedium">
                    {shift.start_time} – {shift.end_time}
                  </Text>
                </View>
                <IconButton
                  icon="delete-outline"
                  onPress={() => deleteShift.mutate(shift.id)}
                  testID={`delete-shift-${shift.id}`}
                />
              </Card.Content>
            </Card>
          ))
        )}
      </Surface>

      <Surface style={styles.sectionCard} elevation={1}>
        <Text variant="titleMedium" style={styles.bold}>
          {t("staff.timeOff")}
        </Text>

        <Controller
          control={timeOffForm.control}
          name="type"
          render={({ field: { value, onChange } }) => (
            <View style={styles.chipRow}>
              {TIME_OFF_TYPES.map((itemType) => (
                <Chip
                  key={itemType}
                  selected={value === itemType}
                  onPress={() => onChange(itemType)}
                  testID={`timeoff-type-${itemType}`}
                >
                  {t(`enums.timeOffType.${itemType}`)}
                </Chip>
              ))}
            </View>
          )}
        />

        <Controller
          control={timeOffForm.control}
          name="start_datetime"
          render={({ field: { value, onChange } }) => (
            <TextInput
              label={t("staff.startTime")}
              value={value}
              onChangeText={onChange}
              mode="outlined"
              testID="timeoff-start-input"
            />
          )}
        />

        <Controller
          control={timeOffForm.control}
          name="end_datetime"
          render={({ field: { value, onChange } }) => (
            <TextInput
              label={t("staff.endTime")}
              value={value}
              onChangeText={onChange}
              mode="outlined"
              testID="timeoff-end-input"
            />
          )}
        />

        <Controller
          control={timeOffForm.control}
          name="reason"
          render={({ field: { value, onChange } }) => (
            <TextInput
              label={t("staff.reason")}
              value={value ?? ""}
              onChangeText={onChange}
              mode="outlined"
              testID="timeoff-reason-input"
            />
          )}
        />

        {timeOffErr ? (
          <HelperText type="error" visible>
            {timeOffErr}
          </HelperText>
        ) : null}

        <Button
          mode="contained"
          loading={createTimeOff.isPending}
          onPress={() => void timeOffForm.handleSubmit(onCreateTimeOff)()}
          testID="add-timeoff-btn"
        >
          {t("staff.addTimeOff")}
        </Button>

        {timeOffQuery.isLoading ? (
          <ActivityIndicator style={styles.loader} />
        ) : (
          (timeOffQuery.data ?? []).map((item) => (
            <Card key={item.id} style={styles.itemCard} testID={`staff-timeoff-${item.id}`}>
              <Card.Content style={styles.itemRow}>
                <View style={styles.flexInput}>
                  <Text variant="titleSmall" style={styles.bold}>
                    {t(`enums.timeOffType.${item.type}`)}
                  </Text>
                  <Text variant="bodySmall">
                    {formatDateTime(item.start_datetime, locale)} –{" "}
                    {formatDateTime(item.end_datetime, locale)}
                  </Text>
                  {item.reason ? <Text variant="bodySmall">{item.reason}</Text> : null}
                </View>
                <IconButton
                  icon="delete-outline"
                  onPress={() => deleteTimeOff.mutate(item.id)}
                  testID={`delete-timeoff-${item.id}`}
                />
              </Card.Content>
            </Card>
          ))
        )}
      </Surface>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 16, paddingBottom: 32 },
  heading: { fontWeight: "700" },
  sectionCard: { padding: 16, borderRadius: 16, gap: 10 },
  bold: { fontWeight: "700" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  rowInputs: { flexDirection: "row", gap: 10 },
  flexInput: { flex: 1 },
  loader: { marginVertical: 16 },
  itemCard: { marginTop: 4, borderRadius: 12 },
  itemRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
});
