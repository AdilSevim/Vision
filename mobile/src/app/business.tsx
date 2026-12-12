import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon, IconButton } from "@/components/icon";
import { FirstRunTip } from "@/components/onboarding";
import { PressableScale } from "@/components/pressable-scale";
import { RequestCard } from "@/components/request-card";
import { Screen } from "@/components/ui";
import { VisionLockup } from "@/components/vision-identity";
import { t } from "@/i18n";
import { getProgress, logEvent, type MerchantProgress } from "@/lib/adoption";
import {
  getMyBusiness,
  getMyBusinessValue,
  getMyRequests,
  type BusinessValue,
  type MyBusiness,
  type ProductRequest,
} from "@/lib/business";
import { useAuth } from "@/providers/auth";
import { colors, radius, space, touch, type } from "@/theme";

// Spec §6: few, big, obvious actions. Voice first; no forms on the home screen.
export default function Business() {
  const { profile } = useAuth();
  const [hint, setHint] = useState<string | null>(null);
  // undefined = loading, null = no shop yet (or backend not ready).
  const [shop, setShop] = useState<MyBusiness | null | undefined>(undefined);
  const [value, setValue] = useState<BusinessValue | null>(null);
  const [requests, setRequests] = useState<ProductRequest[]>([]);
  const [progress, setProgress] = useState<MerchantProgress | null>(null);
  const firstName = profile?.full_name?.split(" ")[0] ?? "";

  // Refresh when coming back from Dükkânım, Talepler or a scan.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMyBusiness().then(
        (res) => active && setShop(res.kind === "ok" ? res.data : null),
      );
      getMyBusinessValue().then((v) => active && setValue(v));
      getMyRequests().then(
        (res) => active && setRequests(res.kind === "ok" ? res.data : []),
      );
      getProgress().then(
        (p) => active && setProgress(p?.role === "merchant" ? p : null),
      );
      return () => {
        active = false;
      };
    }, []),
  );

  const add = (mode: "voice" | "photo") => {
    setHint(null);
    // Stock needs a shop to live in.
    if (!shop) return setHint(t.scan.noShop);
    router.push({ pathname: "/scan", params: { mode } });
  };

  const answered = (id: string) => {
    setRequests((rs) => rs.filter((r) => r.request_id !== id));
    setProgress((p) =>
      p ? { ...p, requests_answered: p.requests_answered + 1 } : p,
    );
  };

  return (
    <Screen>
      <View style={styles.header}>
        <VisionLockup height={26} />
        <View style={styles.headerActions}>
          <IconButton
            icon="help"
            label={t.help.title}
            onPress={() => router.push("/help")}
          />
          <IconButton
            icon="user"
            label="Hesap"
            onPress={() => router.push("/account")}
          />
        </View>
      </View>

      <View style={{ gap: 2 }}>
        <Text style={styles.title} accessibilityRole="header">
          {t.business.title}
        </Text>
        <Text style={styles.sub}>
          {shop ? shop.name : t.business.greeting(firstName)}
        </Text>
      </View>

      <FirstRunTip id="merchant-home" text={t.tips.merchant} />

      {shop === null ? (
        <PressableScale
          accessibilityRole="button"
          onPress={() => router.push("/shop")}
          style={styles.setup}
        >
          <Icon name="store" size={24} color={colors.onPrimary} />
          <View style={styles.flex1}>
            <Text style={styles.setupTitle}>{t.shop.setupCta}</Text>
            <Text style={styles.setupSub}>{t.shop.setupSub}</Text>
          </View>
          <Icon name="arrow" color={colors.onPrimary} />
        </PressableScale>
      ) : null}

      <Checklist shop={shop} progress={progress} />

      {/* One dominant action: until the shop exists, "Dükkânını ekle" is it. */}
      {shop ? (
        <View style={{ gap: space.sm }}>
          <PressableScale
            accessibilityRole="button"
            onPress={() => add("voice")}
            style={styles.primary}
          >
            <Icon name="mic" size={22} color={colors.onPrimary} />
            <Text style={styles.primaryText}>{t.business.addVoiceMain}</Text>
          </PressableScale>
          <PressableScale
            accessibilityRole="button"
            onPress={() => add("photo")}
            style={styles.secondary}
          >
            <Icon name="camera" size={20} />
            <Text style={styles.secondaryText}>{t.business.addByPhoto}</Text>
          </PressableScale>
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        </View>
      ) : null}

      {value ? (
        <Text style={styles.value}>
          {t.value.line(
            value.directions,
            value.contacts,
            value.requests_received,
          )}
        </Text>
      ) : null}

      <View>
        <View style={styles.sectionHead}>
          <Text style={styles.section}>
            {t.business.incoming}
            {requests.length ? ` · ${requests.length}` : ""}
          </Text>
          <Pressable
            onPress={() => router.push("/requests")}
            accessibilityRole="button"
            hitSlop={10}
          >
            <Text style={styles.link}>{t.business.seeAll}</Text>
          </Pressable>
        </View>
        {requests.length === 0 ? (
          <Text style={styles.empty}>{t.requests.empty}</Text>
        ) : (
          requests
            .slice(0, 2)
            .map((r) => (
              <RequestCard key={r.request_id} r={r} onAnswered={answered} />
            ))
        )}
      </View>

      {shop ? (
        <Pressable
          onPress={() => router.push("/shop")}
          accessibilityRole="button"
          style={styles.linkRow}
        >
          <Icon name="store" size={20} color={colors.textMuted} />
          <Text style={styles.linkRowText}>{t.business.shopInfo}</Text>
          <Icon name="chevron" size={18} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </Screen>
  );
}

/** "İlk adımlar": real milestones from the database, hidden once all three are done. */
function Checklist({
  shop,
  progress,
}: {
  shop: MyBusiness | null | undefined;
  progress: MerchantProgress | null;
}) {
  if (shop === undefined) return null;
  const steps = [
    {
      key: "shop",
      label: t.checklist.shop,
      done: !!shop,
      go: () => router.push("/shop"),
    },
    {
      key: "product",
      label: t.checklist.product,
      done: (progress?.inventory_count ?? 0) > 0,
      go: () =>
        shop
          ? router.push({ pathname: "/scan", params: { mode: "voice" } })
          : router.push("/shop"),
    },
    {
      key: "reply",
      label: t.checklist.reply,
      done: (progress?.requests_answered ?? 0) > 0,
      go: () => router.push("/requests"),
    },
  ];
  // Without progress data only the shop step is knowable: don't show a list we can't keep honest.
  if (!progress) return null;
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;
  return (
    <View style={styles.checklist}>
      <View style={styles.sectionHead}>
        <Text style={styles.section}>{t.checklist.title}</Text>
        <Text style={styles.small}>
          {t.checklist.progress(done, steps.length)}
        </Text>
      </View>
      {steps.map((s) => (
        <Pressable
          key={s.key}
          disabled={s.done}
          onPress={() => {
            logEvent("checklist_step", { step: s.key });
            s.go();
          }}
          accessibilityRole="button"
          accessibilityState={{ checked: s.done, disabled: s.done }}
          style={styles.step}
        >
          <View style={[styles.stepDot, s.done && styles.stepDotDone]}>
            {s.done ? (
              <Icon name="check" size={14} color={colors.onPrimary} />
            ) : null}
          </View>
          <Text style={[styles.stepText, s.done && styles.stepTextDone]}>
            {s.label}
          </Text>
          {!s.done ? (
            <Icon name="chevron" size={18} color={colors.textMuted} />
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerActions: { flexDirection: "row", gap: space.sm },
  title: { ...type.display, color: colors.text, marginTop: space.md },
  sub: { ...type.body, color: colors.textMuted },
  flex1: { flex: 1 },
  setup: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.lg,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  setupTitle: { ...type.bigAction, color: colors.onPrimary },
  setupSub: { ...type.small, color: colors.onPrimary, opacity: 0.8 },
  primary: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  primaryText: { ...type.bigAction, color: colors.onPrimary },
  secondary: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.controlBorder,
  },
  secondaryText: { ...type.bodyStrong, color: colors.text },
  hint: { ...type.body, color: colors.textMuted, textAlign: "center" },
  value: { ...type.small, color: colors.textMuted },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: space.md,
  },
  section: { ...type.title, fontSize: 19, lineHeight: 25, color: colors.text },
  small: { ...type.small, color: colors.textMuted },
  link: { ...type.label, color: colors.text, textDecorationLine: "underline" },
  empty: { ...type.body, color: colors.textMuted },
  checklist: {
    padding: space.lg,
    paddingBottom: space.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    minHeight: touch,
  },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.controlBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  stepDotDone: { backgroundColor: colors.primary, borderColor: colors.primary },
  stepText: { ...type.bodyStrong, color: colors.text, flex: 1 },
  stepTextDone: { color: colors.textMuted, textDecorationLine: "line-through" },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    minHeight: touch + 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  linkRowText: { ...type.bodyStrong, color: colors.text, flex: 1 },
});
