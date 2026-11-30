import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Dimensions,
  Platform,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Polyline, Line } from 'react-native-svg';

export type ToastType = 'success' | 'warning' | 'info' | 'error';
export type WhatsAppChoice = 'regular' | 'business' | 'cancel';

interface ToastOptions {
  title?: string;
  message: string;
  type?: ToastType;
  duration?: number;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType, duration?: number, title?: string) => void;
  hideToast: () => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
  hideToast: () => {},
});

export const useToast = () => useContext(ToastContext);

// Global imperative dispatcher so non-component utils can trigger toasts
let globalShowToast: ((message: string, type?: ToastType, duration?: number, title?: string) => void) | null = null;
export const emitThemeToast = (
  message: string,
  type: ToastType = 'info',
  duration: number = 3000,
  title?: string
) => {
  if (globalShowToast) {
    globalShowToast(message, type, duration, title);
  }
};

// Global WhatsApp App Choice Modal resolver
let globalPromptWhatsAppChoice: ((resolve: (choice: WhatsAppChoice) => void) => void) | null = null;
export const requestWhatsAppChoice = (): Promise<WhatsAppChoice> => {
  return new Promise((resolve) => {
    if (globalPromptWhatsAppChoice) {
      globalPromptWhatsAppChoice(resolve);
    } else {
      resolve('regular');
    }
  });
};

const SuccessVectorIcon = ({ color = '#E8276B' }: { color?: string }) => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.8}>
    <Polyline points="20 6 9 17 4 12" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const WarningVectorIcon = ({ color = '#E8276B' }: { color?: string }) => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4}>
    <Circle cx={12} cy={12} r={9} />
    <Line x1={12} y1={8} x2={12} y2={12} strokeLinecap="round" />
    <Circle cx={12} cy={16} r={1} fill={color} />
  </Svg>
);

const InfoVectorIcon = ({ color = '#E8276B' }: { color?: string }) => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4}>
    <Circle cx={12} cy={12} r={9} />
    <Line x1={12} y1={16} x2={12} y2={12} strokeLinecap="round" />
    <Circle cx={12} cy={8} r={1} fill={color} />
  </Svg>
);

const ErrorVectorIcon = ({ color = '#E8276B' }: { color?: string }) => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4}>
    <Circle cx={12} cy={12} r={9} />
    <Line x1={15} y1={9} x2={9} y2={15} strokeLinecap="round" />
    <Line x1={9} y1={9} x2={15} y2={15} strokeLinecap="round" />
  </Svg>
);

const WhatsAppVectorIcon = ({ color = '#FFFFFF', size = 18 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.885-9.888 9.885m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.711 1.457h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </Svg>
);

const CloseVectorIcon = ({ color = '#71717A', size = 14 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4}>
    <Line x1={18} y1={6} x2={6} y2={18} strokeLinecap="round" />
    <Line x1={6} y1={6} x2={18} y2={18} strokeLinecap="round" />
  </Svg>
);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastOptions | null>(null);
  const animY = useRef(new Animated.Value(-80)).current;
  const animOpacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<any>(null);

  // WhatsApp Choice Modal state
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);
  const whatsAppResolverRef = useRef<((choice: WhatsAppChoice) => void) | null>(null);

  const hideToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    Animated.parallel([
      Animated.timing(animY, {
        toValue: -80,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(animOpacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setToast(null);
    });
  }, [animY, animOpacity]);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', duration: number = 3000, title?: string) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      setToast({ message, type, duration, title });

      animY.setValue(-60);
      animOpacity.setValue(0);

      Animated.parallel([
        Animated.spring(animY, {
          toValue: 0,
          friction: 8,
          tension: 65,
          useNativeDriver: true,
        }),
        Animated.timing(animOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      timerRef.current = setTimeout(() => {
        hideToast();
      }, duration);
    },
    [animY, animOpacity, hideToast]
  );

  const promptWhatsAppChoice = useCallback((resolve: (choice: WhatsAppChoice) => void) => {
    whatsAppResolverRef.current = resolve;
    setWhatsAppModalOpen(true);
  }, []);

  const handleWhatsAppSelect = (choice: WhatsAppChoice) => {
    setWhatsAppModalOpen(false);
    if (whatsAppResolverRef.current) {
      whatsAppResolverRef.current(choice);
      whatsAppResolverRef.current = null;
    }
  };

  useEffect(() => {
    globalShowToast = showToast;
    return () => {
      globalShowToast = null;
    };
  }, [showToast]);

  useEffect(() => {
    globalPromptWhatsAppChoice = promptWhatsAppChoice;
    return () => {
      globalPromptWhatsAppChoice = null;
    };
  }, [promptWhatsAppChoice]);

  // Derive elegant title kicker to ensure 100% uniform luxury UI across all toasts
  const toastKicker = toast
    ? toast.title ||
      (toast.type === 'success'
        ? 'SUCCESS'
        : toast.type === 'warning'
        ? 'ATTENTION'
        : toast.type === 'error'
        ? 'ALERT'
        : 'NOTICE')
    : '';

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}
      {toast && (
        <Animated.View
          style={[
            styles.toastContainer,
            {
              top: Math.max(insets.top + 8, Platform.OS === 'ios' ? 44 : 20),
              transform: [{ translateY: animY }],
              opacity: animOpacity,
            },
          ]}
          pointerEvents="box-none"
        >
          <TouchableOpacity
            style={styles.toastCard}
            onPress={hideToast}
            activeOpacity={0.9}
            accessibilityRole="alert"
            accessibilityLabel={`${toastKicker}: ${toast.message}`}
          >
            <View style={styles.iconCircle}>
              {toast.type === 'success' ? (
                <SuccessVectorIcon color="#E8276B" />
              ) : toast.type === 'warning' ? (
                <WarningVectorIcon color="#E8276B" />
              ) : toast.type === 'error' ? (
                <ErrorVectorIcon color="#E8276B" />
              ) : (
                <InfoVectorIcon color="#E8276B" />
              )}
            </View>
            <View style={styles.textCol}>
              <Text style={styles.toastTitle} numberOfLines={1}>
                {toastKicker}
              </Text>
              <Text style={styles.toastText} numberOfLines={3}>
                {toast.message}
              </Text>
            </View>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* WhatsApp or WhatsApp Business Luxury Themed Dialog Container */}
      <Modal
        visible={whatsAppModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => handleWhatsAppSelect('cancel')}
      >
        <TouchableWithoutFeedback onPress={() => handleWhatsAppSelect('cancel')}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={styles.waDialogCard}>
                {/* Dismiss X button */}
                <TouchableOpacity
                  style={styles.waCloseBtn}
                  onPress={() => handleWhatsAppSelect('cancel')}
                  activeOpacity={0.7}
                  accessibilityLabel="Close dialog"
                >
                  <CloseVectorIcon color="#71717A" size={13} />
                </TouchableOpacity>

                {/* Header Icon */}
                <View style={styles.waBadgeCircle}>
                  <WhatsAppVectorIcon color="#E8276B" size={24} />
                </View>

                {/* Header Text */}
                <Text style={styles.waDialogTitle}>Share via WhatsApp</Text>
                <Text style={styles.waDialogSubtitle}>
                  Choose which app to open
                </Text>

                {/* 2-Card App Selection Grid */}
                <View style={styles.waTilesRow}>
                  {/* WhatsApp Regular Tile */}
                  <TouchableOpacity
                    style={styles.waTile}
                    onPress={() => handleWhatsAppSelect('regular')}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="Open regular WhatsApp"
                  >
                    <View style={styles.waRegularIconCircle}>
                      <WhatsAppVectorIcon color="#25D366" size={26} />
                    </View>
                    <Text style={styles.waTileName}>WhatsApp</Text>
                    <View style={styles.waRegularBadge}>
                      <Text style={styles.waRegularBadgeText}>Personal</Text>
                    </View>
                  </TouchableOpacity>

                  {/* WhatsApp Business Tile */}
                  <TouchableOpacity
                    style={[styles.waTile, styles.waTileBusiness]}
                    onPress={() => handleWhatsAppSelect('business')}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="Open WhatsApp Business"
                  >
                    <View style={styles.waBusinessIconCircle}>
                      <WhatsAppVectorIcon color="#E8276B" size={26} />
                      <View style={styles.waFloatingBBadge}>
                        <Text style={styles.waFloatingBText}>B</Text>
                      </View>
                    </View>
                    <Text style={styles.waTileName}>Business</Text>
                    <View style={styles.waBusinessBadge}>
                      <Text style={styles.waBusinessBadgeText}>WA Business</Text>
                    </View>
                  </TouchableOpacity>
                </View>

                {/* Cancel Action */}
                <TouchableOpacity
                  style={styles.waCancelBtn}
                  onPress={() => handleWhatsAppSelect('cancel')}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                >
                  <Text style={styles.waCancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </ToastContext.Provider>
  );
};

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 99999,
    elevation: 99999,
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#F8D2E0',
    maxWidth: 440,
    width: '100%',
    shadowColor: '#E8276B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 10,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF0F5',
    borderWidth: 1.2,
    borderColor: '#FCE7F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  textCol: {
    flex: 1,
    justifyContent: 'center',
  },
  toastTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#121214',
    letterSpacing: 0.5,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  toastText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#3F3F46',
    letterSpacing: -0.2,
    lineHeight: 17,
  },

  // WhatsApp Dialog Modal Styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 18, 20, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  waDialogCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingTop: 22,
    paddingBottom: 16,
    paddingHorizontal: 16,
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
    position: 'relative',
    borderWidth: 1.5,
    borderColor: '#FCE7F0',
    shadowColor: '#E8276B',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 16,
  },
  waCloseBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F4F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  waBadgeCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFF0F5',
    borderWidth: 1.5,
    borderColor: '#FCE7F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  waDialogTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#121214',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  waDialogSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#71717A',
    textAlign: 'center',
    marginTop: 3,
    marginBottom: 16,
    lineHeight: 16,
  },
  waTilesRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
    width: '100%',
  },
  waTile: {
    flex: 1,
    backgroundColor: '#FAFAFC',
    borderWidth: 1.5,
    borderColor: '#EFEFF2',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waTileBusiness: {
    backgroundColor: '#FFF8FA',
    borderColor: '#FCE7F0',
  },
  waRegularIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EBF9F1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  waBusinessIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFF0F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    position: 'relative',
  },
  waFloatingBBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: '#E8276B',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waFloatingBText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  waTileName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#121214',
    textAlign: 'center',
  },
  waRegularBadge: {
    marginTop: 5,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#EFEFF2',
  },
  waRegularBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  waBusinessBadge: {
    marginTop: 5,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#FFE4EF',
  },
  waBusinessBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#E8276B',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  waCancelBtn: {
    backgroundColor: '#F4F4F6',
    height: 38,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  waCancelBtnText: {
    color: '#71717A',
    fontSize: 12.5,
    fontWeight: '700',
  },
});
