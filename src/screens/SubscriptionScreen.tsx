import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Share,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeColors } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';
import { PLANS, fmt } from '../data/prototypeData';
import { apiClient } from '../services/apiClient';

const CheckVectorIcon: React.FC<{ color?: string }> = ({ color = '#ffffff' }) => (
  <Svg width={11} height={11} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3}>
    <Path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const MONTH_SHORT_ARR = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function addCalendarMonths(base: Date, months: number): Date {
  const dt = new Date(base.getTime());
  const originalDay = dt.getDate();
  dt.setMonth(dt.getMonth() + months);
  if (dt.getDate() !== originalDay) {
    dt.setDate(0);
  }
  return dt;
}

function formatDisplayDate(dateInput?: string | Date | null): string {
  if (!dateInput) return '—';
  const dt = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return '—';
  const day = String(dt.getDate()).padStart(2, '0');
  const mon = MONTH_SHORT_ARR[dt.getMonth()];
  const year = dt.getFullYear();
  return `${day} ${mon} ${year}`;
}

function computeRenewalDate(months: number, existingEndIso?: string | null, isPremium?: boolean): string {
  const now = new Date();
  let base = now;
  if (isPremium && existingEndIso) {
    const parsedEnd = new Date(existingEndIso);
    if (!Number.isNaN(parsedEnd.getTime()) && parsedEnd > now) {
      base = parsedEnd;
    }
  }
  return formatDisplayDate(addCalendarMonths(base, months));
}

function computeDaysRemaining(endIso?: string | null): number {
  if (!endIso) return 0;
  const end = new Date(endIso);
  if (Number.isNaN(end.getTime())) return 0;
  const diffMs = end.getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

interface SubscriptionHistoryItem {
  id: string;
  txnid: string;
  mihpayid?: string | null;
  planMonths: number;
  amountInr: number;
  status: string;
  paymentMode?: string | null;
  periodStart?: string | null;
  periodEnd?: string | null;
  paidAt?: string | null;
  createdAt: string;
}

interface SubscriptionScreenProps {
  isPremium?: boolean;
  subscriptionTier?: string;
  subscriptionStartDate?: string | null;
  subscriptionEndDate?: string | null;
  pendingPayuTxn?: { txnid: string; planMonths: number; amountInr: number; checkoutUrl?: string } | null;
  isInitiatingPayu?: boolean;
  isCheckingPayuStatus?: boolean;
  onPayWithPayu: (planMonths: number, total: number) => void;
  onVerifyPendingPayu?: () => void;
  onReopenPendingPayu?: () => void;
  onDismissPendingPayu?: () => void;
  onRefreshStatus?: () => void;
  onGoBack: () => void;
}

const FEATURES = [
  { title: 'Unlimited bookings & clients', body: 'No caps on orders, clients or packages.' },
  { title: 'WhatsApp confirmations & reminders', body: 'Send order, closing and payment messages in one tap.' },
  { title: 'Payments & balance tracking', body: 'Know exactly who owes what, every month.' },
  { title: 'My Gallery with Instagram links', body: 'Build a portfolio from your finished looks.' },
  { title: 'Expenses & profit reports', body: 'Monthly and annual sales, expenses and real profit.' },
  { title: 'Priority support', body: 'Reach us on WhatsApp — replies within a day.' },
];

export const SubscriptionScreen: React.FC<SubscriptionScreenProps> = ({
  isPremium = false,
  subscriptionStartDate,
  subscriptionEndDate,
  pendingPayuTxn,
  isInitiatingPayu = false,
  isCheckingPayuStatus = false,
  onPayWithPayu,
  onVerifyPendingPayu,
  onReopenPendingPayu,
  onDismissPendingPayu,
  onRefreshStatus,
}) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [selectedPlanMonths, setSelectedPlanMonths] = useState(12);
  const [history, setHistory] = useState<SubscriptionHistoryItem[]>([]);
  const [selectedReceipt, setSelectedReceipt] = useState<SubscriptionHistoryItem | null>(null);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/subscriptions/history')
      .then((res) => {
        if (active && res.data?.success && Array.isArray(res.data.data)) {
          setHistory(res.data.data);
          onRefreshStatus?.();
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isPremium, pendingPayuTxn?.txnid]);

  const currentPlan = PLANS.find((p) => p.months === selectedPlanMonths) || PLANS[2];
  const planTotal = currentPlan.perMonth * currentPlan.months;
  const gst = Math.round(planTotal - planTotal / 1.18);
  const saveAmount = 499 * currentPlan.months - planTotal;
  const renewsOn = useMemo(
    () => computeRenewalDate(currentPlan.months, subscriptionEndDate, isPremium),
    [currentPlan.months, subscriptionEndDate, isPremium]
  );
  const daysRemaining = useMemo(
    () => computeDaysRemaining(subscriptionEndDate),
    [subscriptionEndDate]
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: Math.max(insets.bottom, 24) + 96 },
      ]}
    >
      {/* 1. Hero Header Card */}
      <View style={styles.inkHeaderCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={styles.kicker}>
            {isPremium ? 'SHILPI PRO · ACTIVE' : 'SHILPI PREMIUM'}
          </Text>
          {isPremium && (
            <View style={styles.activeProPill}>
              <Text style={styles.activeProPillText}>
                {daysRemaining > 0 ? `${daysRemaining} DAYS LEFT` : 'ACTIVE'}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.priceRow}>
          <Text style={styles.priceBig}>{fmt(currentPlan.perMonth)}</Text>
          <Text style={styles.pricePerMonth}>/ month</Text>
        </View>
        <Text style={styles.headerSub}>
          {isPremium && subscriptionEndDate
            ? `Your Shilpi Pro plan is active (${formatDisplayDate(subscriptionStartDate)} – ${formatDisplayDate(subscriptionEndDate)}). Renew early to extend your validity.`
            : 'All prices include GST. Pick a billing term — longer terms cost less per month.'}
        </Text>
      </View>

      {/* Active Subscription Dates Card (for Pro members) */}
      {isPremium && subscriptionEndDate && (
        <View style={styles.activeStatusWrap}>
          <View style={styles.activeStatusCard}>
            <Text style={styles.activeStatusKicker}>CURRENT PLAN VALIDITY</Text>
            <View style={styles.activeDatesRow}>
              <View style={styles.activeDateCol}>
                <Text style={styles.activeDateLbl}>STARTED ON</Text>
                <Text style={styles.activeDateVal}>
                  {formatDisplayDate(subscriptionStartDate)}
                </Text>
              </View>
              <View style={styles.activeDateDivider} />
              <View style={styles.activeDateCol}>
                <Text style={styles.activeDateLbl}>VALID UNTIL</Text>
                <Text style={[styles.activeDateVal, { color: colors.accent }]}>
                  {formatDisplayDate(subscriptionEndDate)}
                </Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* Pending PayU Checkout Banner */}
      {pendingPayuTxn && (
        <View style={styles.pendingBannerWrap}>
          <View style={styles.pendingBannerCard}>
            <Text style={styles.pendingKicker}>PAYU CHECKOUT IN PROGRESS</Text>
            <Text style={styles.pendingTitle}>
              {pendingPayuTxn.planMonths} Months · {fmt(pendingPayuTxn.amountInr)}
            </Text>
            <Text style={styles.pendingSub}>
              Ref: {pendingPayuTxn.txnid}. Complete payment in browser, then return here or tap verify.
            </Text>
            <View style={styles.pendingBtnRow}>
              <TouchableOpacity
                style={styles.pendingVerifyBtn}
                onPress={onVerifyPendingPayu}
                disabled={isCheckingPayuStatus}
                activeOpacity={0.85}
              >
                {isCheckingPayuStatus ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.pendingVerifyText}>VERIFY STATUS</Text>
                )}
              </TouchableOpacity>
              {pendingPayuTxn.checkoutUrl && onReopenPendingPayu && (
                <TouchableOpacity
                  style={styles.pendingSecondaryBtn}
                  onPress={onReopenPendingPayu}
                  activeOpacity={0.8}
                >
                  <Text style={styles.pendingSecondaryText}>OPEN PAYU</Text>
                </TouchableOpacity>
              )}
              {onDismissPendingPayu && (
                <TouchableOpacity
                  style={styles.pendingDismissBtn}
                  onPress={onDismissPendingPayu}
                  activeOpacity={0.8}
                >
                  <Text style={styles.pendingDismissText}>CANCEL</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      )}

      {/* 2. Billing Term Radio Cards */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>BILLING TERM</Text>
      </View>

      <View style={styles.plansContainer}>
        {PLANS.map((p) => {
          const isSelected = selectedPlanMonths === p.months;
          const total = p.perMonth * p.months;
          const note =
            p.months === 3
              ? 'billed quarterly'
              : p.months === 6
              ? 'billed half-yearly'
              : 'billed yearly';

          return (
            <TouchableOpacity
              key={p.months}
              style={[styles.planCard, isSelected && styles.planCardActive]}
              onPress={() => setSelectedPlanMonths(p.months)}
              activeOpacity={0.82}
            >
              {/* Radio Ring */}
              <View style={[styles.radioRing, isSelected && styles.radioRingActive]}>
                <View style={[styles.radioDot, isSelected && styles.radioDotActive]} />
              </View>

              {/* Middle Details */}
              <View style={styles.planMiddle}>
                <View style={styles.planTitleRow}>
                  <Text style={[styles.planTerm, isSelected && styles.textWhite]}>
                    {p.months} months
                  </Text>
                  <View
                    style={[
                      styles.badge,
                      isSelected ? styles.badgeActive : styles.badgeDefault,
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        isSelected ? styles.badgeTextActive : styles.badgeTextDefault,
                      ]}
                    >
                      {p.badge.toUpperCase()}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.planPerMonthSub, isSelected && styles.textWhiteMuted]}>
                  {fmt(p.perMonth)} / month · incl. GST
                </Text>
              </View>

              {/* Right Price & Note */}
              <View style={styles.planRight}>
                <Text style={[styles.planTotalBig, isSelected && styles.textWhite]}>
                  {fmt(total)}
                </Text>
                <Text style={[styles.planNote, isSelected && styles.textWhiteMuted]}>
                  {note}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 3. What You Get Checklist */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>WHAT YOU GET</Text>
      </View>

      <View style={styles.featuresList}>
        {FEATURES.map((feat, idx) => (
          <View key={idx} style={styles.featureCard}>
            <View style={styles.checkCircle}>
              <CheckVectorIcon color="#ffffff" />
            </View>
            <View style={styles.featureTextCol}>
              <Text style={styles.featureTitle}>{feat.title}</Text>
              <Text style={styles.featureBody}>{feat.body}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* 4. Tinted Summary Card */}
      <View style={styles.summaryWrap}>
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Plan total</Text>
            <Text style={styles.summaryValueBold}>{fmt(planTotal)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryMuted}>GST (18%) included</Text>
            <Text style={styles.summaryMuted}>{fmt(gst)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.saveLabel}>You save</Text>
            <Text style={styles.saveValue}>
              {saveAmount > 0 ? `${fmt(saveAmount)} vs monthly` : '—'}
            </Text>
          </View>
          <View style={styles.summaryDivider} />
          <Text style={styles.renewNote}>
            {isPremium && subscriptionEndDate
              ? `Extends your current Pro plan until ${renewsOn}.`
              : `Valid from today until ${renewsOn}. Cancel anytime — your data stays yours.`}
          </Text>
        </View>
      </View>

      {/* 5. Primary PayU CTA */}
      <View style={styles.ctaContainer}>
        <TouchableOpacity
          style={[styles.payBtn, isInitiatingPayu && { opacity: 0.7 }]}
          onPress={() => onPayWithPayu(currentPlan.months, planTotal)}
          disabled={isInitiatingPayu}
          activeOpacity={0.85}
        >
          {isInitiatingPayu ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text style={styles.payBtnText}>
              {isPremium
                ? `EXTEND PRO · ${fmt(planTotal)} · ${currentPlan.months} MONTHS`
                : `PAY ${fmt(planTotal)} · ${currentPlan.months} MONTHS`}
            </Text>
          )}
        </TouchableOpacity>
        <Text style={styles.ctaFootnote}>
          Secured by PayU · UPI, card, net banking · Instant Pro activation
        </Text>
      </View>

      {/* 6. Payment History */}
      {history.length > 0 && (
        <View style={styles.historyWrap}>
          <Text style={[styles.sectionTitle, { marginBottom: 8 }]}>
            PAYMENT HISTORY · TAP FOR RECEIPT
          </Text>
          {history.slice(0, 8).map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.historyCard}
              onPress={() => setSelectedReceipt(item)}
              activeOpacity={0.8}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.historyPlan}>
                  Shilpi Pro · {item.planMonths} Months
                </Text>
                <Text style={styles.historyMeta}>
                  {formatDisplayDate(item.paidAt || item.createdAt)} · {item.txnid}
                </Text>
                {item.periodStart && item.periodEnd && item.status === 'success' && (
                  <Text style={styles.historyPeriod}>
                    Valid: {formatDisplayDate(item.periodStart)} – {formatDisplayDate(item.periodEnd)}
                  </Text>
                )}
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.historyAmt}>{fmt(item.amountInr)}</Text>
                <Text
                  style={[
                    styles.historyStatus,
                    item.status === 'success'
                      ? { color: '#16a34a' }
                      : item.status === 'pending'
                      ? { color: '#d97706' }
                      : { color: '#dc2626' },
                  ]}
                >
                  {item.status.toUpperCase()}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Receipt Details Modal */}
      <Modal
        visible={Boolean(selectedReceipt)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedReceipt(null)}
      >
        <View style={styles.receiptBackdrop}>
          <View style={styles.receiptCard}>
            <Text style={styles.receiptKicker}>SHILPI SUBSCRIPTION RECEIPT</Text>
            <Text style={styles.receiptTitle}>
              {selectedReceipt ? `Shilpi Pro · ${selectedReceipt.planMonths} Months` : ''}
            </Text>

            {selectedReceipt && (
              <>
                <View style={styles.receiptBox}>
                  <View style={styles.receiptRow}>
                    <Text style={styles.receiptLbl}>Status</Text>
                    <Text style={styles.receiptVal}>{selectedReceipt.status.toUpperCase()}</Text>
                  </View>
                  <View style={styles.receiptRow}>
                    <Text style={styles.receiptLbl}>Total Paid (incl. 18% GST)</Text>
                    <Text style={styles.receiptVal}>{fmt(selectedReceipt.amountInr)}</Text>
                  </View>
                  <View style={styles.receiptRow}>
                    <Text style={styles.receiptLbl}>GST (18%) Included</Text>
                    <Text style={styles.receiptVal}>
                      {fmt(Math.round(selectedReceipt.amountInr - selectedReceipt.amountInr / 1.18))}
                    </Text>
                  </View>
                  <View style={styles.receiptRow}>
                    <Text style={styles.receiptLbl}>Transaction ID</Text>
                    <Text style={styles.receiptVal}>{selectedReceipt.txnid}</Text>
                  </View>
                  {selectedReceipt.mihpayid ? (
                    <View style={styles.receiptRow}>
                      <Text style={styles.receiptLbl}>PayU Reference</Text>
                      <Text style={styles.receiptVal}>{selectedReceipt.mihpayid}</Text>
                    </View>
                  ) : null}
                  {selectedReceipt.paymentMode ? (
                    <View style={styles.receiptRow}>
                      <Text style={styles.receiptLbl}>Payment Mode</Text>
                      <Text style={styles.receiptVal}>{selectedReceipt.paymentMode.toUpperCase()}</Text>
                    </View>
                  ) : null}
                  <View style={styles.receiptRow}>
                    <Text style={styles.receiptLbl}>Date</Text>
                    <Text style={styles.receiptVal}>
                      {formatDisplayDate(selectedReceipt.paidAt || selectedReceipt.createdAt)}
                    </Text>
                  </View>
                  {selectedReceipt.periodStart && selectedReceipt.periodEnd ? (
                    <View style={styles.receiptRow}>
                      <Text style={styles.receiptLbl}>Validity</Text>
                      <Text style={[styles.receiptVal, { color: '#16a34a' }]}>
                        {formatDisplayDate(selectedReceipt.periodStart)} – {formatDisplayDate(selectedReceipt.periodEnd)}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.receiptActions}>
                  <TouchableOpacity
                    style={styles.receiptShareBtn}
                    onPress={() => {
                      const gstPart = Math.round(
                        selectedReceipt.amountInr - selectedReceipt.amountInr / 1.18
                      );
                      const msg =
                        `Shilpi Pro Subscription Receipt\n` +
                        `Plan: Shilpi Pro · ${selectedReceipt.planMonths} Months\n` +
                        `Status: ${selectedReceipt.status.toUpperCase()}\n` +
                        `Amount Paid: ${fmt(selectedReceipt.amountInr)} (incl. GST ${fmt(gstPart)})\n` +
                        `Txn ID: ${selectedReceipt.txnid}\n` +
                        (selectedReceipt.mihpayid ? `PayU Ref: ${selectedReceipt.mihpayid}\n` : '') +
                        (selectedReceipt.periodStart && selectedReceipt.periodEnd
                          ? `Valid: ${formatDisplayDate(selectedReceipt.periodStart)} – ${formatDisplayDate(selectedReceipt.periodEnd)}`
                          : '');
                      Share.share({ message: msg }).catch(() => {});
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.receiptShareText}>SHARE RECEIPT</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.receiptCloseBtn}
                    onPress={() => setSelectedReceipt(null)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.receiptCloseText}>CLOSE</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: '#f4f4f6',
    },
    scrollContent: {
      paddingBottom: 28,
    },
    inkHeaderCard: {
      backgroundColor: '#121212',
      borderBottomLeftRadius: 26,
      borderBottomRightRadius: 26,
      paddingHorizontal: 20,
      paddingTop: 18,
      paddingBottom: 22,
    },
    kicker: {
      fontSize: 10,
      letterSpacing: 1.2,
      textTransform: 'uppercase',
      color: colors.accent2,
      fontWeight: '700',
    },
    priceRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 8,
      marginTop: 8,
    },
    priceBig: {
      fontSize: 42,
      fontWeight: '700',
      color: colors.accent,
      letterSpacing: -1,
    },
    pricePerMonth: {
      fontSize: 14,
      fontWeight: '700',
      color: '#ffffff',
    },
    headerSub: {
      fontSize: 12.5,
      color: 'rgba(255, 255, 255, 0.68)',
      lineHeight: 19,
      marginTop: 8,
    },
    sectionHeader: {
      paddingHorizontal: 16,
      paddingTop: 18,
      paddingBottom: 6,
    },
    sectionTitle: {
      fontSize: 10,
      letterSpacing: 1.2,
      textTransform: 'uppercase',
      fontWeight: '700',
      color: '#121212',
    },
    plansContainer: {
      paddingHorizontal: 16,
      gap: 8,
    },
    planCard: {
      backgroundColor: '#ffffff',
      borderRadius: 20,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      shadowColor: '#121212',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 3,
      elevation: 1,
    },
    planCardActive: {
      backgroundColor: '#121212',
    },
    radioRing: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: '#121212',
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioRingActive: {
      borderColor: '#ffffff',
    },
    radioDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: 'transparent',
    },
    radioDotActive: {
      backgroundColor: colors.accent,
    },
    planMiddle: {
      flex: 1,
      minWidth: 0,
    },
    planTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8,
    },
    planTerm: {
      fontSize: 16,
      fontWeight: '700',
      color: '#121212',
    },
    badge: {
      paddingVertical: 3,
      paddingHorizontal: 8,
      borderRadius: 999,
    },
    badgeDefault: {
      backgroundColor: colors.tint,
    },
    badgeActive: {
      backgroundColor: 'rgba(255, 255, 255, 0.16)',
    },
    badgeText: {
      fontSize: 9.5,
      fontWeight: '700',
      letterSpacing: 0.7,
    },
    badgeTextDefault: {
      color: colors.deep,
    },
    badgeTextActive: {
      color: '#ffffff',
    },
    planPerMonthSub: {
      fontSize: 12,
      color: 'rgba(18, 18, 18, 0.7)',
      marginTop: 4,
    },
    planRight: {
      alignItems: 'flex-end',
    },
    planTotalBig: {
      fontSize: 18,
      fontWeight: '700',
      color: '#121212',
    },
    planNote: {
      fontSize: 10.5,
      color: 'rgba(18, 18, 18, 0.65)',
      marginTop: 2,
    },
    textWhite: {
      color: '#ffffff',
    },
    textWhiteMuted: {
      color: 'rgba(255, 255, 255, 0.72)',
    },
    featuresList: {
      paddingHorizontal: 16,
      gap: 8,
    },
    featureCard: {
      backgroundColor: '#ffffff',
      borderRadius: 16,
      paddingVertical: 13,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      shadowColor: '#121212',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 3,
      elevation: 1,
    },
    checkCircle: {
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 1,
    },
    featureTextCol: {
      flex: 1,
    },
    featureTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: '#121212',
    },
    featureBody: {
      fontSize: 11.5,
      color: 'rgba(18, 18, 18, 0.6)',
      marginTop: 2,
      lineHeight: 16.5,
    },
    summaryWrap: {
      paddingHorizontal: 16,
      paddingTop: 18,
      paddingBottom: 8,
    },
    summaryCard: {
      backgroundColor: colors.tint,
      borderRadius: 20,
      paddingVertical: 14,
      paddingHorizontal: 16,
    },
    summaryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 6,
    },
    summaryLabel: {
      fontSize: 13,
      color: '#121212',
    },
    summaryValueBold: {
      fontSize: 13,
      fontWeight: '700',
      color: '#121212',
    },
    summaryMuted: {
      fontSize: 12,
      color: 'rgba(18, 18, 18, 0.6)',
    },
    saveLabel: {
      fontSize: 12,
      color: colors.deep,
    },
    saveValue: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.deep,
    },
    summaryDivider: {
      height: 1,
      backgroundColor: 'rgba(18, 18, 18, 0.1)',
      marginVertical: 12,
    },
    renewNote: {
      fontSize: 11.5,
      color: 'rgba(18, 18, 18, 0.6)',
      lineHeight: 17,
    },
    ctaContainer: {
      paddingHorizontal: 16,
      paddingTop: 8,
      gap: 8,
    },
    payBtn: {
      backgroundColor: colors.accent,
      minHeight: 50,
      paddingVertical: 16,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: colors.accent,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
      elevation: 4,
    },
    payBtnText: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1.1,
      color: '#ffffff',
    },
    ctaFootnote: {
      fontSize: 11,
      color: 'rgba(18, 18, 18, 0.5)',
      textAlign: 'center',
      lineHeight: 16,
    },
    activeProPill: {
      backgroundColor: 'rgba(22, 163, 74, 0.2)',
      borderWidth: 1,
      borderColor: '#22c55e',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    activeProPillText: {
      fontSize: 10,
      fontWeight: '800',
      color: '#4ade80',
      letterSpacing: 0.8,
    },
    activeStatusWrap: {
      paddingHorizontal: 16,
      paddingTop: 14,
    },
    activeStatusCard: {
      backgroundColor: '#ffffff',
      borderRadius: 18,
      padding: 15,
      borderWidth: 1,
      borderColor: 'rgba(18, 18, 18, 0.08)',
    },
    activeStatusKicker: {
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 1,
      color: 'rgba(18, 18, 18, 0.5)',
      marginBottom: 10,
    },
    activeDatesRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    activeDateCol: {
      flex: 1,
    },
    activeDateLbl: {
      fontSize: 10,
      fontWeight: '700',
      color: 'rgba(18, 18, 18, 0.48)',
    },
    activeDateVal: {
      fontSize: 15,
      fontWeight: '800',
      color: '#121212',
      marginTop: 2,
    },
    activeDateDivider: {
      width: 1,
      height: 30,
      backgroundColor: 'rgba(18, 18, 18, 0.1)',
      marginHorizontal: 12,
    },
    pendingBannerWrap: {
      paddingHorizontal: 16,
      paddingTop: 12,
    },
    pendingBannerCard: {
      backgroundColor: '#16161a',
      borderRadius: 18,
      padding: 15,
      borderWidth: 1,
      borderColor: colors.accent,
    },
    pendingKicker: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1,
      color: colors.accent,
    },
    pendingTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: '#ffffff',
      marginTop: 4,
    },
    pendingSub: {
      fontSize: 12,
      color: 'rgba(255, 255, 255, 0.72)',
      marginTop: 4,
      lineHeight: 17,
    },
    pendingBtnRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 12,
    },
    pendingVerifyBtn: {
      flex: 1,
      backgroundColor: colors.accent,
      paddingVertical: 10,
      borderRadius: 10,
      alignItems: 'center',
    },
    pendingVerifyText: {
      fontSize: 11,
      fontWeight: '800',
      color: '#ffffff',
      letterSpacing: 0.6,
    },
    pendingSecondaryBtn: {
      backgroundColor: 'rgba(255,255,255,0.14)',
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 10,
    },
    pendingSecondaryText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#ffffff',
    },
    pendingDismissBtn: {
      paddingHorizontal: 10,
      paddingVertical: 10,
    },
    pendingDismissText: {
      fontSize: 11,
      fontWeight: '700',
      color: 'rgba(255,255,255,0.6)',
    },
    historyWrap: {
      paddingHorizontal: 16,
      paddingTop: 22,
    },
    historyCard: {
      backgroundColor: '#ffffff',
      borderRadius: 14,
      padding: 13,
      marginBottom: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    historyPlan: {
      fontSize: 13.5,
      fontWeight: '700',
      color: '#121212',
    },
    historyMeta: {
      fontSize: 11,
      color: 'rgba(18, 18, 18, 0.55)',
      marginTop: 2,
    },
    historyPeriod: {
      fontSize: 11,
      color: '#16a34a',
      fontWeight: '600',
      marginTop: 3,
    },
    historyAmt: {
      fontSize: 14,
      fontWeight: '800',
      color: '#121212',
    },
    historyStatus: {
      fontSize: 10,
      fontWeight: '800',
      marginTop: 2,
      letterSpacing: 0.6,
    },
    receiptBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(18, 18, 18, 0.55)',
      justifyContent: 'center',
      padding: 20,
    },
    receiptCard: {
      backgroundColor: '#ffffff',
      borderRadius: 22,
      padding: 20,
    },
    receiptKicker: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1.1,
      color: colors.accent,
    },
    receiptTitle: {
      fontSize: 19,
      fontWeight: '700',
      color: '#121212',
      marginTop: 4,
      marginBottom: 14,
    },
    receiptBox: {
      backgroundColor: '#f4f4f6',
      borderRadius: 14,
      padding: 14,
      gap: 8,
    },
    receiptRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
    },
    receiptLbl: {
      fontSize: 12,
      color: 'rgba(18, 18, 18, 0.58)',
      fontWeight: '600',
    },
    receiptVal: {
      fontSize: 12,
      color: '#121212',
      fontWeight: '700',
      textAlign: 'right',
      flexShrink: 1,
    },
    receiptActions: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 16,
    },
    receiptShareBtn: {
      flex: 1,
      backgroundColor: colors.accent,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: 'center',
    },
    receiptShareText: {
      fontSize: 11.5,
      fontWeight: '800',
      color: '#ffffff',
      letterSpacing: 0.6,
    },
    receiptCloseBtn: {
      backgroundColor: '#121212',
      borderRadius: 12,
      paddingVertical: 12,
      paddingHorizontal: 18,
      alignItems: 'center',
    },
    receiptCloseText: {
      fontSize: 11.5,
      fontWeight: '800',
      color: '#ffffff',
      letterSpacing: 0.6,
    },
  });
