import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  useWindowDimensions,
  Animated,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { ThemeColors } from '../theme/colors';

export interface ActiveInAppPopup {
  id: string;
  title?: string | null;
  placement: 'full_screen_75' | 'banner_25' | string;
  displayType: 'single_image' | 'carousel' | string;
  images: string[];
  dismissible: boolean;
  actionLabel?: string | null;
  appRoute?: string;
}

interface InAppPopupModalProps {
  popup: ActiveInAppPopup | null;
  onDismiss: (popup: ActiveInAppPopup) => void;
  onAction: (popup: ActiveInAppPopup) => void;
}

export const InAppPopupModal: React.FC<InAppPopupModalProps> = ({
  popup,
  onDismiss,
  onAction,
}) => {
  const { width, height } = useWindowDimensions();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [slideIdx, setSlideIdx] = useState(0);
  const sliderRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(18)).current;

  const images = useMemo(
    () => (Array.isArray(popup?.images) ? popup.images.filter(Boolean) : []),
    [popup?.id]
  );

  useEffect(() => {
    setSlideIdx(0);
    if (popup) {
      fadeAnim.setValue(0);
      slideAnim.setValue(18);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 240, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, tension: 75, friction: 10, useNativeDriver: true }),
      ]).start();
    }
  }, [popup?.id]);

  const isBanner = popup?.placement === 'banner_25';
  const cardWidth = isBanner ? Math.min(width - 24, 460) : Math.min(width - 32, 420);
  const mediaWidth = isBanner ? 92 : cardWidth;
  const fullMediaHeight = Math.max(240, Math.round(height * 0.5));

  // Auto-advance carousel slides for multi-image popups
  useEffect(() => {
    if (!popup || images.length <= 1 || isBanner) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => {
        const next = (prev + 1) % images.length;
        sliderRef.current?.scrollTo({ x: next * mediaWidth, animated: true });
        return next;
      });
    }, 3500);
    return () => clearInterval(timer);
  }, [popup?.id, images.length, isBanner, mediaWidth]);

  if (!popup) return null;

  const goSlide = (nextIdx: number) => {
    if (images.length === 0) return;
    const clamped = ((nextIdx % images.length) + images.length) % images.length;
    setSlideIdx(clamped);
    sliderRef.current?.scrollTo({ x: clamped * (isBanner ? mediaWidth : cardWidth), animated: true });
  };

  if (isBanner) {
    return (
      <Modal
        visible={Boolean(popup)}
        transparent
        animationType="none"
        onRequestClose={() => {
          if (popup.dismissible) onDismiss(popup);
        }}
      >
        <View style={styles.bannerOverlay} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.bannerCard,
              {
                width: cardWidth,
                maxHeight: Math.max(150, Math.round(height * 0.27)),
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {images.length > 0 && (
              <View style={styles.bannerThumbWrap}>
                <ScrollView
                  ref={sliderRef}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={(e) => {
                    const idx = Math.round(e.nativeEvent.contentOffset.x / mediaWidth);
                    setSlideIdx(idx);
                  }}
                >
                  {images.map((uri, i) => (
                    <Image
                      key={uri + i}
                      source={{ uri }}
                      style={{ width: mediaWidth, height: 104 }}
                      resizeMode="cover"
                    />
                  ))}
                </ScrollView>
                {images.length > 1 && (
                  <View style={styles.bannerSlideCount}>
                    <Text style={styles.bannerSlideCountText}>
                      {slideIdx + 1}/{images.length}
                    </Text>
                  </View>
                )}
              </View>
            )}

            <View style={styles.bannerContent}>
              <View style={styles.bannerTopRow}>
                <Text style={styles.bannerTitle} numberOfLines={2}>
                  {popup.title?.trim() || 'Shilpi Announcement'}
                </Text>
                {popup.dismissible && (
                  <TouchableOpacity
                    style={styles.closeMiniBtn}
                    onPress={() => onDismiss(popup)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4}>
                      <Path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                    </Svg>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.bannerActions}>
                <TouchableOpacity
                  style={styles.bannerActionBtn}
                  onPress={() => onAction(popup)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.bannerActionText}>
                    {popup.actionLabel?.trim() || 'Open'}
                  </Text>
                </TouchableOpacity>
                {popup.dismissible && (
                  <TouchableOpacity
                    style={styles.bannerSkipBtn}
                    onPress={() => onDismiss(popup)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.bannerSkipText}>Skip</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </Animated.View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={Boolean(popup)}
      transparent
      animationType="none"
      onRequestClose={() => {
        if (popup.dismissible) onDismiss(popup);
      }}
    >
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.fullCard,
            {
              width: cardWidth,
              maxHeight: Math.round(height * 0.76),
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {popup.dismissible && (
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => onDismiss(popup)}
              activeOpacity={0.8}
            >
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.5}>
                <Path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
              </Svg>
            </TouchableOpacity>
          )}

          {images.length > 0 && (
            <View style={{ width: cardWidth, height: fullMediaHeight, backgroundColor: '#101014' }}>
              <ScrollView
                ref={sliderRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  const idx = Math.round(e.nativeEvent.contentOffset.x / cardWidth);
                  setSlideIdx(idx);
                }}
              >
                {images.map((uri, i) => (
                  <Image
                    key={uri + i}
                    source={{ uri }}
                    style={{ width: cardWidth, height: fullMediaHeight }}
                    resizeMode="cover"
                  />
                ))}
              </ScrollView>

              {images.length > 1 && (
                <>
                  <TouchableOpacity
                    style={[styles.sliderNavBtn, { left: 10 }]}
                    onPress={() => goSlide(slideIdx - 1)}
                    activeOpacity={0.8}
                  >
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.5}>
                      <Path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.sliderNavBtn, { right: 10 }]}
                    onPress={() => goSlide(slideIdx + 1)}
                    activeOpacity={0.8}
                  >
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.5}>
                      <Path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  </TouchableOpacity>
                  <View style={styles.dotsRow}>
                    {images.map((_, idx) => (
                      <TouchableOpacity
                        key={idx}
                        onPress={() => goSlide(idx)}
                        style={[styles.dot, idx === slideIdx && styles.dotActive]}
                      />
                    ))}
                  </View>
                </>
              )}
            </View>
          )}

          <View style={styles.footer}>
            {popup.title ? <Text style={styles.title}>{popup.title}</Text> : null}

            <TouchableOpacity
              style={styles.ctaBtn}
              onPress={() => onAction(popup)}
              activeOpacity={0.86}
            >
              <Text style={styles.ctaText}>
                {(popup.actionLabel?.trim() || 'Continue').toUpperCase()}
              </Text>
            </TouchableOpacity>

            {popup.dismissible && (
              <TouchableOpacity
                style={styles.skipRow}
                onPress={() => onDismiss(popup)}
                activeOpacity={0.75}
              >
                <Text style={styles.skipText}>SKIP FOR NOW</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(10, 10, 14, 0.72)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
    },
    fullCard: {
      backgroundColor: '#18181f',
      borderRadius: 24,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.12)',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 14 },
      shadowOpacity: 0.45,
      shadowRadius: 28,
      elevation: 16,
    },
    closeBtn: {
      position: 'absolute',
      top: 12,
      right: 12,
      zIndex: 20,
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: 'rgba(18, 18, 22, 0.72)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.2)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    sliderNavBtn: {
      position: 'absolute',
      top: '50%',
      marginTop: -17,
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: 'rgba(18, 18, 22, 0.65)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    dotsRow: {
      position: 'absolute',
      bottom: 12,
      left: 0,
      right: 0,
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 6,
    },
    dot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: 'rgba(255, 255, 255, 0.42)',
    },
    dotActive: {
      width: 20,
      backgroundColor: colors.accent,
    },
    footer: {
      padding: 18,
      gap: 10,
      backgroundColor: '#18181f',
    },
    title: {
      fontSize: 17,
      fontWeight: '800',
      color: '#ffffff',
      textAlign: 'center',
      marginBottom: 2,
    },
    ctaBtn: {
      backgroundColor: colors.accent,
      height: 48,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    ctaText: {
      fontSize: 13,
      fontWeight: '800',
      letterSpacing: 0.9,
      color: '#ffffff',
    },
    skipRow: {
      paddingVertical: 6,
      alignItems: 'center',
    },
    skipText: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.9,
      color: 'rgba(255, 255, 255, 0.6)',
    },
    bannerOverlay: {
      flex: 1,
      justifyContent: 'flex-end',
      alignItems: 'center',
      paddingBottom: 86,
      paddingHorizontal: 12,
    },
    bannerCard: {
      backgroundColor: '#18181f',
      borderRadius: 20,
      padding: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      borderWidth: 1,
      borderColor: 'rgba(225, 45, 108, 0.45)',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.35,
      shadowRadius: 20,
      elevation: 14,
    },
    bannerThumbWrap: {
      width: 92,
      height: 104,
      borderRadius: 14,
      overflow: 'hidden',
      backgroundColor: '#101014',
      position: 'relative',
    },
    bannerSlideCount: {
      position: 'absolute',
      bottom: 4,
      right: 4,
      backgroundColor: 'rgba(0,0,0,0.72)',
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 8,
    },
    bannerSlideCountText: {
      color: '#ffffff',
      fontSize: 9.5,
      fontWeight: '700',
    },
    bannerContent: {
      flex: 1,
      minWidth: 0,
      gap: 10,
    },
    bannerTopRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 8,
    },
    bannerTitle: {
      flex: 1,
      fontSize: 14,
      fontWeight: '800',
      color: '#ffffff',
      lineHeight: 19,
    },
    closeMiniBtn: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: 'rgba(255,255,255,0.12)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    bannerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    bannerActionBtn: {
      backgroundColor: colors.accent,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 10,
    },
    bannerActionText: {
      color: '#ffffff',
      fontSize: 12,
      fontWeight: '800',
    },
    bannerSkipBtn: {
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    bannerSkipText: {
      color: 'rgba(255,255,255,0.65)',
      fontSize: 12,
      fontWeight: '700',
    },
  });
