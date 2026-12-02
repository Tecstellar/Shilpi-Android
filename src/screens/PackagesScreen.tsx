import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Pressable,
  TextInput,
  Modal,
  TouchableWithoutFeedback,
  Alert,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { ThemeColors } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';
import { PackageGroup, PackageItem, fmt } from '../data/prototypeData';
import { ShilpiEditVectorIcon } from '../components/ShilpiEditVectorIcon';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';

// 3-dot Vertical Menu Icon for Service Items
const MoreVerticalVectorIcon = ({ color = 'rgba(18, 18, 18, 0.45)' }: { color?: string }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="12" cy="5" r="1.2" fill={color} />
    <Circle cx="12" cy="12" r="1.2" fill={color} />
    <Circle cx="12" cy="19" r="1.2" fill={color} />
  </Svg>
);

// 3-dot Horizontal Menu Icon for Category Header
const CategoryMoreVectorIcon = ({ color = 'rgba(255, 255, 255, 0.85)', size = 18 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="12" cy="12" r="1.3" fill={color} />
    <Circle cx="19" cy="12" r="1.3" fill={color} />
    <Circle cx="5" cy="12" r="1.3" fill={color} />
  </Svg>
);

// Category Move Vector Icon
const FolderMoveVectorIcon = ({ color = '#e8276b', size = 15 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    <Path d="M12 11l3 3-3 3" />
    <Path d="M9 14h6" />
  </Svg>
);

// Trash Delete Icon
const TrashVectorIcon = ({ color = '#e8276b', size = 14 }: { color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M3 6h18" />
    <Path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
    <Path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    <Path d="M10 11v6" />
    <Path d="M14 11v6" />
  </Svg>
);

interface PackagesScreenProps {
  packageGroups: PackageGroup[];
  onAddPackage: (groupName: string, name: string, price: number) => void;
  onUpdatePackage?: (
    groupName: string,
    oldName: string,
    newName: string,
    newPrice: number,
    newGroupName?: string
  ) => void;
  onDeletePackage?: (groupName: string, itemName: string) => void;
  onAddCategory?: (categoryName: string) => void;
  onRenameCategory?: (oldCategoryName: string, newCategoryName: string) => void;
  onDeleteCategory?: (categoryName: string, moveServicesToCategory?: string) => void;
  onMovePackage?: (fromGroup: string, toGroup: string, itemName: string) => void;
  onGoBack: () => void;
}

export const PackagesScreen: React.FC<PackagesScreenProps> = ({
  packageGroups,
  onAddPackage,
  onUpdatePackage,
  onDeletePackage,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
  onMovePackage,
  onGoBack,
}) => {
  const { colors } = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const styles = useMemo(() => createStyles(colors), [colors]);

  // Slider State for Add Mode: 'category' | 'service' | null
  const [activeAddMode, setActiveAddMode] = useState<'category' | 'service' | null>(null);

  // Add Service Form State
  const [selectedGroup, setSelectedGroup] = useState(
    packageGroups[0]?.name || 'Makeup'
  );
  const [serviceName, setServiceName] = useState('');
  const [servicePrice, setServicePrice] = useState('');

  // Add Category State
  const [categoryNameInput, setCategoryNameInput] = useState('');

  // 3-Dot Actions Menu Modal State for Service Items
  const [activeMenuTarget, setActiveMenuTarget] = useState<{
    groupName: string;
    item: PackageItem;
  } | null>(null);

  // Edit Service Modal State
  const [editTarget, setEditTarget] = useState<{
    groupName: string;
    item: PackageItem;
  } | null>(null);
  const [editCategory, setEditCategory] = useState('Makeup');
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');

  // Delete Service Confirm Modal State
  const [deleteTarget, setDeleteTarget] = useState<{
    groupName: string;
    item: PackageItem;
  } | null>(null);

  // Move Service to Category Modal State
  const [moveTarget, setMoveTarget] = useState<{
    groupName: string;
    item: PackageItem;
  } | null>(null);

  // Category Actions Sheet Modal State
  const [activeCategoryMenu, setActiveCategoryMenu] = useState<string | null>(null);

  // Rename Category Modal State
  const [renameCategoryModalOpen, setRenameCategoryModalOpen] = useState(false);
  const [renameCategoryInput, setRenameCategoryInput] = useState('');

  // Delete Category Confirm Modal State
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<PackageGroup | null>(null);
  const [moveServicesTargetCategory, setMoveServicesTargetCategory] = useState<string>('');

  const handleSaveNew = () => {
    const priceNum = parseInt(servicePrice.replace(/[^0-9]/g, ''), 10);
    if (!serviceName.trim() || isNaN(priceNum) || priceNum <= 0) {
      Alert.alert('Invalid Input', 'Please enter a valid service name and price.');
      return;
    }
    onAddPackage(selectedGroup, serviceName.trim(), priceNum);
    setServiceName('');
    setServicePrice('');
    setActiveAddMode(null);
  };

  const handleCreateCategory = () => {
    const trimmed = categoryNameInput.trim();
    if (!trimmed) {
      Alert.alert('Category Name Required', 'Please type a category name.');
      return;
    }
    if (onAddCategory) {
      onAddCategory(trimmed);
    }
    setSelectedGroup(trimmed);
    setCategoryNameInput('');
    setActiveAddMode(null);
  };

  const handleOpenEdit = (groupName: string, item: PackageItem) => {
    setActiveMenuTarget(null);
    setEditTarget({ groupName, item });
    setEditCategory(groupName);
    setEditName(item.name);
    setEditPrice(String(item.price));
  };

  const handleSaveEdit = () => {
    if (!editTarget) return;
    const priceNum = parseInt(editPrice.replace(/[^0-9]/g, ''), 10);
    if (!editName.trim() || isNaN(priceNum) || priceNum <= 0) {
      Alert.alert('Invalid Input', 'Please enter a valid package name and price.');
      return;
    }

    if (onUpdatePackage) {
      onUpdatePackage(
        editTarget.groupName,
        editTarget.item.name,
        editName.trim(),
        priceNum,
        editCategory
      );
    }
    setEditTarget(null);
  };

  const handleOpenDelete = (groupName: string, item: PackageItem) => {
    setActiveMenuTarget(null);
    setDeleteTarget({ groupName, item });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (onDeletePackage) {
      onDeletePackage(deleteTarget.groupName, deleteTarget.item.name);
    }
    setDeleteTarget(null);
  };

  const handleSaveCategoryRename = () => {
    if (!activeCategoryMenu) return;
    const trimmed = renameCategoryInput.trim();
    if (!trimmed) {
      Alert.alert('Category Name Required', 'Please enter a valid category name.');
      return;
    }
    if (onRenameCategory) {
      onRenameCategory(activeCategoryMenu, trimmed);
    }
    setRenameCategoryModalOpen(false);
    setActiveCategoryMenu(null);
  };

  const handleConfirmCategoryDelete = (moveServices: boolean) => {
    if (!deleteCategoryTarget) return;
    if (onDeleteCategory) {
      onDeleteCategory(
        deleteCategoryTarget.name,
        moveServices && moveServicesTargetCategory ? moveServicesTargetCategory : undefined
      );
    }
    setDeleteCategoryTarget(null);
    setActiveCategoryMenu(null);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: Math.max(40, keyboardHeight + 48) },
      ]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets={true}
    >
      {/* Segmented Slider Pill Switcher for Add Category & Add Service (No Plus Buttons) */}
      <View style={styles.sliderWrapper}>
        <View style={styles.sliderPillBar}>
          <TouchableOpacity
            style={[
              styles.sliderSegment,
              activeAddMode === 'category' && styles.sliderSegmentActive,
            ]}
            onPress={() => {
              setActiveAddMode((prev) => (prev === 'category' ? null : 'category'));
            }}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.sliderText,
                activeAddMode === 'category' && styles.sliderTextActive,
              ]}
            >
              Add Category
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.sliderSegment,
              activeAddMode === 'service' && styles.sliderSegmentActive,
            ]}
            onPress={() => {
              if (activeAddMode === 'service') {
                setActiveAddMode(null);
              } else {
                if (packageGroups.length > 0 && !packageGroups.some((g) => g.name === selectedGroup)) {
                  setSelectedGroup(packageGroups[0].name);
                }
                setActiveAddMode('service');
              }
            }}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.sliderText,
                activeAddMode === 'service' && styles.sliderTextActive,
              ]}
            >
              Add Service
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Inline Form Card: Add Category Mode */}
      {activeAddMode === 'category' && (
        <View style={styles.inlineActionCard}>
          <Text style={styles.addFormTitle}>NEW CATEGORY</Text>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Category Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Saree Draping, Mehendi, Nails"
              placeholderTextColor="rgba(18, 18, 18, 0.4)"
              value={categoryNameInput}
              onChangeText={setCategoryNameInput}
              autoFocus
            />
          </View>
          <View style={styles.formBtnRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => {
                setCategoryNameInput('');
                setActiveAddMode(null);
              }}
            >
              <Text style={styles.cancelBtnText}>CANCEL</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveServiceBtn}
              onPress={handleCreateCategory}
            >
              <Text style={styles.saveServiceBtnText}>CREATE CATEGORY</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Inline Form Card: Add Service Mode */}
      {activeAddMode === 'service' && (
        <View style={styles.inlineActionCard}>
          <Text style={styles.addFormTitle}>NEW SERVICE</Text>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Category</Text>
            <View style={styles.groupSelectorRow}>
              {packageGroups.map((g) => {
                const isSel = selectedGroup === g.name;
                return (
                  <TouchableOpacity
                    key={g.name}
                    style={[styles.groupSelectorPill, isSel && styles.groupSelectorPillActive]}
                    onPress={() => setSelectedGroup(g.name)}
                  >
                    <Text
                      style={[
                        styles.groupSelectorText,
                        isSel && styles.groupSelectorTextActive,
                      ]}
                    >
                      {g.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Service Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. HD Airbrush Base"
              placeholderTextColor="rgba(18, 18, 18, 0.4)"
              value={serviceName}
              onChangeText={setServiceName}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Price (₹)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="e.g. 5000"
              placeholderTextColor="rgba(18, 18, 18, 0.4)"
              value={servicePrice}
              onChangeText={setServicePrice}
            />
          </View>

          <View style={styles.formBtnRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setActiveAddMode(null)}
            >
              <Text style={styles.cancelBtnText}>CANCEL</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveServiceBtn}
              onPress={handleSaveNew}
            >
              <Text style={styles.saveServiceBtnText}>ADD SERVICE</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Package Groups Sections */}
      {packageGroups.map((group) => (
        <View key={group.name} style={styles.groupSection}>
          <View style={styles.groupHeader}>
            <View style={styles.groupHeaderTitleCol}>
              <Text style={styles.groupTitle}>{group.name.toUpperCase()}</Text>
              <Text style={styles.groupCount}>
                {group.items.length} {group.items.length === 1 ? 'SERVICE' : 'SERVICES'}
              </Text>
            </View>

            {/* Category 3-Dot Options Action Button */}
            <TouchableOpacity
              style={styles.categoryMoreBtn}
              onPress={() => {
                setActiveCategoryMenu(group.name);
              }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              activeOpacity={0.7}
              accessibilityLabel={`Options for category ${group.name}`}
            >
              <CategoryMoreVectorIcon color="rgba(255, 255, 255, 0.85)" size={16} />
            </TouchableOpacity>
          </View>

          <View style={styles.groupCard}>
            {group.items.length === 0 ? (
              <View style={styles.emptyCategoryBox}>
                <Text style={styles.emptyCategoryText}>No services in this category yet.</Text>
                <TouchableOpacity
                  style={styles.emptyAddBtn}
                  onPress={() => {
                    setSelectedGroup(group.name);
                    setActiveAddMode('service');
                  }}
                >
                  <Text style={styles.emptyAddBtnText}>Add Service to {group.name}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              group.items.map((item, idx) => (
                <View
                  key={`${group.name}-${item.name}-${idx}`}
                  style={[
                    styles.itemRow,
                    idx === group.items.length - 1 && styles.itemRowLast,
                  ]}
                >
                  <View style={styles.itemInfoCol}>
                    <Text style={styles.itemName} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <Text style={styles.itemCategorySub}>{group.name}</Text>
                  </View>

                  <View style={styles.priceContainer}>
                    <Text style={styles.itemPrice}>{fmt(item.price)}</Text>

                    {/* 3-Dot Vertical Menu Button for Service */}
                    <TouchableOpacity
                      style={styles.moreBtn}
                      onPress={() => setActiveMenuTarget({ groupName: group.name, item })}
                      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                      activeOpacity={0.7}
                      accessibilityLabel={`Options for ${item.name}`}
                    >
                      <MoreVerticalVectorIcon />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
      ))}

      <View style={{ height: 100 }} />

      {/* =========================================================================
          1. Service 3-Dot Options Action Sheet Modal
          ========================================================================= */}
      <Modal
        visible={!!activeMenuTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveMenuTarget(null)}
      >
        <TouchableWithoutFeedback onPress={() => setActiveMenuTarget(null)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.bottomSheetCard}>
                <View style={styles.sheetHandle} />

                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetKicker}>PACKAGE ACTIONS</Text>
                  <Text style={styles.sheetTitle} numberOfLines={1}>
                    {activeMenuTarget?.item.name}
                  </Text>
                  <Text style={styles.sheetPrice}>
                    {activeMenuTarget ? fmt(activeMenuTarget.item.price) : ''} ·{' '}
                    {activeMenuTarget?.groupName}
                  </Text>
                </View>

                <View style={styles.sheetActionsList}>
                  {/* Edit Option with Unified Edit Vector Icon */}
                  <TouchableOpacity
                    style={styles.actionRow}
                    activeOpacity={0.7}
                    onPress={() => {
                      if (activeMenuTarget) {
                        handleOpenEdit(activeMenuTarget.groupName, activeMenuTarget.item);
                      }
                    }}
                  >
                    <View style={styles.actionIconWrap}>
                      <ShilpiEditVectorIcon color="#121212" size={17} />
                    </View>
                    <View style={styles.actionTextCol}>
                      <Text style={styles.actionLabel}>Edit Package</Text>
                      <Text style={styles.actionSub}>Update title, price, or category</Text>
                    </View>
                  </TouchableOpacity>

                  {/* Move to Another Category Option */}
                  <TouchableOpacity
                    style={styles.actionRow}
                    activeOpacity={0.7}
                    onPress={() => {
                      if (activeMenuTarget) {
                        setMoveTarget(activeMenuTarget);
                        setActiveMenuTarget(null);
                      }
                    }}
                  >
                    <View style={[styles.actionIconWrap, { backgroundColor: '#fff0f5' }]}>
                      <FolderMoveVectorIcon color="#e8276b" size={15} />
                    </View>
                    <View style={styles.actionTextCol}>
                      <Text style={styles.actionLabel}>Move to Another Category</Text>
                      <Text style={styles.actionSub}>Quickly transfer service to another category</Text>
                    </View>
                  </TouchableOpacity>

                  {/* Delete Option */}
                  <TouchableOpacity
                    style={[styles.actionRow, styles.actionRowDanger]}
                    activeOpacity={0.7}
                    onPress={() => {
                      if (activeMenuTarget) {
                        handleOpenDelete(activeMenuTarget.groupName, activeMenuTarget.item);
                      }
                    }}
                  >
                    <View style={[styles.actionIconWrap, styles.actionIconWrapDanger]}>
                      <TrashVectorIcon color="#e8276b" />
                    </View>
                    <View style={styles.actionTextCol}>
                      <Text style={[styles.actionLabel, styles.actionLabelDanger]}>
                        Delete Package
                      </Text>
                      <Text style={styles.actionSub}>Remove from your active service list</Text>
                    </View>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.dismissBtn}
                  onPress={() => setActiveMenuTarget(null)}
                >
                  <Text style={styles.dismissBtnText}>CANCEL</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* =========================================================================
          2. Edit Package Dialog Modal
          ========================================================================= */}
      <Modal
        visible={!!editTarget}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setEditTarget(null)}
      >
        <View
          style={[
            styles.modalBackdrop,
            {
              paddingTop: Math.max(insets.top + 12, 20),
              paddingBottom: keyboardHeight > 0 ? keyboardHeight + 10 : Math.max(insets.bottom + 14, 16),
            },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setEditTarget(null)} />
          <View style={styles.modalBackdropInner}>
            <View
              style={[
                styles.dialogCard,
                {
                  maxHeight: Math.max(
                    260,
                    windowHeight -
                      Math.max(insets.top + 12, 20) -
                      (keyboardHeight > 0 ? keyboardHeight + 10 : Math.max(insets.bottom + 14, 16))
                  ),
                },
              ]}
            >
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <ShilpiEditVectorIcon color="#e8276b" size={16} />
                  <Text style={styles.dialogKicker}>EDIT PACKAGE</Text>
                </View>
                <Text style={styles.dialogTitle}>Update Service Details</Text>

                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Category</Text>
                  <View style={styles.groupSelectorRow}>
                    {packageGroups.map((g) => {
                      const isSel = editCategory === g.name;
                      return (
                        <TouchableOpacity
                          key={g.name}
                          style={[
                            styles.groupSelectorPill,
                            isSel && styles.groupSelectorPillActive,
                          ]}
                          onPress={() => setEditCategory(g.name)}
                        >
                          <Text
                            style={[
                              styles.groupSelectorText,
                              isSel && styles.groupSelectorTextActive,
                            ]}
                          >
                            {g.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Package Name</Text>
                  <TextInput
                    style={styles.input}
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="Package title"
                    placeholderTextColor="rgba(18, 18, 18, 0.4)"
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Price (₹)</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={editPrice}
                    onChangeText={setEditPrice}
                    placeholder="Price"
                    placeholderTextColor="rgba(18, 18, 18, 0.4)"
                  />
                </View>

                <View style={styles.formBtnRow}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setEditTarget(null)}
                  >
                    <Text style={styles.cancelBtnText}>CANCEL</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.saveServiceBtn} onPress={handleSaveEdit}>
                    <Text style={styles.saveServiceBtnText}>SAVE CHANGES</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </View>
        </View>
      </Modal>

      {/* =========================================================================
          3. Delete Service Confirmation Dialog Modal
          ========================================================================= */}
      <Modal
        visible={!!deleteTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteTarget(null)}
      >
        <TouchableWithoutFeedback onPress={() => setDeleteTarget(null)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.dialogCard}>
                <View style={styles.dangerBadgeWrap}>
                  <TrashVectorIcon color="#e8276b" />
                </View>
                <Text style={styles.dialogKickerDanger}>REMOVE PACKAGE</Text>
                <Text style={styles.dialogTitle}>
                  Delete &ldquo;{deleteTarget?.item.name}&rdquo;?
                </Text>
                <Text style={styles.dialogBody}>
                  This service ({deleteTarget ? fmt(deleteTarget.item.price) : ''}) will be removed from your {deleteTarget?.groupName} catalog. Existing bookings remain untouched.
                </Text>

                <View style={styles.formBtnRow}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setDeleteTarget(null)}
                  >
                    <Text style={styles.cancelBtnText}>CANCEL</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteConfirmBtn}
                    onPress={handleConfirmDelete}
                  >
                    <Text style={styles.deleteConfirmBtnText}>DELETE</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* =========================================================================
          4. Move Service to Another Category Modal
          ========================================================================= */}
      <Modal
        visible={!!moveTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setMoveTarget(null)}
      >
        <TouchableWithoutFeedback onPress={() => setMoveTarget(null)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.dialogCard}>
                <View style={[styles.actionIconWrap, { backgroundColor: '#fff0f5', marginBottom: 12 }]}>
                  <FolderMoveVectorIcon color="#e8276b" size={18} />
                </View>
                <Text style={styles.dialogKicker}>CHANGE CATEGORY</Text>
                <Text style={styles.dialogTitle}>Move &ldquo;{moveTarget?.item.name}&rdquo;</Text>
                <Text style={styles.dialogBody}>
                  Select destination category (currently in {moveTarget?.groupName}):
                </Text>

                <View style={styles.moveCategoryList}>
                  {packageGroups
                    .filter((g) => g.name !== moveTarget?.groupName)
                    .map((g) => (
                      <TouchableOpacity
                        key={g.name}
                        style={styles.moveCategoryItem}
                        onPress={() => {
                          if (moveTarget && onMovePackage) {
                            onMovePackage(moveTarget.groupName, g.name, moveTarget.item.name);
                          }
                          setMoveTarget(null);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.moveCategoryItemText}>{g.name}</Text>
                        <Text style={styles.moveCategoryItemSub}>
                          {g.items.length} {g.items.length === 1 ? 'service' : 'services'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                </View>

                <TouchableOpacity
                  style={[styles.cancelBtn, { width: '100%', marginTop: 14 }]}
                  onPress={() => setMoveTarget(null)}
                >
                  <Text style={styles.cancelBtnText}>CANCEL</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* =========================================================================
          5. Category Actions Bottom Sheet Modal (Rename / Delete Category)
          ========================================================================= */}
      <Modal
        visible={!!activeCategoryMenu}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveCategoryMenu(null)}
      >
        <TouchableWithoutFeedback onPress={() => setActiveCategoryMenu(null)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.bottomSheetCard}>
                <View style={styles.sheetHandle} />

                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetKicker}>CATEGORY SETTINGS</Text>
                  <Text style={styles.sheetTitle} numberOfLines={1}>
                    {activeCategoryMenu}
                  </Text>
                </View>

                <View style={styles.sheetActionsList}>
                  {/* Rename Category Option with Unified Edit Icon */}
                  <TouchableOpacity
                    style={styles.actionRow}
                    activeOpacity={0.7}
                    onPress={() => {
                      if (activeCategoryMenu) {
                        setRenameCategoryInput(activeCategoryMenu);
                        setRenameCategoryModalOpen(true);
                      }
                    }}
                  >
                    <View style={styles.actionIconWrap}>
                      <ShilpiEditVectorIcon color="#121212" size={17} />
                    </View>
                    <View style={styles.actionTextCol}>
                      <Text style={styles.actionLabel}>Rename Category</Text>
                      <Text style={styles.actionSub}>Update title for this service group</Text>
                    </View>
                  </TouchableOpacity>

                  {/* Delete Category Option */}
                  <TouchableOpacity
                    style={[styles.actionRow, styles.actionRowDanger]}
                    activeOpacity={0.7}
                    onPress={() => {
                      if (activeCategoryMenu) {
                        const target = packageGroups.find((g) => g.name === activeCategoryMenu);
                        if (target) {
                          setDeleteCategoryTarget(target);
                          const remaining = packageGroups.filter((g) => g.name !== activeCategoryMenu);
                          setMoveServicesTargetCategory(remaining[0]?.name || '');
                        }
                      }
                    }}
                  >
                    <View style={[styles.actionIconWrap, styles.actionIconWrapDanger]}>
                      <TrashVectorIcon color="#e8276b" />
                    </View>
                    <View style={styles.actionTextCol}>
                      <Text style={[styles.actionLabel, styles.actionLabelDanger]}>
                        Delete Category
                      </Text>
                      <Text style={styles.actionSub}>Remove category from studio catalog</Text>
                    </View>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.dismissBtn}
                  onPress={() => setActiveCategoryMenu(null)}
                >
                  <Text style={styles.dismissBtnText}>CANCEL</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* =========================================================================
          6. Rename Category Dialog Modal
          ========================================================================= */}
      <Modal
        visible={renameCategoryModalOpen}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setRenameCategoryModalOpen(false)}
      >
        <View
          style={[
            styles.modalBackdrop,
            {
              paddingTop: Math.max(insets.top + 12, 20),
              paddingBottom: keyboardHeight > 0 ? keyboardHeight + 10 : Math.max(insets.bottom + 14, 16),
            },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setRenameCategoryModalOpen(false)} />
          <View style={styles.modalBackdropInner}>
            <View
              style={[
                styles.dialogCard,
                {
                  maxHeight: Math.max(
                    220,
                    windowHeight -
                      Math.max(insets.top + 12, 20) -
                      (keyboardHeight > 0 ? keyboardHeight + 10 : Math.max(insets.bottom + 14, 16))
                  ),
                },
              ]}
            >
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <ShilpiEditVectorIcon color="#e8276b" size={16} />
                  <Text style={styles.dialogKicker}>RENAME CATEGORY</Text>
                </View>
                <Text style={styles.dialogTitle}>Edit Category Name</Text>

                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>New Name</Text>
                  <TextInput
                    style={styles.input}
                    value={renameCategoryInput}
                    onChangeText={setRenameCategoryInput}
                    placeholder="Category name"
                    placeholderTextColor="rgba(18, 18, 18, 0.4)"
                    autoFocus
                  />
                </View>

                <View style={styles.formBtnRow}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setRenameCategoryModalOpen(false)}
                  >
                    <Text style={styles.cancelBtnText}>CANCEL</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.saveServiceBtn}
                    onPress={handleSaveCategoryRename}
                  >
                    <Text style={styles.saveServiceBtnText}>SAVE</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </View>
        </View>
      </Modal>

      {/* =========================================================================
          7. Delete Category Confirmation Modal
          ========================================================================= */}
      <Modal
        visible={!!deleteCategoryTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteCategoryTarget(null)}
      >
        <TouchableWithoutFeedback onPress={() => setDeleteCategoryTarget(null)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.dialogCard}>
                <View style={styles.dangerBadgeWrap}>
                  <TrashVectorIcon color="#e8276b" />
                </View>
                <Text style={styles.dialogKickerDanger}>REMOVE CATEGORY</Text>
                <Text style={styles.dialogTitle}>
                  Delete &ldquo;{deleteCategoryTarget?.name}&rdquo;?
                </Text>

                {deleteCategoryTarget && deleteCategoryTarget.items.length > 0 ? (
                  <>
                    <Text style={styles.dialogBody}>
                      This category contains {deleteCategoryTarget.items.length} services. What would you like to do with them?
                    </Text>

                    {packageGroups.filter((g) => g.name !== deleteCategoryTarget.name).length > 0 && (
                      <View style={{ marginBottom: 14 }}>
                        <Text style={styles.fieldLabel}>Move services to:</Text>
                        <View style={styles.groupSelectorRow}>
                          {packageGroups
                            .filter((g) => g.name !== deleteCategoryTarget.name)
                            .map((g) => {
                              const isSel = moveServicesTargetCategory === g.name;
                              return (
                                <TouchableOpacity
                                  key={g.name}
                                  style={[
                                    styles.groupSelectorPill,
                                    isSel && styles.groupSelectorPillActive,
                                  ]}
                                  onPress={() => setMoveServicesTargetCategory(g.name)}
                                >
                                  <Text
                                    style={[
                                      styles.groupSelectorText,
                                      isSel && styles.groupSelectorTextActive,
                                    ]}
                                  >
                                    {g.name}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                        </View>

                        <TouchableOpacity
                          style={[styles.saveServiceBtn, { marginTop: 10 }]}
                          onPress={() => handleConfirmCategoryDelete(true)}
                        >
                          <Text style={styles.saveServiceBtnText}>
                            TRANSFER SERVICES & DELETE
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}

                    <TouchableOpacity
                      style={[styles.deleteConfirmBtn, { width: '100%', marginTop: 6 }]}
                      onPress={() => handleConfirmCategoryDelete(false)}
                    >
                      <Text style={styles.deleteConfirmBtnText}>
                        DELETE CATEGORY & ALL SERVICES
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <Text style={styles.dialogBody}>
                      Are you sure you want to delete this empty category?
                    </Text>
                    <View style={styles.formBtnRow}>
                      <TouchableOpacity
                        style={styles.cancelBtn}
                        onPress={() => setDeleteCategoryTarget(null)}
                      >
                        <Text style={styles.cancelBtnText}>CANCEL</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.deleteConfirmBtn}
                        onPress={() => handleConfirmCategoryDelete(false)}
                      >
                        <Text style={styles.deleteConfirmBtnText}>DELETE</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}

                <TouchableOpacity
                  style={[styles.cancelBtn, { width: '100%', marginTop: 12 }]}
                  onPress={() => setDeleteCategoryTarget(null)}
                >
                  <Text style={styles.cancelBtnText}>CANCEL</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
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
      paddingBottom: 24,
    },
    sliderWrapper: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 4,
    },
    sliderPillBar: {
      flexDirection: 'row',
      backgroundColor: '#e6e7eb',
      borderRadius: 24,
      padding: 4,
      height: 48,
      alignItems: 'center',
    },
    sliderSegment: {
      flex: 1,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sliderSegmentActive: {
      backgroundColor: '#121212',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
      elevation: 3,
    },
    sliderText: {
      fontSize: 13,
      fontWeight: '700',
      color: 'rgba(18, 18, 18, 0.6)',
      letterSpacing: 0.3,
    },
    sliderTextActive: {
      color: '#ffffff',
      fontWeight: '800',
    },
    inlineActionCard: {
      backgroundColor: '#ffffff',
      marginHorizontal: 16,
      marginTop: 12,
      borderRadius: 20,
      padding: 16,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
      borderWidth: 1,
      borderColor: 'rgba(18, 18, 18, 0.06)',
    },
    addFormTitle: {
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 1.2,
      color: '#121212',
      marginBottom: 14,
    },
    groupSection: {
      marginTop: 14,
    },
    groupHeader: {
      backgroundColor: '#121212',
      marginHorizontal: 16,
      borderTopLeftRadius: 18,
      borderTopRightRadius: 18,
      paddingHorizontal: 16,
      paddingVertical: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    groupHeaderTitleCol: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    groupTitle: {
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 1.2,
      color: '#ffffff',
    },
    groupCount: {
      fontSize: 9.5,
      fontWeight: '700',
      letterSpacing: 1,
      color: colors.accent2 || 'rgba(255, 255, 255, 0.65)',
    },
    categoryMoreBtn: {
      padding: 6,
      borderRadius: 8,
      backgroundColor: 'rgba(255, 255, 255, 0.12)',
    },
    groupCard: {
      backgroundColor: '#ffffff',
      marginHorizontal: 16,
      borderBottomLeftRadius: 18,
      borderBottomRightRadius: 18,
      paddingHorizontal: 12,
      paddingTop: 10,
      paddingBottom: 6,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 3,
      elevation: 1,
    },
    emptyCategoryBox: {
      paddingVertical: 20,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    emptyCategoryText: {
      fontSize: 13,
      fontWeight: '500',
      color: 'rgba(18, 18, 18, 0.45)',
    },
    emptyAddBtn: {
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: '#fff0f5',
    },
    emptyAddBtnText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#e8276b',
    },
    itemRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 14,
      backgroundColor: '#FFF2F6',
      borderRadius: 14,
      borderWidth: 1,
      borderColor: '#F8D2E0',
      marginBottom: 8,
      gap: 12,
    },
    itemRowLast: {
      marginBottom: 4,
    },
    itemInfoCol: {
      flex: 1,
      minWidth: 0,
    },
    itemName: {
      fontSize: 14.5,
      fontWeight: '700',
      color: '#121212',
      lineHeight: 19,
    },
    itemCategorySub: {
      fontSize: 11,
      fontWeight: '600',
      color: 'rgba(18, 18, 18, 0.45)',
      marginTop: 2,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    priceContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    itemPrice: {
      fontSize: 15,
      fontWeight: '800',
      color: '#121212',
    },
    moreBtn: {
      padding: 6,
      borderRadius: 8,
      backgroundColor: '#f1f1f3',
    },
    field: {
      marginBottom: 12,
    },
    fieldLabel: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.5,
      color: 'rgba(18, 18, 18, 0.55)',
      textTransform: 'uppercase',
      marginBottom: 6,
    },
    groupSelectorRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    groupSelectorPill: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 20,
      backgroundColor: '#f1f1f3',
      borderWidth: 1,
      borderColor: 'transparent',
    },
    groupSelectorPillActive: {
      backgroundColor: '#121212',
      borderColor: '#121212',
    },
    groupSelectorText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#121212',
    },
    groupSelectorTextActive: {
      color: '#ffffff',
    },
    input: {
      height: 44,
      borderRadius: 12,
      backgroundColor: '#f9f9fb',
      borderWidth: 1,
      borderColor: 'rgba(18, 18, 18, 0.1)',
      paddingHorizontal: 12,
      fontSize: 14,
      fontWeight: '600',
      color: '#121212',
    },
    formBtnRow: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 10,
      marginTop: 8,
    },
    cancelBtn: {
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: 12,
      backgroundColor: '#f1f1f3',
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelBtnText: {
      fontSize: 11.5,
      fontWeight: '700',
      letterSpacing: 0.8,
      color: 'rgba(18, 18, 18, 0.65)',
    },
    saveServiceBtn: {
      paddingVertical: 10,
      paddingHorizontal: 18,
      borderRadius: 12,
      backgroundColor: '#121212',
      alignItems: 'center',
      justifyContent: 'center',
    },
    saveServiceBtnText: {
      fontSize: 11.5,
      fontWeight: '800',
      letterSpacing: 0.8,
      color: '#ffffff',
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.55)',
      justifyContent: 'flex-end',
    },
    modalBackdropInner: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 20,
    },
    bottomSheetCard: {
      backgroundColor: '#ffffff',
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: Math.max(34, 20),
    },
    sheetHandle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: 'rgba(18, 18, 18, 0.15)',
      alignSelf: 'center',
      marginBottom: 14,
    },
    sheetHeader: {
      marginBottom: 16,
    },
    sheetKicker: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1.2,
      color: '#e8276b',
      textTransform: 'uppercase',
      marginBottom: 4,
    },
    sheetTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: '#121212',
    },
    sheetPrice: {
      fontSize: 13,
      fontWeight: '600',
      color: 'rgba(18, 18, 18, 0.55)',
      marginTop: 2,
    },
    sheetActionsList: {
      gap: 8,
      marginBottom: 14,
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 12,
      borderRadius: 14,
      backgroundColor: '#f9f9fb',
      gap: 12,
    },
    actionRowDanger: {
      backgroundColor: '#fff1f2',
    },
    actionIconWrap: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: '#f1f1f3',
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionIconWrapDanger: {
      backgroundColor: '#ffe4e6',
    },
    actionTextCol: {
      flex: 1,
    },
    actionLabel: {
      fontSize: 13.5,
      fontWeight: '700',
      color: '#121212',
    },
    actionLabelDanger: {
      color: '#e8276b',
    },
    actionSub: {
      fontSize: 11,
      fontWeight: '500',
      color: 'rgba(18, 18, 18, 0.45)',
      marginTop: 1,
    },
    dismissBtn: {
      paddingVertical: 12,
      borderRadius: 14,
      backgroundColor: '#f1f1f3',
      alignItems: 'center',
    },
    dismissBtnText: {
      fontSize: 11.5,
      fontWeight: '800',
      letterSpacing: 0.8,
      color: 'rgba(18, 18, 18, 0.65)',
    },
    dialogCard: {
      backgroundColor: '#ffffff',
      borderRadius: 22,
      padding: 20,
      width: '100%',
      maxWidth: 380,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 10,
      elevation: 5,
    },
    dialogKicker: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1.2,
      color: '#e8276b',
      textTransform: 'uppercase',
      marginBottom: 4,
    },
    dialogKickerDanger: {
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1.2,
      color: '#dc2626',
      textTransform: 'uppercase',
      marginBottom: 4,
    },
    dialogTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: '#121212',
      marginBottom: 6,
    },
    dialogBody: {
      fontSize: 13,
      fontWeight: '500',
      color: 'rgba(18, 18, 18, 0.6)',
      lineHeight: 18,
      marginBottom: 14,
    },
    dangerBadgeWrap: {
      width: 36,
      height: 36,
      borderRadius: 12,
      backgroundColor: '#fee2e2',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    deleteConfirmBtn: {
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 12,
      backgroundColor: '#dc2626',
      alignItems: 'center',
      justifyContent: 'center',
    },
    deleteConfirmBtnText: {
      fontSize: 11.5,
      fontWeight: '800',
      letterSpacing: 0.8,
      color: '#ffffff',
    },
    moveCategoryList: {
      gap: 8,
      maxHeight: 220,
    },
    moveCategoryItem: {
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderRadius: 12,
      backgroundColor: '#f9f9fb',
      borderWidth: 1,
      borderColor: 'rgba(18, 18, 18, 0.08)',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    moveCategoryItemText: {
      fontSize: 13.5,
      fontWeight: '700',
      color: '#121212',
    },
    moveCategoryItemSub: {
      fontSize: 11,
      fontWeight: '600',
      color: 'rgba(18, 18, 18, 0.45)',
    },
  });
