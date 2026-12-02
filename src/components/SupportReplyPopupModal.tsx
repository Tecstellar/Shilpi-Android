import React, { useMemo, useRef, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { ThemeColors } from '../theme/colors';

export interface SupportReplyPopupItem {
  id: string;
  subject: string;
  issue: string;
  adminReply: string;
  repliedBy?: string | null;
  repliedAt?: string | null;
}

interface SupportReplyPopupModalProps {
  replyItem: SupportReplyPopupItem | null;
  onAcknowledge: (ticketId: string, openNotifications: boolean) => void;
}

export const SupportReplyPopupModal: React.FC<SupportReplyPopupModalProps> = ({
  replyItem,
  onAcknowledge,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (replyItem) {
      scaleAnim.setValue(0.94);
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 80,
        friction: 10,
        useNativeDriver: true,
      }).start();
    }
  }, [replyItem?.id]);

  if (!replyItem) return null;

  return (
    <Modal
      visible={Boolean(replyItem)}
      transparent
      animationType="fade"
      onRequestClose={() => onAcknowledge(replyItem.id, false)}
    >
      <View style={styles.backdrop}>
        <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
          <View style={styles.headerRow}>
            <View style={styles.iconWrap}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.2}>
                <Path d="M3 18v-6a9 9 0 0 1 18 0v6" strokeLinecap="round" strokeLinejoin="round" />
                <Path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>SHILPI SUPPORT DESK</Text>
              <Text style={styles.title}>New Reply to Your Issue</Text>
            </View>
          </View>

          <View style={styles.issueBox}>
            <Text style={styles.boxLabel}>YOUR QUERY</Text>
            <Text style={styles.issueText} numberOfLines={3}>
              {replyItem.issue}
            </Text>
          </View>

          <View style={styles.replyBox}>
            <Text style={styles.replyLabel}>SUPPORT TEAM RESPONSE</Text>
            <Text style={styles.replyText}>{replyItem.adminReply}</Text>
          </View>

          <View style={styles.btnCol}>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => onAcknowledge(replyItem.id, true)}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryText}>VIEW IN NOTIFICATIONS</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => onAcknowledge(replyItem.id, false)}
              activeOpacity={0.8}
            >
              <Text style={styles.secondaryText}>GOT IT</Text>
            </TouchableOpacity>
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
      backgroundColor: 'rgba(10, 10, 14, 0.7)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    },
    card: {
      width: '100%',
      maxWidth: 400,
      backgroundColor: '#18181f',
      borderRadius: 24,
      padding: 20,
      borderWidth: 1,
      borderColor: 'rgba(225, 45, 108, 0.45)',
      gap: 14,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    iconWrap: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    kicker: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1,
      color: colors.accent2,
    },
    title: {
      fontSize: 17,
      fontWeight: '800',
      color: '#ffffff',
      marginTop: 2,
    },
    issueBox: {
      backgroundColor: 'rgba(255,255,255,0.06)',
      borderRadius: 12,
      padding: 12,
    },
    boxLabel: {
      fontSize: 9.5,
      fontWeight: '700',
      letterSpacing: 0.8,
      color: 'rgba(255,255,255,0.55)',
      marginBottom: 4,
    },
    issueText: {
      fontSize: 12.5,
      color: 'rgba(255,255,255,0.8)',
      lineHeight: 18,
    },
    replyBox: {
      backgroundColor: 'rgba(225, 45, 108, 0.14)',
      borderWidth: 1,
      borderColor: 'rgba(225, 45, 108, 0.35)',
      borderRadius: 14,
      padding: 14,
    },
    replyLabel: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.8,
      color: colors.accent2,
      marginBottom: 5,
    },
    replyText: {
      fontSize: 14,
      fontWeight: '600',
      color: '#ffffff',
      lineHeight: 21,
    },
    btnCol: {
      gap: 8,
      marginTop: 2,
    },
    primaryBtn: {
      backgroundColor: colors.accent,
      height: 46,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryText: {
      color: '#ffffff',
      fontSize: 12.5,
      fontWeight: '800',
      letterSpacing: 0.8,
    },
    secondaryBtn: {
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryText: {
      color: 'rgba(255,255,255,0.72)',
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.7,
    },
  });
