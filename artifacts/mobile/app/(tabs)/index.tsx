import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Keyboard,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import {
  deleteTemplate,
  loadTemplates,
  runTemplate,
  Template,
  TemplateCategory,
  updateTemplate,
} from '@/data/templatesRepository';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
type Palette = ReturnType<typeof useColors>;
type SheetKind = 'view' | 'edit' | 'delete' | null;

const categories: Array<'All' | TemplateCategory> = ['All', 'Planning', 'Writing', 'Research', 'Personal'];
const categoryIcons: Record<TemplateCategory, IconName> = {
  Planning: 'calendar-outline',
  Writing: 'create-outline',
  Research: 'search-outline',
  Personal: 'sparkles-outline',
};

const alpha = (hex: string, opacity: number) => {
  const safe = Math.max(0, Math.min(1, opacity));
  return `${hex}${Math.round(safe * 255).toString(16).padStart(2, '0')}`;
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(value));

const accentColor = (template: Template, colors: Palette) => {
  if (template.accent === 'ink') return colors.ink;
  if (template.accent === 'sage') return colors.success;
  if (template.accent === 'amber') return colors.warning;
  return colors.primary;
};

function IconButton({
  icon,
  label,
  onPress,
  colors,
  tone,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  colors: Palette;
  tone?: 'normal' | 'danger';
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      testID={`icon-${label.toLowerCase().replace(/\s/g, '-')}`}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, { backgroundColor: alpha(colors.secondary, 0.72) }, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={18} color={tone === 'danger' ? colors.destructive : colors.foreground} />
    </Pressable>
  );
}

function TemplateCard({
  template,
  index,
  colors,
  onView,
  onEdit,
  onDelete,
  onRun,
}: {
  template: Template;
  index: number;
  colors: Palette;
  onView: (template: Template) => void;
  onEdit: (template: Template) => void;
  onDelete: (template: Template) => void;
  onRun: (template: Template) => void;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(14)).current;
  const pressed = useRef(new Animated.Value(0)).current;
  const scale = pressed.interpolate({ inputRange: [0, 1], outputRange: [1, 0.985] });
  const color = accentColor(template, colors);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 360, delay: index * 65, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, delay: index * 65, speed: 18, bounciness: 3, useNativeDriver: true }),
    ]).start();
  }, [index, opacity, translateY]);

  const onPressIn = () => Animated.spring(pressed, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 0 }).start();
  const onPressOut = () => Animated.spring(pressed, { toValue: 0, useNativeDriver: true, speed: 30, bounciness: 0 }).start();

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }, { scale }] }}>
      <Pressable
        testID={`template-card-${template.id}`}
        onPress={() => onView(template)}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={({ pressed: isPressed }) => [
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border, shadowColor: colors.ink },
          isPressed && styles.pressed,
        ]}
      >
        <View style={[styles.cardAccent, { backgroundColor: color }]} />
        <View style={styles.cardBody}>
          <View style={styles.cardTop}>
            <View style={[styles.categoryMark, { backgroundColor: alpha(color, 0.12) }]}>
              <Ionicons name={categoryIcons[template.category]} size={17} color={color} />
            </View>
            <View style={styles.cardTitleWrap}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]} numberOfLines={1}>{template.name}</Text>
              <Text style={[styles.cardDate, { color: colors.mutedForeground }]}>
                {template.category}  ·  {formatDate(template.updatedAt)}
              </Text>
            </View>
            {template.favorite && <Ionicons name="bookmark" size={17} color={colors.primary} />}
          </View>
          <Text style={[styles.cardDescription, { color: colors.secondaryForeground }]} numberOfLines={2}>
            {template.description}
          </Text>
          <View style={styles.cardFooter}>
            <View style={styles.usage}>
              <Ionicons name="repeat-outline" size={14} color={colors.mutedForeground} />
              <Text style={[styles.usageText, { color: colors.mutedForeground }]}>{template.uses} runs</Text>
            </View>
            <View style={styles.actions}>
              <Pressable testID={`run-${template.id}`} accessibilityLabel={`Run ${template.name}`} onPress={() => onRun(template)} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
                <Ionicons name="play" size={12} color={colors.primaryForeground} />
                <Text style={[styles.actionText, { color: colors.primaryForeground }]}>Run</Text>
              </Pressable>
              <IconButton icon="create-outline" label={`Edit ${template.name}`} onPress={() => onEdit(template)} colors={colors} />
              <IconButton icon="trash-outline" label={`Delete ${template.name}`} onPress={() => onDelete(template)} colors={colors} tone="danger" />
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

function SheetFrame({
  children,
  onClose,
  colors,
  title,
}: {
  children: React.ReactNode;
  onClose: () => void;
  colors: Palette;
  title: string;
}) {
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(30)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.spring(slide, { toValue: 0, speed: 18, bounciness: 4, useNativeDriver: true }),
    ]).start();
  }, [fade, slide]);

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.modalOverlay, { backgroundColor: alpha(colors.overlay, 0.44), opacity: fade }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close sheet" />
        <Animated.View style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: Math.max(insets.bottom, 18), transform: [{ translateY: slide }] }]}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetEyebrow, { color: colors.primary }]}>TEMPLATE LIBRARY</Text>
            <Text style={[styles.sheetTitle, { color: colors.foreground }]} numberOfLines={1}>{title}</Text>
            <Pressable accessibilityLabel="Close" onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={20} color={colors.secondaryForeground} />
            </Pressable>
          </View>
          {children}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

function ViewSheet({ template, colors, onClose, onRun }: { template: Template; colors: Palette; onClose: () => void; onRun: (template: Template) => void }) {
  return (
    <SheetFrame title={template.name} colors={colors} onClose={onClose}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetContent}>
        <View style={[styles.detailHero, { backgroundColor: alpha(accentColor(template, colors), 0.11) }]}>
          <View style={[styles.detailIcon, { backgroundColor: accentColor(template, colors) }]}>
            <Ionicons name={categoryIcons[template.category]} size={22} color={colors.primaryForeground} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.detailCategory, { color: accentColor(template, colors) }]}>{template.category}</Text>
            <Text style={[styles.detailDescription, { color: colors.secondaryForeground }]}>{template.description}</Text>
          </View>
        </View>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>THE INSTRUCTION</Text>
        <View style={[styles.promptBox, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
          <Ionicons name="text-outline" size={16} color={accentColor(template, colors)} />
          <Text style={[styles.promptText, { color: colors.foreground }]}>{template.prompt}</Text>
        </View>
        <View style={styles.detailStats}>
          <View><Text style={[styles.statValue, { color: colors.foreground }]}>{template.uses}</Text><Text style={[styles.statLabel, { color: colors.mutedForeground }]}>times run</Text></View>
          <View><Text style={[styles.statValue, { color: colors.foreground }]}>{formatDate(template.updatedAt)}</Text><Text style={[styles.statLabel, { color: colors.mutedForeground }]}>last touched</Text></View>
        </View>
        <Pressable testID={`sheet-run-${template.id}`} onPress={() => onRun(template)} style={({ pressed }) => [styles.primaryButton, { backgroundColor: colors.primary }, pressed && styles.pressed]}>
          <Ionicons name="play" size={16} color={colors.primaryForeground} />
          <Text style={[styles.primaryButtonText, { color: colors.primaryForeground }]}>Run this template</Text>
        </Pressable>
      </ScrollView>
    </SheetFrame>
  );
}

function EditSheet({ template, colors, onClose, onSave }: { template: Template; colors: Palette; onClose: () => void; onSave: (changes: Pick<Template, 'name' | 'description' | 'prompt'>) => void }) {
  const [name, setName] = useState(template.name);
  const [description, setDescription] = useState(template.description);
  const [prompt, setPrompt] = useState(template.prompt);
  const canSave = name.trim().length > 0 && prompt.trim().length > 0;
  return (
    <SheetFrame title="Shape your template" colors={colors} onClose={onClose}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetContent}>
        <Text style={[styles.inputLabel, { color: colors.secondaryForeground }]}>Name</Text>
        <TextInput testID="edit-template-name" value={name} onChangeText={setName} style={[styles.input, { color: colors.foreground, backgroundColor: colors.surfaceAlt, borderColor: colors.input }]} placeholder="A name you will remember" placeholderTextColor={colors.mutedForeground} />
        <Text style={[styles.inputLabel, { color: colors.secondaryForeground }]}>Short description</Text>
        <TextInput testID="edit-template-description" value={description} onChangeText={setDescription} style={[styles.input, { color: colors.foreground, backgroundColor: colors.surfaceAlt, borderColor: colors.input }]} placeholder="What is this for?" placeholderTextColor={colors.mutedForeground} />
        <Text style={[styles.inputLabel, { color: colors.secondaryForeground }]}>Instruction</Text>
        <TextInput testID="edit-template-prompt" value={prompt} onChangeText={setPrompt} multiline textAlignVertical="top" style={[styles.input, styles.promptInput, { color: colors.foreground, backgroundColor: colors.surfaceAlt, borderColor: colors.input }]} placeholder="Tell your AI workspace how to help" placeholderTextColor={colors.mutedForeground} />
        <Pressable testID="save-template" disabled={!canSave} onPress={() => { Keyboard.dismiss(); onSave({ name: name.trim(), description: description.trim(), prompt: prompt.trim() }); }} style={({ pressed }) => [styles.primaryButton, { backgroundColor: canSave ? colors.primary : colors.muted }, pressed && canSave && styles.pressed]}>
          <Ionicons name="checkmark" size={18} color={canSave ? colors.primaryForeground : colors.mutedForeground} />
          <Text style={[styles.primaryButtonText, { color: canSave ? colors.primaryForeground : colors.mutedForeground }]}>Save changes</Text>
        </Pressable>
      </ScrollView>
    </SheetFrame>
  );
}

function DeleteSheet({ template, colors, onClose, onConfirm }: { template: Template; colors: Palette; onClose: () => void; onConfirm: () => void }) {
  return (
    <SheetFrame title="Remove template?" colors={colors} onClose={onClose}>
      <View style={styles.confirmContent}>
        <View style={[styles.confirmIcon, { backgroundColor: alpha(colors.destructive, 0.12) }]}>
          <Ionicons name="trash-outline" size={25} color={colors.destructive} />
        </View>
        <Text style={[styles.confirmTitle, { color: colors.foreground }]}>Let this one go?</Text>
        <Text style={[styles.confirmBody, { color: colors.secondaryForeground }]}>
          “{template.name}” will be removed from your library. This cannot be undone.
        </Text>
        <View style={styles.confirmActions}>
          <Pressable testID="cancel-delete" onPress={onClose} style={({ pressed }) => [styles.secondaryButton, { borderColor: colors.border, backgroundColor: colors.secondary }, pressed && styles.pressed]}>
            <Text style={[styles.secondaryButtonText, { color: colors.secondaryForeground }]}>Keep it</Text>
          </Pressable>
          <Pressable testID="confirm-delete" onPress={onConfirm} style={({ pressed }) => [styles.dangerButton, { backgroundColor: colors.destructive }, pressed && styles.pressed]}>
            <Text style={[styles.primaryButtonText, { color: colors.destructiveForeground }]}>Remove</Text>
          </Pressable>
        </View>
      </View>
    </SheetFrame>
  );
}

function LoadingState({ colors }: { colors: Palette }) {
  return (
    <View style={styles.loadingState}>
      {[0, 1, 2].map((item) => <View key={item} style={[styles.skeleton, { backgroundColor: colors.muted, opacity: 1 - item * 0.12 }]} />)}
      <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 18 }} />
    </View>
  );
}

export default function TemplatesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | TemplateCategory>('All');
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [selected, setSelected] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = async (isPull = false) => {
    if (isPull) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      setTemplates(await loadTemplates());
    } catch {
      setError('Your library is having a quiet moment.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { refresh(); }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2600);
    return () => clearTimeout(timer);
  }, [notice]);

  const filtered = useMemo(() => templates.filter((template) => {
    const matchesCategory = category === 'All' || template.category === category;
    const search = query.trim().toLowerCase();
    return matchesCategory && (!search || `${template.name} ${template.description} ${template.category}`.toLowerCase().includes(search));
  }), [category, query, templates]);

  const openSheet = (kind: Exclude<SheetKind, null>, template: Template) => {
    setSelected(template);
    setSheet(kind);
    Haptics.selectionAsync();
  };

  const closeSheet = () => { setSheet(null); setSelected(null); };

  const handleRun = async (template: Template) => {
    try {
      const updated = await runTemplate(template.id);
      if (updated) setTemplates((current) => current.map((item) => item.id === template.id ? updated : item));
      setSheet(null);
      setSelected(null);
      setNotice(`${template.name} is ready to run`);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setNotice('Could not run that template. Try again.');
    }
  };

  const handleSave = async (changes: Pick<Template, 'name' | 'description' | 'prompt'>) => {
    if (!selected) return;
    try {
      const next = await updateTemplate(selected.id, changes);
      setTemplates(next);
      setNotice('Template saved');
      closeSheet();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setNotice('Could not save your changes.');
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    try {
      const next = await deleteTemplate(selected.id);
      setTemplates(next);
      setNotice('Template removed from your library');
      closeSheet();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setNotice('Could not remove that template.');
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 108 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => refresh(true)} tintColor={colors.primary} colors={[colors.primary]} />}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <Image source={require('../../assets/images/icon_2.png')} style={styles.brandIcon} />
            <View>
              <Text style={[styles.kicker, { color: colors.primary }]}>YOUR WORKSPACE</Text>
              <Text style={[styles.title, { color: colors.foreground }]}>Templates</Text>
            </View>
          </View>
          <View style={[styles.countPill, { backgroundColor: colors.secondary }]}>
            <Text style={[styles.countNumber, { color: colors.ink }]}>{templates.length}</Text>
            <Text style={[styles.countLabel, { color: colors.secondaryForeground }]}>saved</Text>
          </View>
        </View>
        <Text style={[styles.intro, { color: colors.secondaryForeground }]}>Small starting points for the work you return to.</Text>

        <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={19} color={colors.mutedForeground} />
          <TextInput testID="template-search" value={query} onChangeText={setQuery} placeholder="Search your library" placeholderTextColor={colors.mutedForeground} style={[styles.searchInput, { color: colors.foreground }]} returnKeyType="search" />
          {!!query && <Pressable accessibilityLabel="Clear search" onPress={() => setQuery('')}><Ionicons name="close-circle" size={17} color={colors.mutedForeground} /></Pressable>}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {categories.map((item) => {
            const active = category === item;
            return <Pressable key={item} testID={`filter-${item.toLowerCase()}`} onPress={() => { setCategory(item); Haptics.selectionAsync(); }} style={({ pressed }) => [styles.filterChip, { backgroundColor: active ? colors.ink : colors.card, borderColor: active ? colors.ink : colors.border }, pressed && styles.pressed]}>
              {item !== 'All' && <Ionicons name={categoryIcons[item]} size={14} color={active ? colors.primaryForeground : colors.mutedForeground} />}
              <Text style={[styles.filterText, { color: active ? colors.primaryForeground : colors.secondaryForeground }]}>{item}</Text>
            </Pressable>;
          })}
        </ScrollView>

        {loading ? <LoadingState colors={colors} /> : error ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.accent }]}><Ionicons name="cloud-offline-outline" size={25} color={colors.accentForeground} /></View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Could not open the shelf</Text>
            <Text style={[styles.emptyBody, { color: colors.secondaryForeground }]}>{error}</Text>
            <Pressable onPress={() => refresh()} style={[styles.secondaryButton, { backgroundColor: colors.secondary, borderColor: colors.border }]}><Text style={[styles.secondaryButtonText, { color: colors.secondaryForeground }]}>Try again</Text></Pressable>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.accent }]}><Ionicons name={query ? 'search-outline' : 'bookmark-outline'} size={25} color={colors.accentForeground} /></View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{query ? 'Nothing matches that search' : 'Your shelf is ready for its first idea'}</Text>
            <Text style={[styles.emptyBody, { color: colors.secondaryForeground }]}>{query ? 'Try a different phrase or browse every category.' : 'Templates you save will live here, ready whenever the work comes around again.'}</Text>
            {!!query && <Pressable onPress={() => { setQuery(''); setCategory('All'); }} style={[styles.secondaryButton, { backgroundColor: colors.secondary, borderColor: colors.border }]}><Text style={[styles.secondaryButtonText, { color: colors.secondaryForeground }]}>Clear filters</Text></Pressable>}
          </View>
        ) : (
          <View style={styles.list}>
            <View style={styles.listHeading}><Text style={[styles.listTitle, { color: colors.foreground }]}>{query || category !== 'All' ? 'Matching templates' : 'Your collection'}</Text><Text style={[styles.listCount, { color: colors.mutedForeground }]}>{filtered.length} {filtered.length === 1 ? 'template' : 'templates'}</Text></View>
            {filtered.map((template, index) => <TemplateCard key={template.id} template={template} index={index} colors={colors} onView={(item) => openSheet('view', item)} onEdit={(item) => openSheet('edit', item)} onDelete={(item) => openSheet('delete', item)} onRun={handleRun} />)}
          </View>
        )}
      </ScrollView>
      {!!notice && <View pointerEvents="none" style={[styles.toast, { backgroundColor: colors.ink, bottom: insets.bottom + 88 }]}><Ionicons name="checkmark-circle" size={17} color={colors.primary} /><Text style={[styles.toastText, { color: colors.primaryForeground }]}>{notice}</Text></View>}
      {selected && sheet === 'view' && <ViewSheet template={selected} colors={colors} onClose={closeSheet} onRun={handleRun} />}
      {selected && sheet === 'edit' && <EditSheet key={selected.id} template={selected} colors={colors} onClose={closeSheet} onSave={handleSave} />}
      {selected && sheet === 'delete' && <DeleteSheet template={selected} colors={colors} onClose={closeSheet} onConfirm={handleDelete} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandIcon: { width: 42, height: 42, borderRadius: 13 },
  kicker: { fontSize: 10, fontWeight: '700', letterSpacing: 1.4, marginBottom: 2 },
  title: { fontSize: 31, lineHeight: 36, fontWeight: '700', letterSpacing: -1 },
  countPill: { minWidth: 58, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 10, alignItems: 'center' },
  countNumber: { fontSize: 17, fontWeight: '700', lineHeight: 19 },
  countLabel: { fontSize: 10, fontWeight: '600', letterSpacing: 0.5 },
  intro: { paddingHorizontal: 22, marginTop: 15, fontSize: 15, lineHeight: 22, maxWidth: 320 },
  searchBox: { marginHorizontal: 22, marginTop: 22, height: 50, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, gap: 9 },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 0 },
  filterRow: { paddingHorizontal: 22, paddingVertical: 15, gap: 8 },
  filterChip: { height: 35, paddingHorizontal: 13, borderRadius: 18, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  filterText: { fontSize: 13, fontWeight: '600' },
  list: { paddingHorizontal: 22, paddingTop: 7 },
  listHeading: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 11 },
  listTitle: { fontSize: 19, fontWeight: '700', letterSpacing: -0.3 },
  listCount: { fontSize: 12, fontWeight: '600' },
  card: { borderWidth: 1, borderRadius: 19, flexDirection: 'row', marginBottom: 13, overflow: 'hidden', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.07, shadowRadius: 12, elevation: 2 },
  cardAccent: { width: 5 },
  cardBody: { flex: 1, padding: 15 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  categoryMark: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardTitleWrap: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  cardDate: { fontSize: 11, marginTop: 3 },
  cardDescription: { fontSize: 13, lineHeight: 19, marginTop: 13 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 15, paddingTop: 11, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'transparent' },
  usage: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  usageText: { fontSize: 11, fontWeight: '600' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  action: { height: 31, borderRadius: 15, paddingHorizontal: 12, backgroundColor: 'transparent', flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionText: { fontSize: 12, fontWeight: '700' },
  iconButton: { width: 31, height: 31, borderRadius: 15.5, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.72 },
  loadingState: { paddingHorizontal: 22, paddingTop: 11, gap: 13 },
  skeleton: { height: 154, borderRadius: 19 },
  emptyState: { alignItems: 'center', paddingHorizontal: 42, paddingTop: 48 },
  emptyIcon: { width: 60, height: 60, borderRadius: 21, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center', letterSpacing: -0.2 },
  emptyBody: { fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8 },
  secondaryButton: { borderWidth: 1, minHeight: 44, paddingHorizontal: 18, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 19 },
  secondaryButtonText: { fontSize: 13, fontWeight: '700' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 27, borderTopRightRadius: 27, minHeight: 315, maxHeight: '88%', overflow: 'hidden' },
  handle: { width: 38, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: 10 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, paddingTop: 17, paddingBottom: 14, gap: 9 },
  sheetEyebrow: { position: 'absolute', top: 17, left: 22, fontSize: 9, fontWeight: '800', letterSpacing: 1.1 },
  sheetTitle: { flex: 1, fontSize: 21, fontWeight: '700', marginTop: 12, letterSpacing: -0.4 },
  closeButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  sheetContent: { paddingHorizontal: 22, paddingBottom: 16 },
  detailHero: { padding: 15, borderRadius: 17, flexDirection: 'row', gap: 12, alignItems: 'center' },
  detailIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  detailCategory: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7, textTransform: 'uppercase' },
  detailDescription: { fontSize: 14, lineHeight: 20, marginTop: 4 },
  sectionLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1.1, marginTop: 23, marginBottom: 9 },
  promptBox: { borderWidth: 1, borderRadius: 16, padding: 15, flexDirection: 'row', gap: 10 },
  promptText: { flex: 1, fontSize: 14, lineHeight: 21 },
  detailStats: { flexDirection: 'row', gap: 42, paddingVertical: 20 },
  statValue: { fontSize: 16, fontWeight: '700' },
  statLabel: { fontSize: 11, marginTop: 2 },
  primaryButton: { minHeight: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, marginTop: 8 },
  primaryButtonText: { fontSize: 14, fontWeight: '700' },
  inputLabel: { fontSize: 12, fontWeight: '700', marginTop: 3, marginBottom: 7 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, fontSize: 14, marginBottom: 17 },
  promptInput: { minHeight: 125, paddingTop: 13 },
  confirmContent: { paddingHorizontal: 22, alignItems: 'center', paddingBottom: 20 },
  confirmIcon: { width: 58, height: 58, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginTop: 3 },
  confirmTitle: { fontSize: 21, fontWeight: '700', marginTop: 15 },
  confirmBody: { fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 7, maxWidth: 290 },
  confirmActions: { flexDirection: 'row', width: '100%', gap: 10, marginTop: 23 },
  dangerButton: { flex: 1, minHeight: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', alignSelf: 'center', borderRadius: 22, paddingHorizontal: 15, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 8 },
  toastText: { fontSize: 13, fontWeight: '600' },
});