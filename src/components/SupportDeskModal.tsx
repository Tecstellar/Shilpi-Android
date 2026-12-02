import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableWithoutFeedback,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { ThemeColors } from '../theme/colors';
import { apiClient } from '../services/apiClient';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';

interface SupportTicketRecord {
  id: string;
  subject: string;
  issue: string;
  status: string;
  adminReply?: string | null;
  repliedAt?: string | null;
  createdAt: string;
}

interface SupportDeskModalProps {
  visible: boolean;
  merchantName: string;
  merchantPhone: string;
  onClose: () => void;
}

export const SupportDeskModal: React.FC<SupportDeskModalProps> = ({
  visible,
  merchantName,
  merchantPhone,
  onClose,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { height: windowHeight } = useWindowDimensions();
  const keyboardHeight = useKeyboardHeight();

  const [issue, setIssue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);

  const loadTickets = async () => {
    setLoadingTickets(true);
    try {
      const res = await apiClient.get('/support/tickets');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setTickets(res.data.data);
      }
    } catch {
      // ignore non-fatal fetch error
    } finally {
      setLoadingTickets(false);
    }
  };

  useEffect(() => {
    if (visible) {
      void loadTickets();
    }
  }, [visible]);

  const handleSubmit = async () => {
    const trimmed = issue.trim();
    if (trimmed.length < 3) {
      Alert.alert('Describe Issue', 'Please type your issue before sending.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post('/support/tickets', {
        subject: 'App Settings Support Desk',
        issue: trimmed,
      });
      if (!res.data?.success) {
        throw new Error(res.data?.error?.message || 'Could not submit issue.');
      }
      setIssue('');
      await loadTickets();
      Alert.alert(
        'Sent to Support Desk',
        'Your issue has been sent to our support team. When we reply, you will receive an in-app pop-up and notification.'
      );
    } catch (err: any) {
      Alert.alert('Support Desk', err?.message || 'Could not send request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const maxCardHeight = Math.max(
    320,
    windowHeight - keyboardHeight - (keyboardHeight > 0 ? 36 : 90)
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={[styles.backdrop, { paddingBottom: Math.max(16, keyboardHeight + 12) }]}>
          <TouchableWithoutFeedback>
            <View style={[styles.sheet, { maxHeight: maxCardHeight }]}>
              <View style={styles.header}>
                <View>
                  <Text style={styles.kicker}>SHILPI SUPPORT DESK</Text>
                  <Text style={styles.title}>Report an Issue or Query</Text>
                </View>
                <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#121212" strokeWidth={2.2}>
                    <Path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                  </Svg>
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.scrollBody}
              >
                <View style={styles.prefillRow}>
                  <View style={styles.prefillBox}>
                    <Text style={styles.prefillLabel}>YOUR NAME</Text>
                    <Text style={styles.prefillValue} numberOfLines={1}>
                      {merchantName || 'Shilpi Artist'}
                    </Text>
                  </View>
                  <View style={styles.prefillBox}>
                    <Text style={styles.prefillLabel}>REGISTERED NUMBER</Text>
                    <Text style={styles.prefillValue} numberOfLines={1}>
                      {merchantPhone || 'Linked Account'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.inputLabel}>DESCRIBE YOUR ISSUE</Text>
                <TextInput
                  style={styles.textArea}
                  value={issue}
                  onChangeText={setIssue}
                  placeholder="Type your question, bug, billing issue, or request..."
                  placeholderTextColor="rgba(18, 18, 18, 0.4)"
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  editable={!submitting}
                />

                <TouchableOpacity
                  style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
                  onPress={handleSubmit}
                  disabled={submitting}
                  activeOpacity={0.85}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.submitText}>SEND TO SUPPORT DESK</Text>
                  )}
                </TouchableOpacity>

                <View style={styles.historySection}>
                  <Text style={styles.historyHeading}>RECENT SUPPORT QUERIES</Text>
                  {loadingTickets ? (
                    <Text style={styles.emptyText}>Loading previous queries...</Text>
                  ) : tickets.length === 0 ? (
                    <Text style={styles.emptyText}>
                      No support requests submitted yet. Replies from our team show up here and in Notifications.
                    </Text>
                  ) : (
                    tickets.slice(0, 6).map((t) => (
                      <View key={t.id} style={styles.ticketCard}>
                        <View style={styles.ticketTop}>
                          <Text style={styles.ticketDate}>
                            {new Date(t.createdAt).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                            })}
                          </Text>
                          <View
                            style={[
                              styles.statusPill,
                              t.status === 'resolved'
                                ? { backgroundColor: '#dcfce7' }
                                : t.status === 'replied'
                                ? { backgroundColor: '#dbeafe' }
                                : { backgroundColor: '#ffeef4' },
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusText,
                                t.status === 'resolved'
                                  ? { color: '#15803d' }
                                  : t.status === 'replied'
                                  ? { color: '#1d4ed8' }
                                  : { color: colors.deep },
                              ]}
                            >
                              {t.status.toUpperCase()}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.ticketIssue}>{t.issue}</Text>
                        {t.adminReply ? (
                          <View style={styles.ticketReplyBox}>
                            <Text style={styles.ticketReplyLabel}>SUPPORT REPLY</Text>
                            <Text style={styles.ticketReplyText}>{t.adminReply}</Text>
                          </View>
                        ) : null}
                      </View>
                    ))
                  )}
                </View>
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(10, 10, 14, 0.6)',
      justifyContent: 'flex-end',
      paddingHorizontal: 14,
    },
    sheet: {
      backgroundColor: '#ffffff',
      borderRadius: 24,
      padding: 20,
      width: '100%',
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(18, 18, 18, 0.08)',
    },
    kicker: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1,
      color: colors.deep,
    },
    title: {
      fontSize: 18,
      fontWeight: '800',
      color: '#121212',
      marginTop: 2,
    },
    closeBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: '#f4f4f6',
      alignItems: 'center',
      justifyContent: 'center',
    },
    scrollBody: {
      paddingTop: 14,
      paddingBottom: 12,
    },
    prefillRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 14,
    },
    prefillBox: {
      flex: 1,
      backgroundColor: '#f8fafc',
      borderWidth: 1,
      borderColor: 'rgba(18, 18, 18, 0.08)',
      borderRadius: 12,
      padding: 10,
    },
    prefillLabel: {
      fontSize: 9.5,
      fontWeight: '700',
      letterSpacing: 0.7,
      color: 'rgba(18, 18, 18, 0.5)',
    },
    prefillValue: {
      fontSize: 13,
      fontWeight: '700',
      color: '#121212',
      marginTop: 3,
    },
    inputLabel: {
      fontSize: 10.5,
      fontWeight: '800',
      letterSpacing: 0.8,
      color: 'rgba(18, 18, 18, 0.6)',
      marginBottom: 6,
    },
    textArea: {
      minHeight: 96,
      backgroundColor: '#faf8f9',
      borderWidth: 1,
      borderColor: 'rgba(18, 18, 18, 0.14)',
      borderRadius: 14,
      padding: 12,
      fontSize: 13.5,
      color: '#121212',
      marginBottom: 14,
    },
    submitBtn: {
      backgroundColor: colors.accent,
      height: 48,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    submitText: {
      color: '#ffffff',
      fontSize: 12.5,
      fontWeight: '800',
      letterSpacing: 0.9,
    },
    historySection: {
      marginTop: 18,
      gap: 8,
    },
    historyHeading: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.9,
      color: 'rgba(18, 18, 18, 0.55)',
    },
    emptyText: {
      fontSize: 12,
      color: 'rgba(18, 18, 18, 0.55)',
      lineHeight: 17,
    },
    ticketCard: {
      backgroundColor: '#f8fafc',
      borderRadius: 14,
      padding: 12,
      borderWidth: 1,
      borderColor: 'rgba(18, 18, 18, 0.08)',
      gap: 6,
    },
    ticketTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    ticketDate: {
      fontSize: 11,
      fontWeight: '600',
      color: 'rgba(18, 18, 18, 0.5)',
    },
    statusPill: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
    },
    statusText: {
      fontSize: 9.5,
      fontWeight: '800',
    },
    ticketIssue: {
      fontSize: 12.5,
      color: '#121212',
      lineHeight: 18,
    },
    ticketReplyBox: {
      marginTop: 4,
      backgroundColor: '#ecfdf5',
      borderRadius: 10,
      padding: 10,
    },
    ticketReplyLabel: {
      fontSize: 9.5,
      fontWeight: '800',
      color: '#15803d',
      marginBottom: 2,
    },
    ticketReplyText: {
      fontSize: 12.5,
      fontWeight: '600',
      color: '#14532d',
      lineHeight: 18,
    },
  });
