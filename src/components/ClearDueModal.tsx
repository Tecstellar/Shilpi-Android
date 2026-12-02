import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Pressable,
  TextInput,
  StyleSheet,
  Platform,
  Keyboard,
  ActivityIndicator,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Line, Rect } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Booking, fmt, first } from '../data/prototypeData';
import { useTheme } from '../theme/ThemeContext';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';

interface ClearDueModalProps {
  visible: boolean;
  booking: Booking | null;
  clientName?: string;
  onClose: () => void;
  onConfirmPayment: (
    bookingId: string,
    amount: number,
    paymentMode: string,
    notes?: string
  ) => Promise<boolean | void> | boolean | void;
}

// ----------------- Bespoke Luxury Vector Icons (Black & Pink Theme) ----------------- //

const UpiVectorIcon = ({ color = '#ff3b7f', size = 20 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M13 2L3 14H12L11 22L21 10H12L13 2Z"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CashVectorIcon = ({ color = '#e8276b', size = 18 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x="2"
      y="5"
      width="20"
      height="14"
      rx="3"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={2} />
    <Line x1="6" y1="9" x2="6.01" y2="9" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
    <Line x1="18" y1="15" x2="18.01" y2="15" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
  </Svg>
);

const CardVectorIcon = ({ color = '#e8276b', size = 18 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x="2"
      y="5"
      width="20"
      height="14"
      rx="3"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Line x1="2" y1="10" x2="22" y2="10" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Line x1="6" y1="15" x2="10" y2="15" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Line x1="14" y1="15" x2="16" y2="15" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

const BankVectorIcon = ({ color = '#e8276b', size = 18 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 21H21M3 10H21M5 10V18M9 10V18M15 10V18M19 10V18M12 3L2 8V10H22V8L12 3Z"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const EditPencilIcon = ({ color = '#e8276b', size = 14 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 20H21M16.5 3.5A2.121 2.121 0 0 1 19.5 6.5L7 19L3 20L4 16L16.5 3.5Z"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CheckIcon = ({ color = '#ffffff', size = 12 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20 6L9 17L4 12"
      stroke={color}
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const SECONDARY_MODES = [
  {
    id: 'cash',
    label: 'Cash',
    sublabel: 'At studio',
    Icon: CashVectorIcon,
  },
  {
    id: 'card',
    label: 'Card / POS',
    sublabel: 'Debit / Credit',
    Icon: CardVectorIcon,
  },
  {
    id: 'bank_transfer',
    label: 'Bank NEFT',
    sublabel: 'IMPS / RTGS',
    Icon: BankVectorIcon,
  },
];

export const ClearDueModal: React.FC<ClearDueModalProps> = ({
  visible,
  booking,
  clientName,
  onClose,
  onConfirmPayment,
}) => {
  const { colors } = useTheme();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const isCompact = windowWidth < 360;

  const amountInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const total = useMemo(() => {
    if (!booking) return 0;
    return (
      booking.items.reduce((sum, item) => sum + item.price, 0) + (booking.travel || 0)
    );
  }, [booking]);

  const advance = booking ? booking.advance || 0 : 0;
  const currentDue = Math.max(0, total - advance);

  const [amountStr, setAmountStr] = useState<string>('');
  const [selectedMode, setSelectedMode] = useState<string>('upi');
  const [quickOption, setQuickOption] = useState<'full' | 'half' | 'custom'>('full');
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (visible && booking) {
      setAmountStr(String(currentDue));
      setQuickOption('full');
      setSelectedMode('upi');
      setSubmitting(false);
    }
  }, [visible, booking, currentDue]);

  const parsedAmount = useMemo(() => {
    const raw = amountStr.replace(/\D/g, '');
    return parseInt(raw, 10) || 0;
  }, [amountStr]);

  const remainingAfter = Math.max(0, currentDue - parsedAmount);
  const exceedsDue = parsedAmount > currentDue;
  const isValid = parsedAmount > 0 && !exceedsDue;

  const focusAmountForEditing = () => {
    setTimeout(() => {
      amountInputRef.current?.focus();
    }, 60);
  };

  const handleSelectFull = () => {
    try {
      Haptics.selectionAsync();
    } catch {}
    setAmountStr(String(currentDue));
    setQuickOption('full');
    focusAmountForEditing();
  };

  const handleSelectHalf = () => {
    try {
      Haptics.selectionAsync();
    } catch {}
    const half = Math.round(currentDue / 2);
    setAmountStr(String(half));
    setQuickOption('half');
    focusAmountForEditing();
  };

  const handleSelectCustom = () => {
    try {
      Haptics.selectionAsync();
    } catch {}
    setQuickOption('custom');
    focusAmountForEditing();
  };

  const handleChangeAmount = (txt: string) => {
    const numeric = txt.replace(/\D/g, '');
    setAmountStr(numeric);
    const val = parseInt(numeric, 10) || 0;
    const half = Math.round(currentDue / 2);
    if (val === currentDue && currentDue > 0) {
      setQuickOption('full');
    } else if (val === half && half > 0) {
      setQuickOption('half');
    } else {
      setQuickOption('custom');
    }
  };

  const handleConfirm = async () => {
    if (!booking || !isValid || submitting) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {}
    setSubmitting(true);
    try {
      await onConfirmPayment(
        booking.id,
        parsedAmount,
        selectedMode,
        parsedAmount >= currentDue
          ? 'Full balance settled'
          : `Partial due payment: ₹${parsedAmount}`
      );
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const targetClient = clientName || (booking ? first(booking.client) : 'Client');
  const halfDueVal = Math.round(currentDue / 2);

  // Keep modal cleanly inside visible area above the soft keyboard on both old & new Android phones.
  const horizontalPad = isCompact ? 10 : 16;
  const topPad = Math.max(insets.top + 8, 16);
  const bottomPad = keyboardHeight > 0 ? keyboardHeight + 10 : Math.max(insets.bottom + 12, 16);
  const maxCardHeight = Math.max(280, windowHeight - topPad - bottomPad);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.overlay,
          {
            paddingTop: topPad,
            paddingBottom: bottomPad,
            paddingHorizontal: horizontalPad,
          },
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={Keyboard.dismiss} />

        <View style={[styles.sheetContainer, { maxHeight: maxCardHeight }]}>
          <View style={[styles.card, { padding: isCompact ? 15 : 20 }]}>
            <ScrollView
              ref={scrollViewRef}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.scrollBody}
              bounces={false}
            >
              {/* Header */}
              <View style={styles.headerRow}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <View style={styles.kickerPill}>
                    <View style={[styles.kickerDot, { backgroundColor: colors.accent }]} />
                    <Text style={styles.headerKicker}>PAYMENT LEDGER</Text>
                  </View>
                  <Text
                    style={[styles.headerTitle, isCompact && { fontSize: 16 }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    Clear Due · {targetClient}
                  </Text>
                  {booking ? (
                    <Text style={styles.headerSub} numberOfLines={1}>
                      {booking.day && booking.month
                        ? `${booking.day} ${booking.month}`
                        : String(booking.bookingDate || '').split('T')[0]}{' '}
                      · {booking.items[0]?.name || 'Booking'}
                    </Text>
                  ) : null}
                </View>

                <TouchableOpacity
                  onPress={onClose}
                  style={styles.closeBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityRole="button"
                  accessibilityLabel="Close clear due modal"
                >
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.4}>
                    <Path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </TouchableOpacity>
              </View>

              {/* Black & Pink Executive Payment Ledger */}
              <View style={styles.ledgerBlackCard}>
                <View style={styles.ledgerPinkRibbon}>
                  <Text style={styles.ledgerRibbonText}>BILLING SUMMARY</Text>
                  <View style={styles.ledgerPinkBadge}>
                    <Text style={styles.ledgerPinkBadgeText}>
                      {currentDue > 0 ? 'DUE PENDING' : 'SETTLED'}
                    </Text>
                  </View>
                </View>

                <View style={styles.dueHeroRow}>
                  <View style={styles.dueHeroCol}>
                    <Text style={styles.dueHeroLabel}>TOTAL BILL</Text>
                    <Text
                      style={styles.dueHeroVal}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.78}
                    >
                      {fmt(total)}
                    </Text>
                  </View>

                  <View style={styles.dueHeroDivider} />

                  <View style={styles.dueHeroCol}>
                    <Text style={styles.dueHeroLabel}>ALREADY PAID</Text>
                    <Text
                      style={styles.dueHeroPaidVal}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.78}
                    >
                      {fmt(advance)}
                    </Text>
                  </View>

                  <View style={styles.dueHeroDivider} />

                  <View style={styles.dueCurrentPinkTile}>
                    <Text style={styles.dueCurrentLabel}>CURRENT DUE</Text>
                    <Text
                      style={styles.dueCurrentVal}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                    >
                      {fmt(currentDue)}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Editable Quick Presets (Full Due / Half Due / Custom) */}
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionLabel}>SELECT OR EDIT AMOUNT</Text>
                <Text style={styles.editableHint}>Tap amount to customize</Text>
              </View>

              <View style={styles.quickOptionsRow}>
                <TouchableOpacity
                  style={[
                    styles.quickOptionBtn,
                    quickOption === 'full' && [
                      styles.quickOptionBtnActive,
                      { borderColor: colors.accent, backgroundColor: '#fff0f6' },
                    ],
                  ]}
                  onPress={handleSelectFull}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.quickOptionTitle,
                      quickOption === 'full' && { color: colors.accent },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    Full Due
                  </Text>
                  <Text style={styles.quickOptionAmt} numberOfLines={1} adjustsFontSizeToFit>
                    {fmt(currentDue)}
                  </Text>
                </TouchableOpacity>

                {halfDueVal > 0 && halfDueVal < currentDue && (
                  <TouchableOpacity
                    style={[
                      styles.quickOptionBtn,
                      quickOption === 'half' && [
                        styles.quickOptionBtnActive,
                        { borderColor: colors.accent, backgroundColor: '#fff0f6' },
                      ],
                    ]}
                    onPress={handleSelectHalf}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.quickOptionTitle,
                        quickOption === 'half' && { color: colors.accent },
                      ]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      Half Due
                    </Text>
                    <Text style={styles.quickOptionAmt} numberOfLines={1} adjustsFontSizeToFit>
                      {fmt(halfDueVal)}
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[
                    styles.quickOptionBtn,
                    quickOption === 'custom' && [
                      styles.quickOptionBtnActive,
                      { borderColor: colors.accent, backgroundColor: '#fff0f6' },
                    ],
                  ]}
                  onPress={handleSelectCustom}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.quickOptionTitle,
                      quickOption === 'custom' && { color: colors.accent },
                    ]}
                    numberOfLines={1}
                  >
                    Manual
                  </Text>
                  <Text style={styles.quickOptionAmt} numberOfLines={1}>
                    Custom ₹
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Editable Amount Input */}
              <Pressable
                onPress={focusAmountForEditing}
                style={[
                  styles.inputContainer,
                  exceedsDue && styles.inputContainerError,
                ]}
              >
                <Text style={[styles.currencySymbol, { color: colors.accent }]}>₹</Text>
                <TextInput
                  ref={amountInputRef}
                  style={styles.amountInput}
                  value={amountStr}
                  onChangeText={handleChangeAmount}
                  onFocus={() => {
                    scrollViewRef.current?.scrollTo({ y: 95, animated: true });
                  }}
                  keyboardType={Platform.OS === 'ios' ? 'number-pad' : 'numeric'}
                  returnKeyType="done"
                  placeholder="0"
                  placeholderTextColor="#94a3b8"
                  maxLength={7}
                  selectTextOnFocus
                />
                <View style={styles.editBadge}>
                  <EditPencilIcon color={colors.accent} size={13} />
                  <Text style={[styles.editBadgeText, { color: colors.accent }]}>EDIT</Text>
                </View>
              </Pressable>

              {exceedsDue && (
                <Text style={styles.validationErrorText}>
                  Amount cannot exceed current due ({fmt(currentDue)})
                </Text>
              )}

              {/* Dynamic Due Breakdown After Payment */}
              <View style={styles.breakdownBox}>
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Collecting Now (Revenue)</Text>
                  <Text style={[styles.breakdownVal, { color: '#16a34a' }]}>
                    + {fmt(parsedAmount)}
                  </Text>
                </View>
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Remaining Balance in Due</Text>
                  <Text
                    style={[
                      styles.breakdownVal,
                      { color: remainingAfter > 0 ? '#e11d48' : '#16a34a' },
                    ]}
                  >
                    {remainingAfter > 0 ? fmt(remainingAfter) : '₹0 (Fully Paid ✓)'}
                  </Text>
                </View>
              </View>

              {/* Luxury Payment Method Selector (Featured UPI / GPay / PhonePe) */}
              <Text style={[styles.sectionLabel, { marginBottom: 10 }]}>PAYMENT METHOD</Text>

              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => {
                  try {
                    Haptics.selectionAsync();
                  } catch {}
                  setSelectedMode('upi');
                }}
                style={[
                  styles.upiSpotlightCard,
                  selectedMode === 'upi'
                    ? styles.upiSpotlightActive
                    : styles.upiSpotlightInactive,
                ]}
              >
                <View style={styles.upiSpotlightTop}>
                  <View
                    style={[
                      styles.upiIconCircle,
                      selectedMode === 'upi' && { backgroundColor: '#e8276b' },
                    ]}
                  >
                    <UpiVectorIcon
                      color={selectedMode === 'upi' ? '#ffffff' : '#e8276b'}
                      size={19}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={styles.upiTitleRow}>
                      <Text
                        style={[
                          styles.upiSpotlightTitle,
                          selectedMode !== 'upi' && { color: '#0f172a' },
                        ]}
                      >
                        UPI / GPay / PhonePe
                      </Text>
                      <View
                        style={[
                          styles.instantTag,
                          selectedMode !== 'upi' && { backgroundColor: '#ffe4ef' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.instantTagText,
                            selectedMode !== 'upi' && { color: '#be185d' },
                          ]}
                        >
                          INSTANT
                        </Text>
                      </View>
                    </View>
                    <Text
                      style={[
                        styles.upiSpotlightSub,
                        selectedMode !== 'upi' && { color: '#64748b' },
                      ]}
                    >
                      Scan QR or pay via any UPI handle
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.radioOuter,
                      selectedMode === 'upi' && {
                        borderColor: '#ff4d8d',
                        backgroundColor: '#e8276b',
                      },
                    ]}
                  >
                    {selectedMode === 'upi' && <CheckIcon color="#ffffff" size={11} />}
                  </View>
                </View>

                <View style={styles.upiBrandRow}>
                  <View
                    style={[
                      styles.upiBrandPill,
                      selectedMode !== 'upi' && styles.upiBrandPillLight,
                    ]}
                  >
                    <Text
                      style={[
                        styles.upiBrandDot,
                        { color: '#4285F4' },
                      ]}
                    >
                      ●
                    </Text>
                    <Text
                      style={[
                        styles.upiBrandText,
                        selectedMode !== 'upi' && { color: '#1e293b' },
                      ]}
                    >
                      GPay
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.upiBrandPill,
                      selectedMode !== 'upi' && styles.upiBrandPillLight,
                    ]}
                  >
                    <Text style={[styles.upiBrandDot, { color: '#8b5cf6' }]}>●</Text>
                    <Text
                      style={[
                        styles.upiBrandText,
                        selectedMode !== 'upi' && { color: '#1e293b' },
                      ]}
                    >
                      PhonePe
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.upiBrandPill,
                      selectedMode !== 'upi' && styles.upiBrandPillLight,
                    ]}
                  >
                    <Text style={[styles.upiBrandDot, { color: '#ff4d8d' }]}>●</Text>
                    <Text
                      style={[
                        styles.upiBrandText,
                        selectedMode !== 'upi' && { color: '#1e293b' },
                      ]}
                    >
                      Paytm / BHIM
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>

              {/* Secondary Payment Modes Row */}
              <View style={styles.secondaryModesRow}>
                {SECONDARY_MODES.map((mode) => {
                  const isSelected = selectedMode === mode.id;
                  return (
                    <TouchableOpacity
                      key={mode.id}
                      activeOpacity={0.82}
                      onPress={() => {
                        try {
                          Haptics.selectionAsync();
                        } catch {}
                        setSelectedMode(mode.id);
                      }}
                      style={[
                        styles.secondaryModeCard,
                        isSelected && {
                          borderColor: colors.accent,
                          backgroundColor: '#fff0f6',
                        },
                      ]}
                    >
                      <View style={styles.secondaryModeTop}>
                        <View
                          style={[
                            styles.secondaryIconWrap,
                            isSelected && { backgroundColor: '#ffe0ee' },
                          ]}
                        >
                          <mode.Icon color={isSelected ? colors.accent : '#64748b'} size={16} />
                        </View>
                        {isSelected && (
                          <View style={[styles.smallCheck, { backgroundColor: colors.accent }]}>
                            <CheckIcon color="#ffffff" size={9} />
                          </View>
                        )}
                      </View>
                      <Text
                        style={[
                          styles.secondaryModeLabel,
                          isSelected && { color: '#0f172a', fontWeight: '800' },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {mode.label}
                      </Text>
                      <Text style={styles.secondaryModeSub} numberOfLines={1}>
                        {mode.sublabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Action Buttons */}
              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={onClose}
                  disabled={submitting}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cancelBtnText}>CANCEL</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.confirmBtn,
                    { backgroundColor: colors.accent },
                    (!isValid || submitting) && styles.confirmBtnDisabled,
                  ]}
                  onPress={handleConfirm}
                  disabled={!isValid || submitting}
                  activeOpacity={0.85}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text
                      style={styles.confirmBtnText}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      CLEAR DUE · {fmt(parsedAmount)}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(6, 6, 10, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetContainer: {
    width: '100%',
    maxWidth: 440,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    maxHeight: '100%',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 14,
  },
  scrollBody: {
    paddingBottom: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  kickerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 3,
  },
  kickerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  headerKicker: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Black & Pink Executive Payment Ledger
  ledgerBlackCard: {
    backgroundColor: '#0c0c10',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#e8276b',
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#e8276b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 5,
  },
  ledgerPinkRibbon: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#260b18',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(232, 39, 107, 0.35)',
  },
  ledgerRibbonText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#fda4cf',
    letterSpacing: 1,
  },
  ledgerPinkBadge: {
    backgroundColor: '#e8276b',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  ledgerPinkBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 0.6,
  },
  dueHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 12,
    gap: 6,
  },
  dueHeroCol: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  dueHeroDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255, 107, 162, 0.25)',
  },
  dueHeroLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#9ca3af',
    letterSpacing: 0.4,
    marginBottom: 3,
  },
  dueHeroVal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  dueHeroPaidVal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#f9a8d4',
  },
  dueCurrentPinkTile: {
    flex: 1.15,
    alignItems: 'center',
    backgroundColor: '#2e0b1c',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ff4d8d',
    paddingVertical: 7,
    paddingHorizontal: 6,
  },
  dueCurrentLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ff85b3',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  dueCurrentVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#ff4d8d',
  },

  // Amount Selection
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.7,
  },
  editableHint: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#e8276b',
  },
  quickOptionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  quickOptionBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickOptionBtnActive: {
    backgroundColor: '#fff0f6',
  },
  quickOptionTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#334155',
  },
  quickOptionAmt: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    marginTop: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fdf2f8',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#fbcfe8',
    paddingHorizontal: 14,
    height: 54,
    marginBottom: 8,
  },
  inputContainerError: {
    borderColor: '#ef4444',
    backgroundColor: '#fef2f2',
  },
  currencySymbol: {
    fontSize: 22,
    fontWeight: '800',
    marginRight: 6,
  },
  amountInput: {
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    paddingVertical: 0,
  },
  editBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ffffff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fbcfe8',
  },
  editBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  validationErrorText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#dc2626',
    marginBottom: 8,
    marginLeft: 2,
  },
  breakdownBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    gap: 5,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  breakdownLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    flexShrink: 1,
  },
  breakdownVal: {
    fontSize: 12.5,
    fontWeight: '800',
  },

  // Beautiful UPI / GPay / PhonePe Spotlight Card
  upiSpotlightCard: {
    borderRadius: 16,
    padding: 13,
    borderWidth: 1.5,
    marginBottom: 10,
  },
  upiSpotlightActive: {
    backgroundColor: '#121218',
    borderColor: '#e8276b',
    shadowColor: '#e8276b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  upiSpotlightInactive: {
    backgroundColor: '#f8fafc',
    borderColor: '#e2e8f0',
  },
  upiSpotlightTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  upiIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#ffe4ef',
    alignItems: 'center',
    justifyContent: 'center',
  },
  upiTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexWrap: 'wrap',
  },
  upiSpotlightTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  instantTag: {
    backgroundColor: '#2d0d1c',
    borderWidth: 1,
    borderColor: 'rgba(255, 77, 141, 0.5)',
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
  },
  instantTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ff70a6',
    letterSpacing: 0.5,
  },
  upiSpotlightSub: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#cbd5e1',
    marginTop: 2,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  upiBrandRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
    paddingLeft: 49,
  },
  upiBrandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
  },
  upiBrandPillLight: {
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
  },
  upiBrandDot: {
    fontSize: 8,
  },
  upiBrandText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#f8fafc',
  },

  // Secondary Modes Row
  secondaryModesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  secondaryModeCard: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    paddingHorizontal: 8,
    paddingVertical: 9,
  },
  secondaryModeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  secondaryIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallCheck: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryModeLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  secondaryModeSub: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 1,
  },

  // Action Buttons
  modalActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.4,
  },
  confirmBtn: {
    flex: 1.65,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    shadowColor: '#e8276b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.26,
    shadowRadius: 8,
    elevation: 5,
  },
  confirmBtnDisabled: {
    opacity: 0.45,
    elevation: 0,
  },
  confirmBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.4,
  },
});
