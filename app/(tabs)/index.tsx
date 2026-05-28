import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image, TextInput, Platform, ActivityIndicator, Modal, Dimensions, ScrollView, Animated, RefreshControl } from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '@/src/services/firebase';
import { collection, addDoc, query, where, onSnapshot, serverTimestamp, doc, deleteDoc, updateDoc, getDocs } from 'firebase/firestore';
import * as ImagePicker from 'expo-image-picker';
import { useAppTheme } from '@/src/services/context/ThemeContext';

const { width, height } = Dimensions.get('window');

interface CustomAlertConfig {
  visible: boolean;
  title: string;
  message: string;
  icon: keyof typeof Ionicons.prototype.styles | string;
  iconColor: string;
  buttons: Array<{
    text: string;
    style?: 'cancel' | 'destructive' | 'default';
    onPress: () => void;
  }>;
}

export default function StudySpacesScreen() {
  const [memoryText, setMemoryText] = useState('');
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [customSubject, setCustomSubject] = useState('');
  const [memories, setMemories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const { theme, isDarkMode } = useAppTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [activeMemory, setActiveMemory] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState('');
  const [editSubject, setEditSubject] = useState('');
  const [updating, setUpdating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [fullScreenImageVisible, setFullScreenImageVisible] = useState(false);
  const [activeFullScreenImage, setActiveFullScreenImage] = useState<string | null>(null);

  const [successVisible, setSuccessVisible] = useState(false);
  const scaleAnim = useRef(new Animated.Value(0.3)).current;

  // 💡 State para sa bagong Aesthetic Custom Alert Modal
  const [customAlert, setCustomAlert] = useState<CustomAlertConfig>({
    visible: false,
    title: '',
    message: '',
    icon: 'information-circle',
    iconColor: '#0284C7',
    buttons: []
  });

  // Helper para madaling mag-trigger ng custom aesthetic alert
  const showAlert = (
    title: string, 
    message: string, 
    buttons?: Array<{ text: string; style?: 'cancel' | 'destructive' | 'default'; onPress: () => void }>,
    icon: string = 'warning-outline',
    iconColor: string = '#F59E0B'
  ) => {
    const defaultButtons = [{ text: 'OK', onPress: () => setCustomAlert(prev => ({ ...prev, visible: false })) }];
    setCustomAlert({
      visible: true,
      title,
      message,
      icon: icon as any,
      iconColor,
      buttons: buttons || defaultButtons
    });
  };

  const fetchMemories = async () => {
    const user = auth.currentUser;
    if (!user) {
      setLoading(false);
      return;
    }

    const q = query(collection(db, 'study_notes'), where('userId', '==', user.uid));

    try {
      const querySnapshot = await getDocs(q);
      const items: any[] = [];
      querySnapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() });
      });
      items.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setMemories(items);
    } catch (error) {
      console.log("Error fetching data manually:", error);
    }
  };

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      setLoading(false);
      return;
    }

    const q = query(collection(db, 'study_notes'), where('userId', '==', user.uid));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: any[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() });
      });
      
      items.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setMemories(items);
      setLoading(false);
    }, (error) => {
      console.log("Firestore execution failed:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchMemories();
    setRefreshing(false);
  };

  const triggerSuccessPopup = () => {
    setSuccessVisible(true);
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 5,
      useNativeDriver: true,
    }).start();

    setTimeout(() => {
      Animated.timing(scaleAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        setSuccessVisible(false);
        scaleAnim.setValue(0.3); 
      });
    }, 1800);
  };

  const handlePickImages = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (permissionResult.granted === false) {
      showAlert("Permission Required", "SchoolBud needs camera roll access to save note captures.", undefined, "lock-closed-outline", "#EF4444");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 10,
      quality: 0.25, 
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const uris = result.assets.map(asset => asset.uri);
      setSelectedImages((prev) => [...prev, ...uris]);
    }
  };

  const handleRemoveSelectedImage = (index: number) => {
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddMemory = async () => {
    const user = auth.currentUser;
    if (!user) {
      showAlert("Account Required", "Please log in to save study notes.", undefined, "person-circle-outline", "#0284C7");
      return;
    }

    if (selectedImages.length === 0) {
      showAlert("Capture Required", "Please select at least one photo for your notes.", undefined, "camera-outline", "#0284C7");
      return;
    }

    if (customSubject.trim().length === 0) {
      showAlert("Subject Required", "Please enter what subject or category these notes are for.", undefined, "bookmark-outline", "#F59E0B");
      return;
    }

    if (memoryText.trim().length === 0) {
      showAlert("Context Required", "Please write a short reminder or key concept for these notes.", undefined, "document-text-outline", "#F59E0B");
      return;
    }

    setUploading(true);

    try {
      const base64ImagesArray = await Promise.all(
        selectedImages.map(async (imageUri) => {
          const response = await fetch(imageUri);
          const blob = await response.blob();
          
          return new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = (error) => reject(error);
            reader.readAsDataURL(blob);
          });
        })
      );

      await addDoc(collection(db, 'study_notes'), {
        userId: user.uid,
        text: memoryText,
        tag: customSubject.trim(),
        createdAt: serverTimestamp(),
        images: base64ImagesArray, 
      });

      setMemoryText('');
      setCustomSubject('');
      setSelectedImages([]);
      triggerSuccessPopup();

    } catch (e) {
      console.error("Error adding notes: ", e);
      showAlert("Error", "Could not save notes natively due to data processing issues.", undefined, "alert-circle-outline", "#EF4444");
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteMemory = (memoryId: string) => {
    showAlert(
      "Delete Notes",
      "Are you sure you want to remove this reviewer from your deck?",
      [
        { text: "Cancel", style: "cancel", onPress: () => setCustomAlert(prev => ({ ...prev, visible: false })) },
        { 
          text: "Delete", 
          style: "destructive", 
          onPress: async () => {
            setCustomAlert(prev => ({ ...prev, visible: false }));
            try {
              await deleteDoc(doc(db, 'study_notes', memoryId));
              setModalVisible(false);
            } catch (error) {
              console.error("Error deleting notes:", error);
              showAlert("Error", "Could not delete notes.", undefined, "close-circle-outline", "#EF4444");
            }
          }
        }
      ],
      "trash-outline",
      "#EF4444"
    );
  };

  const handleOpenMemory = (item: any) => {
    setActiveMemory(item);
    setEditText(item.text);
    setEditSubject(item.tag || '');
    setIsEditing(false);
    setModalVisible(true);
  };

  const handleUpdateMemory = async () => {
    if (!activeMemory) return;
    if (editSubject.trim().length === 0) {
      showAlert("Required", "Subject cannot be empty.", undefined, "alert-circle-outline", "#EF4444");
      return;
    }
    if (editText.trim().length === 0) {
      showAlert("Required", "Study prompt or reminder cannot be empty.", undefined, "alert-circle-outline", "#EF4444");
      return;
    }

    setUpdating(true);
    try {
      const notesRef = doc(db, 'study_notes', activeMemory.id);
      await updateDoc(notesRef, {
        text: editText,
        tag: editSubject.trim()
      });
      setActiveMemory({ ...activeMemory, text: editText, tag: editSubject.trim() });
      setIsEditing(false);
      showAlert("Updated!", "Study guide details successfully changed.", undefined, "checkmark-circle-outline", "#10B981");
    } catch (error) {
      console.error("Error updating notes:", error);
      showAlert("Error", "Could not update details.", undefined, "close-circle-outline", "#EF4444");
    } finally {
      setUpdating(false);
    }
  };

  const renderMemory = ({ item }: any) => {
    const itemImages = item.images || (item.image ? [item.image] : []);
    const extraCount = itemImages.length - 1;

    return (
      <TouchableOpacity 
        style={[styles.fullImageCard, { backgroundColor: theme.card, borderColor: theme.border }]} 
        activeOpacity={0.9}
        onPress={() => handleOpenMemory(item)}
      >
        {itemImages.length > 0 ? (
          <Image source={{ uri: itemImages[0] }} style={styles.fullEventImage} />
        ) : (
          <View style={[styles.pickerInner, { backgroundColor: theme.inputBg }]}>
            <Ionicons name="document-text" size={32} color={theme.textSub} />
          </View>
        )}
        
        {extraCount > 0 && (
          <View style={styles.folderBadge}>
            <Ionicons name="images" size={10} color="#fff" />
            <Text style={styles.folderBadgeText}>+{extraCount}</Text>
          </View>
        )}

        <View style={styles.cardTagBadge}>
          <Text style={styles.cardTagText} numberOfLines={1}>{item.tag || 'Reviewer'}</Text>
        </View>

        <View style={styles.tapIndicator}>
          <Text style={styles.tapText} numberOfLines={2}>{item.text}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const formatModalDate = (createdAt: any) => {
    if (!createdAt?.toDate) return 'Just now';
    return createdAt.toDate().toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={styles.modernHeader}>
        <View>
          <Text style={styles.headerSubtitle}>SCHOOLBUD PRODUCTIVITY</Text>
          <Text style={[styles.headerTitle, { color: theme.textMain }]}>Study Deck</Text>
        </View>
      </View>

      <View style={[styles.inputSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.formRowLayout}>
          <View style={styles.pickerWrapperColumn}>
            <TouchableOpacity style={[styles.photoPickerPlaceholder, { backgroundColor: theme.inputBg, borderColor: theme.border }]} onPress={handlePickImages}>
              <View style={styles.pickerInner}>
                <Ionicons name="camera" size={22} color="#0284C7" />
                <Text style={[styles.pickerText, { color: '#0284C7' }]}>Add Photos</Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.rightInputBlock}>
            <TextInput
              placeholder="Subject (e.g., Math 101, Science)"
              placeholderTextColor="#94A3B8"
              style={[styles.subjectInput, { backgroundColor: theme.inputBg, color: theme.textMain, borderColor: theme.border }]}
              value={customSubject}
              onChangeText={setCustomSubject}
            />
            <View style={[styles.inputContainer, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
              <TextInput
                placeholder="Core concepts, formulas, or reminders..."
                placeholderTextColor="#94A3B8"
                style={[styles.input, { color: theme.textMain }]}
                value={memoryText}
                onChangeText={setMemoryText}
                multiline
              />
              <TouchableOpacity 
                style={[styles.addBtn, uploading && { opacity: 0.6 }]} 
                onPress={handleAddMemory} 
                disabled={uploading}
                activeOpacity={0.8}
              >
                {uploading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Ionicons name="arrow-up" size={16} color="#fff" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {selectedImages.length > 0 && (
          <View style={styles.queueOuterContainer}>
            <Text style={[styles.totalSelectedIndicator, { color: theme.textSub }]}>{selectedImages.length} photos selected:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalQueueContainer} contentContainerStyle={{ gap: 8, paddingRight: 24 }}>
              {selectedImages.map((uri, index) => (
                <View key={index} style={[styles.queueImageWrapper, { borderColor: theme.border }]}>
                  <Image source={{ uri }} style={styles.queueImage} />
                  <TouchableOpacity style={styles.removeQueueBtn} onPress={() => handleRemoveSelectedImage(index)}>
                    <Ionicons name="close" size={12} color="#fff" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      <View style={{ flex: 1 }}>
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="small" color="#0284C7" />
          </View>
        ) : memories.length === 0 ? (
          <ScrollView 
            contentContainerStyle={styles.centerContainer}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0284C7" colors={["#0284C7"]} />
            }
          >
            <View style={styles.emptyIconWrapper}>
              <Ionicons name="document-text-outline" size={32} color="#0284C7" />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.textMain }]}>Your Study Deck is empty</Text>
            <Text style={[styles.emptySub, { color: theme.textSub }]}>Snapshot class whiteboards, textbook chapters, or reviewer sheets to access them quickly here.</Text>
          </ScrollView>
        ) : (
          <FlatList
            data={memories}
            keyExtractor={(item) => item.id}
            renderItem={renderMemory}
            contentContainerStyle={styles.listContent}
            numColumns={2}
            columnWrapperStyle={styles.gridColumnsSpacing}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0284C7" colors={["#0284C7"]} />
            }
          />
        )}
      </View>

      {/* Detail & Edit Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => {
          if (!updating) setModalVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            
            <View style={styles.modalHeader}>
              <View style={styles.modalDateRow}>
                <Ionicons name="folder" size={16} color="#0284C7" />
                <Text style={[styles.modalDateText, { color: theme.textMain }]} numberOfLines={1}>
                  {activeMemory?.tag || 'Study Reviewer'}
                </Text>
              </View>
              
              <View style={styles.modalActionHeaderRow}>
                {!isEditing && (
                  <TouchableOpacity 
                    style={[styles.editModalBtn, { backgroundColor: isDarkMode ? '#1E293B' : '#F0F9FF' }]} 
                    onPress={() => setIsEditing(true)}
                  >
                    <Ionicons name="create-outline" size={14} color="#0284C7" />
                    <Text style={styles.editModalBtnText}>Edit</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity 
                  style={[styles.closeModalBtn, { backgroundColor: theme.inputBg }]} 
                  onPress={() => {
                    if (!updating) setModalVisible(false);
                  }}
                  disabled={updating}
                >
                  <Ionicons name="close" size={18} color={theme.textMain} />
                </TouchableOpacity>
              </View>
            </View>

            <Text style={[styles.modalTimeLabel, { color: theme.textSub }]}>Indexed on {activeMemory ? formatModalDate(activeMemory.createdAt) : ''}</Text>

            {activeMemory && (
              <View style={styles.folderGridWrapper}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modalImageScrollContainer}>
                  {(activeMemory.images || (activeMemory.image ? [activeMemory.image] : [])).map((imgUri: string, index: number) => (
                    <TouchableOpacity 
                      key={index}
                      activeOpacity={0.9} 
                      style={styles.modalImageWrapper} 
                      onPress={() => {
                        setActiveFullScreenImage(imgUri);
                        setFullScreenImageVisible(true);
                      }}
                    >
                      <Image source={{ uri: imgUri }} style={styles.modalImage} />
                      <View style={styles.zoomBadge}>
                        <Ionicons name="expand" size={10} color="#fff" />
                        <Text style={styles.zoomBadgeText}>Tap to View</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            <View style={styles.modalScrollBody}>
              {isEditing ? (
                <View style={styles.editInputContainer}>
                  <Text style={[styles.modalDescriptionTitle, { color: theme.textSub }]}>Subject Category</Text>
                  <TextInput
                    style={[styles.modalEditSubjectInput, { backgroundColor: theme.inputBg, color: theme.textMain, borderColor: theme.border }]}
                    value={editSubject}
                    onChangeText={setEditSubject}
                  />
                  <Text style={[styles.modalDescriptionTitle, { color: theme.textSub }]}>Review Notes Summary</Text>
                  <TextInput
                    style={[styles.modalEditInput, { backgroundColor: theme.inputBg, color: theme.textMain, borderColor: theme.border }]}
                    value={editText}
                    onChangeText={setEditText}
                    multiline
                  />
                  <View style={styles.editActionsRow}>
                    <TouchableOpacity 
                      style={[styles.cancelEditBtn, { backgroundColor: theme.inputBg }]} 
                      onPress={() => {
                        setEditText(activeMemory.text);
                        setEditSubject(activeMemory.tag);
                        setIsEditing(false);
                      }}
                      disabled={updating}
                    >
                      <Text style={[styles.cancelEditBtnText, { color: theme.textSub }]}>Cancel</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={styles.saveEditBtn} 
                      onPress={handleUpdateMemory}
                      disabled={updating}
                    >
                      {updating ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Text style={styles.saveEditBtnText}>Save</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <>
                  <Text style={[styles.modalDescriptionTitle, { color: theme.textSub }]}>Review Notes Summary</Text>
                  <ScrollView style={styles.textDetailsScroll} showsVerticalScrollIndicator={true}>
                    <Text style={[styles.modalDescriptionText, { color: theme.textMain }]}>
                      {activeMemory ? activeMemory.text : ''}
                    </Text>
                  </ScrollView>
                </>
              )}
            </View>

            {!isEditing && (
              <TouchableOpacity 
                style={[styles.modalDeleteBtn, { backgroundColor: isDarkMode ? '#311C1C' : '#FEF2F2' }]}
                onPress={() => activeMemory && handleDeleteMemory(activeMemory.id)}
              >
                <Ionicons name="trash-outline" size={14} color="#EF4444" />
                <Text style={styles.modalDeleteText}>Discard from Deck</Text>
              </TouchableOpacity>
            )}

          </View>
        </View>
      </Modal>

      {/* Fullscreen Image Lightbox Modal */}
      <Modal
        visible={fullScreenImageVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setFullScreenImageVisible(false)}
      >
        <View style={styles.fullScreenOverlay}>
          <TouchableOpacity 
            style={styles.closeFullScreenBtn} 
            onPress={() => setFullScreenImageVisible(false)}
          >
            <Ionicons name="close" size={24} color="#ffffff" />
          </TouchableOpacity>
          {activeFullScreenImage && (
            <Image 
              source={{ uri: activeFullScreenImage }} 
              style={styles.fullScreenImage} 
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>

      {/* --- ✨ CUSTOM SUCCESS POPUP DIALOG --- */}
      <Modal transparent={true} visible={successVisible} animationType="fade">
        <View style={styles.successOverlay}>
          <Animated.View style={[styles.successBox, { backgroundColor: theme.card, transform: [{ scale: scaleAnim }] }]}>
            <View style={styles.successIconCircle}>
              <Ionicons name="checkmark-circle" size={54} color="#10B981" />
            </View>
            <Text style={[styles.successTitleText, { color: theme.textMain }]}>Notes Indexed!</Text>
            <Text style={[styles.successSubText, { color: theme.textSub }]}>Reviewer safely stored and updated in your Study Deck.</Text>
          </Animated.View>
        </View>
      </Modal>

      {/* --- 🌸 NEW: ✨ AESTHETIC CUSTOM ALERT DIALOG MODAL --- */}
      <Modal
        transparent={true}
        visible={customAlert.visible}
        animationType="fade"
        onRequestClose={() => setCustomAlert(prev => ({ ...prev, visible: false }))}
      >
        <View style={styles.customAlertOverlay}>
          <View style={[styles.customAlertBox, { backgroundColor: theme.card }]}>
            <View style={[styles.customAlertIconWrapper, { backgroundColor: `${customAlert.iconColor}15` }]}>
              <Ionicons name={customAlert.icon as any} size={32} color={customAlert.iconColor} />
            </View>
            
            <Text style={[styles.customAlertTitle, { color: theme.textMain }]}>{customAlert.title}</Text>
            <Text style={[styles.customAlertMessage, { color: theme.textSub }]}>{customAlert.message}</Text>
            
            <View style={[styles.customAlertButtonsRow, customAlert.buttons.length > 2 && { flexDirection: 'column-reverse' }]}>
              {customAlert.buttons.map((btn, index) => {
                const isDestructive = btn.style === 'destructive';
                const isCancel = btn.style === 'cancel';
                
                let btnBg = theme.inputBg;
                let textColor = theme.textMain;

                if (isDestructive) {
                  btnBg = '#EF4444';
                  textColor = '#FFFFFF';
                } else if (!isCancel && !isDestructive) {
                  btnBg = '#0284C7';
                  textColor = '#FFFFFF';
                }

                return (
                  <TouchableOpacity
                    key={index}
                    style={[styles.customAlertButton, { backgroundColor: btnBg, flex: customAlert.buttons.length <= 2 ? 1 : undefined }]}
                    onPress={btn.onPress}
                  >
                    <Text style={[styles.customAlertButtonText, { color: textColor }]}>
                      {btn.text}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  modernHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 64 : 44,
    paddingBottom: 16,
  },
  headerSubtitle: {
    fontSize: 10,
    color: '#0284C7',
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  inputSection: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  formRowLayout: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'stretch',
  },
  pickerWrapperColumn: {
    justifyContent: 'center',
  },
  photoPickerPlaceholder: {
    width: 88,
    height: 88,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  pickerInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  pickerText: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  totalSelectedIndicator: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  rightInputBlock: {
    flex: 1,
    gap: 8,
  },
  subjectInput: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13,
    fontWeight: '500',
    borderWidth: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 8,
    alignItems: 'flex-end',
    height: 52,
    borderWidth: 1,
  },
  input: {
    flex: 1,
    paddingHorizontal: 6,
    fontSize: 13,
    height: '100%',
    textAlignVertical: 'center',
  },
  addBtn: {
    backgroundColor: '#0284C7',
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueOuterContainer: {
    marginTop: 14,
  },
  horizontalQueueContainer: {
    maxHeight: 50,
  },
  queueImageWrapper: {
    position: 'relative',
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
  },
  queueImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
    resizeMode: 'cover',
  },
  removeQueueBtn: {
    position: 'absolute',
    top: -4,
    right: -4,
    zIndex: 5,
    backgroundColor: '#EF4444',
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  gridColumnsSpacing: {
    justifyContent: 'space-between',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingBottom: 64,
  },
  emptyIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#0284C715',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  fullImageCard: {
    borderRadius: 24,
    marginBottom: 14,
    overflow: 'hidden',
    height: 180,
    width: '48%',
    position: 'relative',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 2,
  },
  fullEventImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  folderBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#0284C7',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
  },
  folderBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  cardTagBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    maxWidth: '65%',
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  cardTagText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
  },
  tapIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingVertical: 8,
    paddingHorizontal: 10,
    minHeight: 44,
    justifyContent: 'center',
  },
  tapText: {
    color: '#1E293B',
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalActionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: '65%',
  },
  modalDateText: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  modalTimeLabel: {
    fontSize: 12,
    marginTop: 4,
    marginBottom: 16,
    fontWeight: '400',
  },
  editModalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  editModalBtnText: {
    color: '#0284C7',
    fontSize: 12,
    fontWeight: '600',
  },
  closeModalBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  folderGridWrapper: {
    marginBottom: 18,
    height: 200,
  },
  modalImageScrollContainer: {
    gap: 12,
  },
  modalImageWrapper: {
    width: 150,
    height: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  modalImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  zoomBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  zoomBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '500',
  },
  modalScrollBody: {
    marginBottom: 20,
  },
  modalDescriptionTitle: {
    fontSize: 10,
    textTransform: 'uppercase',
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  textDetailsScroll: {
    maxHeight: 120,
  },
  modalDescriptionText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
  },
  editInputContainer: {
    gap: 12,
  },
  modalEditSubjectInput: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    fontSize: 14,
    fontWeight: '500',
  },
  modalEditInput: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  editActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 4,
  },
  cancelEditBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    justifyContent: 'center',
  },
  cancelEditBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  saveEditBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#0284C7',
    justifyContent: 'center',
    minWidth: 70,
    alignItems: 'center',
  },
  saveEditBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  modalDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 16,
  },
  modalDeleteText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
  },
  fullScreenOverlay: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeFullScreenBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    right: 24,
    zIndex: 10,
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: width,
    height: height,
  },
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
  /* --- 🌸 STYLES PARA SA BAGONG CUSTOM ALERT DIALOG MODAL --- */
  customAlertOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  customAlertBox: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  customAlertIconWrapper: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  customAlertTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  customAlertMessage: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  customAlertButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    justifyContent: 'center',
  },
  customAlertButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 100,
  },
  customAlertButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
});