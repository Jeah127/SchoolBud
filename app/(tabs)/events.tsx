import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image, TextInput, Platform, ActivityIndicator, Alert, Modal, ScrollView, Animated, RefreshControl } from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '@/src/services/firebase'; 
import { collection, addDoc, query, where, onSnapshot, doc, deleteDoc, getDocs } from 'firebase/firestore';
import * as ImagePicker from 'expo-image-picker';
import { useAppTheme } from '@/src/services/context/ThemeContext';

const CAMPUS_CATEGORIES = ['Exam Prep', 'Project Milestone', 'Org Event', 'Campus Life', 'Graduation / Award'];

export default function MemoriesScreen() {
  const { theme, isDarkMode } = useAppTheme();
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Campus Life');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [memories, setMemories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeMemory, setActiveMemory] = useState<any>(null);

  // 🔥 BAGONG STATE PARA SA PULL TO REFRESH
  const [refreshing, setRefreshing] = useState(false);

  // Bagong state para sa ating custom Success Feedback Popup
  const [successVisible, setSuccessVisible] = useState(false);
  const scaleAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'school_milestones'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: any[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() });
      });
      
      items.sort((a, b) => {
        return new Date(b.customDate).getTime() - new Date(a.customDate).getTime();
      });
      setMemories(items);
      setLoading(false);
    }, (error) => {
      console.log("Firestore error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 🔥 FUNCTION PARA SA PULL-TO-REFRESH HANDLER
  const onRefresh = async () => {
    const user = auth.currentUser;
    if (!user) return;

    setRefreshing(true);
    try {
      const q = query(
        collection(db, 'school_milestones'),
        where('userId', '==', user.uid)
      );
      const snapshot = await getDocs(q);
      const items: any[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() });
      });
      items.sort((a, b) => new Date(b.customDate).getTime() - new Date(a.customDate).getTime());
      setMemories(items);
    } catch (error) {
      console.log("Refresh error:", error);
    } finally {
      setRefreshing(false);
    }
  };

  // Helper para patakbuhin ang bounce animation ng success modal
  const triggerSuccessPopup = () => {
    setSuccessVisible(true);
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 5,
      useNativeDriver: true,
    }).start();

    // Awtomatikong isasara ang modal pagkalipas ng 2 segundo (2000ms)
    setTimeout(() => {
      Animated.timing(scaleAnim, {
        toValue: 0,
        duration: 2000,
        useNativeDriver: true,
      }).start(() => {
        setSuccessVisible(false);
        scaleAnim.setValue(0.3); // i-reset para sa susunod na save
      });
    }, 1800);
  };

  const handlePickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (permissionResult.granted === false) {
      Alert.alert("Permission Required", "SchoolBud needs gallery access to attach photos.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.3, 
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setSelectedImage(result.assets[0].uri);
    }
  };

  const handleAddMemory = async () => {
    const user = auth.currentUser;
    if (!user) {
      Alert.alert("Account Required", "Please log in to save milestones.");
      return;
    }

    if (!selectedImage) {
      Alert.alert("Photo Required", "Please select a photo for this milestone.");
      return;
    }

    if (eventTitle.trim().length === 0) {
      Alert.alert("Title Required", "What school event or milestone is this?");
      return;
    }

    if (eventDate.trim().length === 0) {
      Alert.alert("Date Required", "Please enter when this event happened.");
      return;
    }

    setUploading(true);

    try {
      const response = await fetch(selectedImage);
      const blob = await response.blob();
      
      const base64DataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(blob);
      });

      await addDoc(collection(db, 'school_milestones'), {
        userId: user.uid,
        title: eventTitle,
        customDate: eventDate,
        category: selectedCategory,
        image: base64DataUrl, 
      });

      setEventTitle('');
      setEventDate('');
      setSelectedCategory('Campus Life');
      setSelectedImage(null);
      
      triggerSuccessPopup();

    } catch (e) {
      console.error("Conversion error tracker: ", e);
      Alert.alert("Error", "Could not process image converter natively.");
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteMemory = (memoryItem: any) => {
    Alert.alert(
      "Delete Milestone",
      "Remove this event from your student journal?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive", 
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'school_milestones', memoryItem.id));
              setModalVisible(false);
            } catch (error) {
              console.error("Error deleting document:", error);
              Alert.alert("Error", "Could not complete deletion request.");
            }
          }
        }
      ]
    );
  };

  const renderMemory = ({ item }: any) => {
    return (
      <TouchableOpacity 
        style={[styles.fullImageCard, { backgroundColor: theme.card, borderColor: theme.border }]} 
        activeOpacity={0.9}
        onPress={() => {
          setActiveMemory(item);
          setModalVisible(true);
        }}
      >
        <Image source={{ uri: item.image }} style={styles.fullEventImage} />
        <View style={styles.cardOverlayGradient}>
          <View style={styles.bottomMetaContainer}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{item.category}</Text>
            </View>
            <Text style={styles.cardTitleText} numberOfLines={1}>{item.title}</Text>
            <Text style={styles.cardDateText}>{item.customDate}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.modernHeader, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <View>
          <Text style={styles.headerSubtitle}>SCHOOLBUD</Text>
          <Text style={[styles.headerTitle, { color: theme.textMain }]}>Campus Journal</Text>
        </View>
      </View>

      <ScrollView style={[styles.inputSection, { backgroundColor: theme.card, borderBottomColor: theme.border }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={[styles.photoPickerPlaceholder, { backgroundColor: theme.inputBg, borderColor: theme.border }]} onPress={handlePickImage}>
          {selectedImage ? (
            <Image source={{ uri: selectedImage }} style={styles.previewImage} />
          ) : (
            <View style={styles.pickerInner}>
              <Ionicons name="cloud-upload-outline" size={24} color="#0284C7" />
              <Text style={[styles.pickerText, { color: theme.textSub }]}>Attach Photo Evidence</Text>
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.formsContainer}>
          <TextInput
            placeholder="What's the milestone? (e.g., Passed Calculus!)"
            placeholderTextColor="#94A3B8"
            style={[styles.textInputStyle, { backgroundColor: theme.inputBg, color: theme.textMain, borderColor: theme.border }]}
            value={eventTitle}
            onChangeText={setEventTitle}
          />
          
          <TextInput
            placeholder="When did it happen? (e.g., Oct 24, 2026)"
            placeholderTextColor="#94A3B8"
            style={[styles.textInputStyle, { backgroundColor: theme.inputBg, color: theme.textMain, borderColor: theme.border }]}
            value={eventDate}
            onChangeText={setEventDate}
          />
        </View>

        <Text style={[styles.sectionLabel, { color: theme.textSub }]}>Select Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {CAMPUS_CATEGORIES.map((cat) => (
            <TouchableOpacity 
              key={cat} 
              style={[styles.categoryChip, { backgroundColor: theme.inputBg, borderColor: theme.border }, selectedCategory === cat && styles.activeCategoryChip]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.categoryChipText, { color: theme.textSub }, selectedCategory === cat && styles.activeCategoryChipText]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity 
          style={[styles.submitBtn, uploading && { opacity: 0.6 }]} 
          onPress={handleAddMemory}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Ionicons name="bookmark" size={16} color="#fff" />
              <Text style={styles.submitBtnText}>Log to My Campus Journal</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* 🔥 INAYOS ANG PORTION NA ITO GAMIT ANG COHESIVE FLATLIST PULL-TO-REFRESH */}
      <View style={{ flex: 1 }}>
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="small" color="#0284C7" />
          </View>
        ) : (
          <FlatList
            data={memories}
            keyExtractor={(item) => item.id}
            renderItem={renderMemory}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            
            // Dito kinabit ang Refresh configuration
            refreshing={refreshing}
            onRefresh={onRefresh}
            
            // Dito nilipat ang code ng Empty State para gumana pa rin ang hila kahit walang card
            ListEmptyComponent={
              <View style={styles.centerContainer}>
                <View style={styles.emptyIconWrapper}>
                  <Ionicons name="school" size={32} color="#0284C7" />
                </View>
                <Text style={[styles.emptyTitle, { color: theme.textMain }]}>No academic milestones logged yet</Text>
                <Text style={[styles.emptySub, { color: theme.textSub }]}>Document your top scores, group study memories, or project submissions here!</Text>
              </View>
            }
          />
        )}
      </View>

      <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderPill}>
                <Text style={styles.modalHeaderCategory}>{activeMemory?.category}</Text>
              </View>
              <TouchableOpacity style={[styles.closeModalBtn, { backgroundColor: theme.inputBg }]} onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={18} color={theme.textMain} />
              </TouchableOpacity>
            </View>

            {activeMemory && (
              <Image source={{ uri: activeMemory.image }} style={styles.modalImage} />
            )}

            <View style={styles.modalBody}>
              <Text style={[styles.modalLabel, { color: theme.textSub }]}>MILESTONE EVENT</Text>
              <Text style={[styles.modalMainTitle, { color: theme.textMain }]}>{activeMemory?.title}</Text>
              
              <View style={[styles.modalDateContainer, { backgroundColor: theme.inputBg }]}>
                <Ionicons name="calendar-outline" size={16} color="#0284C7" />
                <Text style={[styles.modalDateText, { color: theme.textMain }]}>Logged Date: {activeMemory?.customDate}</Text>
              </View>
            </View>

            <TouchableOpacity 
              style={styles.modalDeleteBtn}
              onPress={() => activeMemory && handleDeleteMemory(activeMemory)}
            >
              <Ionicons name="trash-outline" size={16} color="#EF4444" />
              <Text style={styles.modalDeleteText}>Remove Milestone</Text>
            </TouchableOpacity>

          </View>
        </View>
      </Modal>

      <Modal transparent={true} visible={successVisible} animationType="fade">
        <View style={styles.successOverlay}>
          <Animated.View style={[styles.successBox, { backgroundColor: theme.card, transform: [{ scale: scaleAnim }] }]}>
            <View style={styles.successIconCircle}>
              <Ionicons name="checkmark-circle" size={54} color="#10B981" />
            </View>
            <Text style={[styles.successTitleText, { color: theme.textMain }]}>Saved Successfully!</Text>
            <Text style={[styles.successSubText, { color: theme.textSub }]}>Milestone stored securely in your SchoolBud journal.</Text>
          </Animated.View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  modernHeader: { paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 64 : 44, paddingBottom: 16, borderBottomWidth: 1 },
  headerSubtitle: { fontSize: 10, color: '#0284C7', fontWeight: '700', letterSpacing: 2, marginBottom: 2 },
  headerTitle: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  inputSection: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 16, borderBottomWidth: 1, maxHeight: '42%' },
  photoPickerPlaceholder: { height: 110, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed', overflow: 'hidden', marginBottom: 14 },
  pickerInner: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 6 },
  pickerText: { fontSize: 13, fontWeight: '500' },
  previewImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  formsContainer: { gap: 12, marginBottom: 14 },
  textInputStyle: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, fontSize: 14, borderWidth: 1 },
  sectionLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5, marginBottom: 8 },
  categoryRow: { gap: 8, paddingBottom: 4 },
  categoryChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  activeCategoryChip: { backgroundColor: '#0284C7', borderColor: '#0284C7' },
  categoryChipText: { fontSize: 13, fontWeight: '500' },
  activeCategoryChipText: { color: '#ffffff', fontWeight: '600' },
  submitBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, paddingVertical: 14, borderRadius: 16, marginTop: 18, marginBottom: 24, backgroundColor: '#0284C7' },
  submitBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '600' },
  listContent: { padding: 24, paddingBottom: 40 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40, paddingVertical: 40 },
  emptyIconWrapper: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#0284C710', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginBottom: 6, textAlign: 'center' },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  fullImageCard: { height: 210, borderRadius: 24, marginBottom: 16, overflow: 'hidden', position: 'relative', borderWidth: 1 },
  fullEventImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  cardOverlayGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, top: 0, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  bottomMetaContainer: { padding: 18 },
  cardTitleText: { color: '#ffffff', fontSize: 18, fontWeight: '700', marginTop: 8 },
  cardDateText: { color: 'rgba(255, 255, 255, 0.75)', fontSize: 13, marginTop: 3 },
  categoryBadge: { alignSelf: 'flex-start', backgroundColor: 'rgba(255, 255, 255, 0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  categoryText: { color: '#ffffff', fontSize: 10, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.4)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 24, paddingTop: 24, paddingBottom: Platform.OS === 'ios' ? 40 : 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalHeaderPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: '#0284C715' },
  modalHeaderCategory: { fontSize: 12, fontWeight: '700', color: '#0284C7' },
  closeModalBtn: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  modalImage: { width: '100%', height: 230, borderRadius: 20, resizeMode: 'cover', marginBottom: 20 },
  modalBody: { marginBottom: 24 },
  modalLabel: { fontSize: 10, fontWeight: '700' },
  modalMainTitle: { fontSize: 22, fontWeight: '800', marginTop: 4, marginBottom: 14 },
  modalDateContainer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, alignSelf: 'flex-start' },
  modalDateText: { fontSize: 13, fontWeight: '600' },
  modalDeleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 16, backgroundColor: '#FEF2F2' },
  modalDeleteText: { fontSize: 14, fontWeight: '600', color: '#EF4444' },
  
  successOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 36,
  },
  successBox: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 28,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  successIconCircle: {
    marginBottom: 14,
  },
  successTitleText: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  successSubText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
});