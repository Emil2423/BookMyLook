import React, { useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import * as Clipboard from "expo-clipboard";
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
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import type { TimeOffType } from "@/types/enums";
import type { Service, StaffProfile } from "@/types/models";
import { addStaffSchema } from "./schemas";
import {
  useActiveOwnerSalon,
  useAddStaffMutation,
  useAddStaffShiftMutation,
  useAddStaffTimeOffMutation,
  useOwnerServicesQuery,
  useOwnerStaffQuery,
  useRemoveStaffMutation,
  useRotateInviteCodeMutation,
  useUpdateStaffMutation,
} from "./useOwner";

const DAYS = [0, 1, 2, 3, 4, 5, 6] as const;
const TIME_OFF_TYPES: TimeOffType[] = ["BREAK", "LUNCH", "VACATION", "DAY_OFF"];

function defaultStaffTimeOffRange(): { start: string; end: string } {
  const base = Date.now() + 2 * 60 * 60 * 1000;
  return {
    start: new Date(base).toISOString(),
    end: new Date(base + 60 * 60 * 1000).toISOString(),
  };
}

function QualDialogBody({
  staff,
  services,
  saving,
  onDismiss,
  onSave,
}: {
  staff: StaffProfile;
  services: Service[];
  saving: boolean;
  onDismiss: () => void;
  onSave: (serviceIds: number[]) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [selectedIds, setSelectedIds] = useState<number[]>(() => [...staff.service_ids]);

  const toggleId = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <>
      <Dialog.Title>{t("owner.assignServices")}</Dialog.Title>
      <Dialog.Content style={styles.chipRow}>
        {services.map((svc) => (
          <Chip
            key={svc.id}
            selected={selectedIds.includes(svc.id)}
            onPress={() => toggleId(svc.id)}
            testID={`staff-qual-svc-${svc.id}`}
          >
            {svc.name}
          </Chip>
        ))}
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onDismiss}>{t("common.cancel")}</Button>
        <Button
          mode="contained"
          loading={saving}
          onPress={() => void onSave(selectedIds)}
          testID="save-staff-services-btn"
        >
          {t("common.save")}
        </Button>
      </Dialog.Actions>
    </>
  );
}

export function OwnerStaffScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { activeSalon, isSuspended } = useActiveOwnerSalon();
  const salonId = activeSalon?.id ?? null;

  const staffQuery = useOwnerStaffQuery(salonId);
  const servicesQuery = useOwnerServicesQuery(salonId);
  const rotateCode = useRotateInviteCodeMutation();
  const addStaff = useAddStaffMutation(salonId);
  const updateStaff = useUpdateStaffMutation(salonId);
  const removeStaff = useRemoveStaffMutation(salonId);
  const addShift = useAddStaffShiftMutation(salonId);
  const addTimeOff = useAddStaffTimeOffMutation(salonId);

  const [copiedNotice, setCopiedNotice] = useState(false);

  // Add Staff dialog state
  const [addOpen, setAddOpen] = useState(false);
  const [staffEmail, setStaffEmail] = useState("");
  const [staffName, setStaffName] = useState("");
  const [staffPhone, setStaffPhone] = useState("");
  const [staffSpec, setStaffSpec] = useState("");
  const [staffServiceIds, setStaffServiceIds] = useState<number[]>([]);
  const [addError, setAddError] = useState<string | null>(null);

  // Qual / Shift / Time-Off targets
  const [qualTarget, setQualTarget] = useState<StaffProfile | null>(null);
  const [shiftTarget, setShiftTarget] = useState<StaffProfile | null>(null);
  const [shiftDay, setShiftDay] = useState(0);
  const [shiftStart, setShiftStart] = useState("09:00");
  const [shiftEnd, setShiftEnd] = useState("18:00");

  const [timeOffTarget, setTimeOffTarget] = useState<StaffProfile | null>(null);
  const [defaultRange] = useState(defaultStaffTimeOffRange);
  const [timeOffType, setTimeOffType] = useState<TimeOffType>("BREAK");
  const [timeOffReason, setTimeOffReason] = useState("");

  const handleCopyCode = async () => {
    if (!activeSalon?.invite_code) return;
    await Clipboard.setStringAsync(activeSalon.invite_code);
    setCopiedNotice(true);
  };

  const handleAddStaff = async () => {
    const parsed = addStaffSchema.safeParse({
      email: staffEmail,
      full_name: staffName.trim() || undefined,
      phone: staffPhone.trim() || undefined,
      specialization: staffSpec.trim() || undefined,
      service_ids: staffServiceIds,
    });
    if (!parsed.success) {
      setAddError(parsed.error.issues[0]?.message ?? t("auth.validation.emailInvalid"));
      return;
    }
    setAddError(null);
    await addStaff.mutateAsync(parsed.data);
    setAddOpen(false);
    setStaffEmail("");
    setStaffName("");
    setStaffPhone("");
    setStaffSpec("");
    setStaffServiceIds([]);
  };

  const apiErr = staffQuery.error
    ? normalizeApiError(staffQuery.error).message
    : rotateCode.error
      ? normalizeApiError(rotateCode.error).message
      : addStaff.error
        ? normalizeApiError(addStaff.error).message
        : null;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.bold}>
          {t("owner.staffTitle")}
        </Text>
        <Button
          mode="contained"
          disabled={isSuspended || salonId === null}
          onPress={() => setAddOpen(true)}
          testID="owner-add-staff-btn"
        >
          {t("owner.addStaff")}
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

      {activeSalon ? (
        <Surface style={styles.inviteCard} elevation={1}>
          <Text variant="labelLarge">{t("owner.inviteCodeCard")}</Text>
          <Text variant="titleLarge" style={styles.codeText} testID="owner-invite-code-text">
            {activeSalon.invite_code ?? "—"}
          </Text>
          <View style={styles.actions}>
            <Button
              compact
              mode="outlined"
              icon="content-copy"
              onPress={() => void handleCopyCode()}
              testID="copy-invite-code-btn"
            >
              {t("owner.copyCode")}
            </Button>
            <Button
              compact
              mode="outlined"
              icon="refresh"
              disabled={isSuspended || rotateCode.isPending}
              loading={rotateCode.isPending}
              onPress={() => {
                setCopiedNotice(false);
                void rotateCode.mutateAsync(activeSalon.id);
              }}
              testID="regenerate-invite-code-btn"
            >
              {t("owner.regenerateCode")}
            </Button>
          </View>
          {copiedNotice ? (
            <HelperText type="info" visible>
              {t("owner.codeCopied")}
            </HelperText>
          ) : null}
        </Surface>
      ) : null}

      <ErrorBanner message={apiErr} onRetry={() => void staffQuery.refetch()} />

      {staffQuery.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : (
        <FlatList
          data={staffQuery.data ?? []}
          keyExtractor={(item) => String(item.id)}
          onRefresh={() => void staffQuery.refetch()}
          refreshing={staffQuery.isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Card style={styles.card} testID={`owner-staff-${item.id}`}>
              <Card.Content style={styles.cardBody}>
                <View style={styles.rowBetween}>
                  <View style={styles.flex}>
                    <Text variant="titleMedium" style={styles.bold}>
                      {item.full_name}
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {item.specialization} · {item.email ?? ""}
                    </Text>
                  </View>
                  <IconButton
                    icon="delete-outline"
                    disabled={isSuspended}
                    onPress={() => removeStaff.mutate(item.id)}
                    testID={`remove-staff-${item.id}`}
                  />
                </View>

                <View style={styles.actions}>
                  <Button
                    compact
                    mode="outlined"
                    disabled={isSuspended}
                    onPress={() => setQualTarget(item)}
                    testID={`edit-staff-services-${item.id}`}
                  >
                    {t("owner.assignServices")}
                  </Button>
                  <Button
                    compact
                    mode="outlined"
                    disabled={isSuspended}
                    onPress={() => setShiftTarget(item)}
                    testID={`add-staff-shift-${item.id}`}
                  >
                    {t("staff.addShift")}
                  </Button>
                  <Button
                    compact
                    mode="outlined"
                    disabled={isSuspended}
                    onPress={() => setTimeOffTarget(item)}
                    testID={`add-staff-timeoff-${item.id}`}
                  >
                    {t("staff.addTimeOff")}
                  </Button>
                </View>
              </Card.Content>
            </Card>
          )}
          ListEmptyComponent={<EmptyState title={t("common.noResults")} />}
        />
      )}

      <Portal>
        <Dialog visible={addOpen} onDismiss={() => setAddOpen(false)}>
          <Dialog.Title>{t("owner.addStaff")}</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <TextInput
              label={t("auth.email")}
              value={staffEmail}
              onChangeText={setStaffEmail}
              autoCapitalize="none"
              mode="outlined"
              testID="add-staff-email-input"
            />
            <TextInput
              label={t("auth.fullName")}
              value={staffName}
              onChangeText={setStaffName}
              mode="outlined"
              testID="add-staff-name-input"
            />
            <TextInput
              label={t("auth.phone")}
              value={staffPhone}
              onChangeText={setStaffPhone}
              mode="outlined"
              testID="add-staff-phone-input"
            />
            <TextInput
              label={t("staff.specializationLabel")}
              value={staffSpec}
              onChangeText={setStaffSpec}
              mode="outlined"
              testID="add-staff-spec-input"
            />
            <View style={styles.chipRow}>
              {(servicesQuery.data ?? []).map((svc) => (
                <Chip
                  key={svc.id}
                  selected={staffServiceIds.includes(svc.id)}
                  onPress={() =>
                    setStaffServiceIds((prev) =>
                      prev.includes(svc.id) ? prev.filter((x) => x !== svc.id) : [...prev, svc.id],
                    )
                  }
                  testID={`add-staff-service-${svc.id}`}
                >
                  {svc.name}
                </Chip>
              ))}
            </View>
            {addError ? (
              <HelperText type="error" visible>
                {addError}
              </HelperText>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setAddOpen(false)}>{t("common.cancel")}</Button>
            <Button
              mode="contained"
              loading={addStaff.isPending}
              onPress={() => void handleAddStaff()}
              testID="confirm-add-staff-btn"
            >
              {t("common.save")}
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={Boolean(qualTarget)} onDismiss={() => setQualTarget(null)}>
          {qualTarget ? (
            <QualDialogBody
              staff={qualTarget}
              services={servicesQuery.data ?? []}
              saving={updateStaff.isPending}
              onDismiss={() => setQualTarget(null)}
              onSave={async (serviceIds) => {
                await updateStaff.mutateAsync({
                  staffId: qualTarget.id,
                  payload: { service_ids: serviceIds },
                });
                setQualTarget(null);
              }}
            />
          ) : null}
        </Dialog>

        <Dialog visible={Boolean(shiftTarget)} onDismiss={() => setShiftTarget(null)}>
          <Dialog.Title>{t("staff.addShift")}</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <View style={styles.chipRow}>
              {DAYS.map((d) => (
                <Chip
                  key={d}
                  selected={shiftDay === d}
                  onPress={() => setShiftDay(d)}
                  testID={`staff-shift-day-${d}`}
                >
                  {t(`common.days.${d}`).slice(0, 3)}
                </Chip>
              ))}
            </View>
            <TextInput
              label={t("staff.startTime")}
              value={shiftStart}
              onChangeText={setShiftStart}
              mode="outlined"
              testID="staff-shift-start"
            />
            <TextInput
              label={t("staff.endTime")}
              value={shiftEnd}
              onChangeText={setShiftEnd}
              mode="outlined"
              testID="staff-shift-end"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShiftTarget(null)}>{t("common.cancel")}</Button>
            <Button
              mode="contained"
              loading={addShift.isPending}
              onPress={async () => {
                if (!shiftTarget) return;
                await addShift.mutateAsync({
                  staffId: shiftTarget.id,
                  payload: { day_of_week: shiftDay, start_time: shiftStart, end_time: shiftEnd },
                });
                setShiftTarget(null);
              }}
              testID="save-staff-shift-btn"
            >
              {t("common.save")}
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={Boolean(timeOffTarget)} onDismiss={() => setTimeOffTarget(null)}>
          <Dialog.Title>{t("staff.addTimeOff")}</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <View style={styles.chipRow}>
              {TIME_OFF_TYPES.map((itemType) => (
                <Chip
                  key={itemType}
                  selected={timeOffType === itemType}
                  onPress={() => setTimeOffType(itemType)}
                  testID={`staff-timeoff-type-${itemType}`}
                >
                  {t(`enums.timeOffType.${itemType}`)}
                </Chip>
              ))}
            </View>
            <TextInput
              label={t("staff.reason")}
              value={timeOffReason}
              onChangeText={setTimeOffReason}
              mode="outlined"
              testID="staff-timeoff-reason"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setTimeOffTarget(null)}>{t("common.cancel")}</Button>
            <Button
              mode="contained"
              loading={addTimeOff.isPending}
              onPress={async () => {
                if (!timeOffTarget) return;
                await addTimeOff.mutateAsync({
                  staffId: timeOffTarget.id,
                  payload: {
                    start_datetime: defaultRange.start,
                    end_datetime: defaultRange.end,
                    type: timeOffType,
                    reason: timeOffReason.trim() || null,
                  },
                });
                setTimeOffReason("");
                setTimeOffTarget(null);
              }}
              testID="save-staff-timeoff-btn"
            >
              {t("common.save")}
            </Button>
          </Dialog.Actions>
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
  inviteCard: { padding: 14, borderRadius: 14, gap: 8, marginBottom: 10 },
  codeText: { fontWeight: "800", letterSpacing: 1 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { borderRadius: 14, marginBottom: 8 },
  cardBody: { gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  dialogContent: { gap: 10 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
});
