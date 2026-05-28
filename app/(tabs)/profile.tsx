import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Platform, Switch, Modal, TextInput, Image, Alert, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '@/src/services/firebase';
import { doc, getDoc, setDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import * as ImagePicker from 'expo-image-picker';
import { useAppTheme } from '@/src/services/context/ThemeContext';

export default function ProfileScreen() {
  const router = useRouter();
  const { isDarkMode, toggleTheme, theme } = useAppTheme();
  
  const [isGuest, setIsGuest] = useState(true);
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false); // 🔥 State para sa pull-to-refresh
  
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editImage, setEditImage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [memoriesCount, setMemoriesCount] = useState(0);
  const [reviewersCount, setReviewersCount] = useState(0);

  const [isStatsModalOpen, setIsStatsModalOpen] = useState(false);
  const [selectedStatType, setSelectedStatType] = useState<'level' | 'streak' | 'logs' | null>(null);

  const currentLevel = Math.floor((memoriesCount * 3 + reviewersCount * 5) / 10) + 1;
  const totalPoints = (memoriesCount * 3) + (reviewersCount * 5);
  const pointsInCurrentLevel = totalPoints % 10;
  const progressPercentage = Math.min((pointsInCurrentLevel / 10) * 100, 100);
  const studyStreak = 4;

  // 🔥 FUNCTION PARA SA PULL TO REFRESH
  const onRefresh = async () => {
    setRefreshing(true);
    const currentUser = auth.currentUser;
    if (currentUser) {
      try {
        const docRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setUserData(data);
          setEditName(data.name || '');
          setEditBio(data.bio || '');
          setEditImage(data.profileImage || null);
        }
      } catch (error) {
        console.error("Error refreshing profile:", error);
      }
    }
    setRefreshing(false);
  };

  useEffect(() => {
    let unsubscribeMemories: () => void = () => {};
    let unsubscribeReviewers: () => void = () => {};

    // 💡 Nilagyan ng (firebaseUser: any) para tanggal ang implicit 'any' error sa tsconfig mo
    const unsubscribeAuth = auth.onAuthStateChanged(async (firebaseUser: any) => {
      if (firebaseUser && firebaseUser.uid) {
        try {
          const docRef = doc(db, 'users', firebaseUser.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            const data = docSnap.data();
            setUserData(data);
            setEditName(data.name || '');
            setEditBio(data.bio || '');
            setEditImage(data.profileImage || null);
          } else {
            const defaultData = {
              name: firebaseUser.displayName || "Campus Student",
              email: firebaseUser.email || "",
              bio: "Welcome to your personal study hub!",
              profileImage: null
            };
            setUserData(defaultData);
            setEditName(defaultData.name);
            setEditBio(defaultData.bio);
          }
          setIsGuest(false);

          unsubscribeMemories = onSnapshot(
            query(collection(db, 'school_milestones'), where('userId', '==', firebaseUser.uid)), 
            (snapshot) => setMemoriesCount(snapshot.size)
          );
          
          unsubscribeReviewers = onSnapshot(
            query(collection(db, 'reviewers'), where('userId', '==', firebaseUser.uid)), 
            (snapshot) => setReviewersCount(snapshot.size)
          );
          
        } catch (e) { 
          console.error(e); 
          setIsGuest(true); 
        }
      } else {
        setIsGuest(true);
        setUserData(null);
      }
      setLoading(false);
    });

    return () => { 
      unsubscribeAuth(); 
      unsubscribeMemories(); 
      unsubscribeReviewers(); 
    };
  }, []);

  const handleLogout = async () => {
    await auth.signOut();
    router.replace('/guest/login');
  };

  const handlePickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required', 
          'We need access to your gallery to update your profile photo. Please enable it in your phone settings.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setEditImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to open image gallery.');
    }
  };

  const handleSaveChanges = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      Alert.alert('Error', 'No authenticated user found.');
      return;
    }
    
    setIsSaving(true);
    try {
      await setDoc(doc(db, 'users', currentUser.uid), { 
        name: editName, 
        bio: editBio, 
        profileImage: editImage 
      }, { merge: true });
      
      setUserData((prev: any) => ({ ...prev, name: editName, bio: editBio, profileImage: editImage }));
      setIsEditModalOpen(false);
    } catch (e) { 
      console.error(e); 
      Alert.alert('Error', 'Failed to save changes.');
    } finally { 
      setIsSaving(false); 
    }
  };

  const openStatsModal = (type: 'level' | 'streak' | 'logs') => {
    setSelectedStatType(type);
    setIsStatsModalOpen(true);
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.bg }]}>
        <ActivityIndicator size="small" color="#0284C7" />
      </View>
    );
  }

  if (isGuest) {
    return (
      <View style={[styles.container, { backgroundColor: theme.bg, justifyContent: 'center' }]}>
        <View style={styles.guestContainer}>
          <View style={styles.guestArtContainer}>
            <View style={styles.guestOuterRing}>
              <View style={styles.guestInnerRing}>
                <Ionicons name="person-circle-outline" size={54} color="#0284C7" />
              </View>
            </View>
            <View style={styles.guestBadge}>
              <Ionicons name="lock-closed" size={12} color="#FFFFFF" />
            </View>
          </View>

          <Text style={[styles.guestTitle, { color: theme.textMain }]}>Join CampusGram</Text>
          <Text style={[styles.guestDescription, { color: theme.textSub }]}>
            Create an account to track your study streaks, log core milestones, and customize your profile terminal.
          </Text>

          <TouchableOpacity 
            style={styles.guestPrimaryButton} 
            onPress={() => router.replace('/guest/login')}
            activeOpacity={0.8}
          >
            <Text style={styles.guestPrimaryButtonText}>Get Started</Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: theme.bg }]} 
      showsVerticalScrollIndicator={false} 
      contentContainerStyle={{ paddingBottom: 40 }}
      // 🔥 DITO NAKASALPAK ANG REFRESH PULL ACTION MO:
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0284C7" colors={["#0284C7"]} />
      }
    >
      <View style={styles.ultraHeaderRow}>
        <View>
          <Text style={styles.microSubtitle}>SCHOOLBUD</Text>
          <Text style={[styles.ultraTitle, { color: theme.textMain }]}>Profile</Text>
        </View>
        <TouchableOpacity style={styles.powerBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <View style={[styles.premiumBentoCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.bentoProfileRow}>
          <TouchableOpacity style={styles.sleekAvatarFrame} onPress={() => setIsEditModalOpen(true)}>
            {userData?.profileImage ? (
              <Image source={{ uri: userData.profileImage }} style={styles.fullImageFill} />
            ) : (
              <Text style={styles.avatarLetter}>{userData?.name?.charAt(0).toUpperCase()}</Text>
            )}
          </TouchableOpacity>
          <View style={styles.bentoNameColumn}>
            <Text style={[styles.profileMainName, { color: theme.textMain }]}>{userData?.name}</Text>
            <Text style={styles.profileSubEmail} numberOfLines={1}>{userData?.email}</Text>
          </View>
        </View>
        <View style={[styles.minimalBioPlate, { backgroundColor: theme.inputBg }]}>
          <Text style={[styles.bioTerminalText, { color: theme.textSub }]}>{userData?.bio || 'No campus bio configured yet.'}</Text>
        </View>
      </View>

      <Text style={styles.bentoSectionDivider}>STATS & ANALYTICS</Text>
      
      <View style={styles.statsContainer}>
        <TouchableOpacity 
          style={[styles.mainProgressCard, { backgroundColor: theme.card, borderColor: theme.border }]}
          activeOpacity={0.8}
          onPress={() => openStatsModal('level')}
        >
          <View style={styles.progressHeaderRow}>
            <View style={styles.labelBadge}>
              <Text style={styles.labelText}>LEVEL PROGRESSION</Text>
            </View>
            <Text style={[styles.levelMetricText, { color: theme.textMain }]}>Lvl {currentLevel}</Text>
          </View>
          
          <View style={[styles.progressBarBackground, { backgroundColor: isDarkMode ? '#334155' : '#E2E8F0' }]}>
            <View style={[styles.progressBarFill, { width: `${progressPercentage}%` }]} />
          </View>
          <View style={styles.progressFooterInfo}>
            <Text style={styles.progressSubtext}>Keep adding memories and completing reviews to rank up.</Text>
            <Ionicons name="information-circle-outline" size={14} color="#0284C7" />
          </View>
        </TouchableOpacity>

        <View style={styles.statsSplitGrid}>
          <TouchableOpacity 
            style={[styles.statSplitCard, { backgroundColor: theme.card, borderColor: theme.border }]}
            activeOpacity={0.8}
            onPress={() => openStatsModal('streak')}
          >
            <View style={[styles.statIconWrapper, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="flame" size={20} color="#D97706" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.statNumber, { color: theme.textMain }]}>{studyStreak}</Text>
              <Text style={styles.statLabel}>Day Streak</Text>
            </View>
            <Ionicons name="chevron-forward" size={12} color={theme.textSub} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.statSplitCard, { backgroundColor: theme.card, borderColor: theme.border }]}
            activeOpacity={0.8}
            onPress={() => openStatsModal('logs')}
          >
            <View style={[styles.statIconWrapper, { backgroundColor: '#E0E7FF' }]}>
              <Ionicons name="analytics" size={20} color="#4F46E5" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.statNumber, { color: theme.textMain }]}>{memoriesCount + reviewersCount}</Text>
              <Text style={styles.statLabel}>Total Logs</Text>
            </View>
            <Ionicons name="chevron-forward" size={12} color={theme.textSub} />
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.bentoSectionDivider}>PREFERENCES</Text>
      
      <View style={[styles.preferenceCardList, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={[styles.prefItemRow, { borderColor: theme.border }]}>
          <View style={styles.prefLeftBlock}>
            <View style={[styles.prefIconWrapper, { backgroundColor: '#3B82F615' }]}>
              <Ionicons name="moon" size={16} color="#3B82F6" />
            </View>
            <Text style={[styles.prefLabelText, { color: theme.textMain }]}>Dark Mode</Text>
          </View>
          <Switch value={isDarkMode} onValueChange={toggleTheme} trackColor={{ false: '#94A3B8', true: '#0284C7' }} thumbColor={Platform.OS === 'android' ? '#FFFFFF' : undefined} />
        </View>

        <TouchableOpacity style={styles.prefItemRow} onPress={() => setIsEditModalOpen(true)}>
          <View style={styles.prefLeftBlock}>
            <View style={[styles.prefIconWrapper, { backgroundColor: '#10B98115' }]}>
              <Ionicons name="create" size={16} color="#10B981" />
            </View>
            <Text style={[styles.prefLabelText, { color: theme.textMain }]}>Edit Profile Details</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={theme.textSub} style={{ marginRight: 4 }} />
        </TouchableOpacity>
      </View>

      {/* Edit Profile Modal */}
      <Modal visible={isEditModalOpen} animationType="slide" transparent={true}>
        <View style={styles.blurOverlay}>
          <View style={[styles.terminalModalWindow, { backgroundColor: theme.card }]}>
            <View style={styles.modalTopNav}>
              <Text style={[styles.modalTagLabel, { color: theme.textMain }]}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setIsEditModalOpen(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={20} color={theme.textMain} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.centerAvatarUploader} onPress={handlePickImage} activeOpacity={0.7}>
              <View style={styles.avatarUploaderCircle}>
                {editImage ? (
                  <Image source={{ uri: editImage }} style={styles.fullImageFill} />
                ) : (
                  <Ionicons name="camera-outline" size={24} color="#64748B" />
                )}
              </View>
              <Text style={styles.uploadHelperText}>Change Profile Photo</Text>
            </TouchableOpacity>

            <View style={styles.inputContainer}>
              <Text style={[styles.inputLabel, { color: theme.textSub }]}>DISPLAY NAME</Text>
              <TextInput style={[styles.modernConsoleTextInput, { backgroundColor: theme.inputBg, color: theme.textMain, borderColor: theme.border }]} value={editName} onChangeText={setEditName} placeholder="Your display name" placeholderTextColor="#94A3B8" />
            </View>
            
            <View style={styles.inputContainer}>
              <Text style={[styles.inputLabel, { color: theme.textSub }]}>BIO TAGLINE</Text>
              <TextInput style={[styles.modernConsoleTextInput, { backgroundColor: theme.inputBg, color: theme.textMain, borderColor: theme.border, height: 80, textAlignVertical: 'top', paddingTop: 12 }]} value={editBio} onChangeText={setEditBio} placeholder="Tell the campus about yourself..." placeholderTextColor="#94A3B8" multiline />
            </View>

            <TouchableOpacity style={styles.consoleActionBtn} onPress={handleSaveChanges} disabled={isSaving}>
              {isSaving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.actionBtnText}>Save Changes</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Stats Modal */}
      <Modal visible={isStatsModalOpen} animationType="fade" transparent={true} onRequestClose={() => setIsStatsModalOpen(false)}>
        <View style={styles.blurOverlayCentered}>
          <View style={[styles.analyticsPopupCard, { backgroundColor: theme.card }]}>
            
            {selectedStatType === 'level' && (
              <View style={styles.modalStatContent}>
                <View style={[styles.popupIconWrapper, { backgroundColor: '#0284C715' }]}>
                  <Ionicons name="school" size={32} color="#0284C7" />
                </View>
                <Text style={[styles.popupMainTitle, { color: theme.textMain }]}>Level {currentLevel} Standing</Text>
                <Text style={[styles.popupDescText, { color: theme.textSub }]}>
                  Your level is based on your consistency in the whole semester. You can get points in every activity you have accomplished!
                </Text>
                <View style={[styles.pointsTable, { backgroundColor: theme.inputBg }]}>
                  <View style={styles.pointsTableRow}><Text style={[styles.tableLabel, { color: theme.textMain }]}>Journal Milestones</Text><Text style={styles.tableValue}>+3 EXP for each</Text></View>
                  <View style={styles.pointsTableRow}><Text style={[styles.tableLabel, { color: theme.textMain }]}>Reviewer Review</Text><Text style={styles.tableValue}>+5 EXP for each</Text></View>
                  <View style={[styles.pointsTableRow, { borderBottomWidth: 0 }]}><Text style={[styles.tableLabel, { color: theme.textMain }]}>Current Milestone EXP</Text><Text style={[styles.tableValue, { fontWeight: '700', color: '#0284C7' }]}>{pointsInCurrentLevel} / 10 EXP</Text></View>
                </View>
              </View>
            )}

            {selectedStatType === 'streak' && (
              <View style={styles.modalStatContent}>
                <View style={[styles.popupIconWrapper, { backgroundColor: '#FEF3C7' }]}>
                  <Ionicons name="flame" size={32} color="#D97706" />
                </View>
                <Text style={[styles.popupMainTitle, { color: theme.textMain }]}>{studyStreak} Days Active Streak</Text>
                <Text style={[styles.popupDescText, { color: theme.textSub }]}>
                  Wow! You are {studyStreak} days streak. Keep the fire alive!
                </Text>
                <View style={[styles.streakTipBox, { backgroundColor: '#FEF3C740' }]}>
                  <Text style={{ color: '#D97706', fontSize: 13, fontWeight: '600', textAlign: 'center' }}>
                    💡 Tip: Come again tomorrow, so that the streak wont reset!
                  </Text>
                </View>
              </View>
            )}

            {selectedStatType === 'logs' && (
              <View style={styles.modalStatContent}>
                <View style={[styles.popupIconWrapper, { backgroundColor: '#E0E7FF' }]}>
                  <Ionicons name="folder-open" size={32} color="#4F46E5" />
                </View>
                <Text style={[styles.popupMainTitle, { color: theme.textMain }]}>Total Campus Logs Breakdown</Text>
                <Text style={[styles.popupDescText, { color: theme.textSub }]}>
                  This is the full count of the data you saved in your local cloud database profile.
                </Text>
                <View style={[styles.pointsTable, { backgroundColor: theme.inputBg }]}>
                  <View style={styles.pointsTableRow}><Text style={[styles.tableLabel, { color: theme.textMain }]}>📸 Campus Memories</Text><Text style={[styles.tableValue, { color: theme.textMain }]}>{memoriesCount} items</Text></View>
                  <View style={[styles.pointsTableRow, { borderBottomWidth: 0 }]}><Text style={[styles.tableLabel, { color: theme.textMain }]}>📚 Reviewers Created</Text><Text style={[styles.tableValue, { color: theme.textMain }]}>{reviewersCount} files</Text></View>
                </View>
              </View>
            )}

            <TouchableOpacity style={styles.closePopupBtn} onPress={() => setIsStatsModalOpen(false)}>
              <Text style={styles.closePopupBtnText}>OKAY, Noted!</Text>
            </TouchableOpacity>

          </View>
        </View>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  ultraHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 64 : 44, paddingBottom: 16 },
  microSubtitle: { fontSize: 10, fontWeight: '700', letterSpacing: 2, color: '#0284C7', marginBottom: 2 },
  ultraTitle: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  powerBtn: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#FEF2F2', justifyContent: 'center', alignItems: 'center' },
  premiumBentoCard: { marginHorizontal: 24, borderRadius: 24, padding: 20, borderWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.02, shadowRadius: 10, elevation: 2 },
  bentoProfileRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  sleekAvatarFrame: { width: 68, height: 68, borderRadius: 34, backgroundColor: '#0284C7', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  fullImageFill: { width: '100%', height: '100%', resizeMode: 'cover' },
  avatarLetter: { fontSize: 26, fontWeight: '700', color: '#fff' },
  bentoNameColumn: { gap: 2, flex: 1 },
  profileMainName: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
  profileSubEmail: { fontSize: 13, color: '#64748B' },
  minimalBioPlate: { marginTop: 16, padding: 14, borderRadius: 16 },
  bioTerminalText: { fontSize: 14, fontWeight: '400', lineHeight: 20 },
  bentoSectionDivider: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, color: '#64748B', marginHorizontal: 24, marginTop: 28, marginBottom: 14 },
  
  statsContainer: { marginHorizontal: 24, gap: 12 },
  mainProgressCard: { borderRadius: 24, borderWidth: 1, padding: 20 },
  progressHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  labelBadge: { backgroundColor: '#0284C715', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  labelText: { color: '#0284C7', fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  levelMetricText: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  progressBarBackground: { height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 10 },
  progressBarFill: { height: '100%', backgroundColor: '#0284C7', borderRadius: 4 },
  progressFooterInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressSubtext: { fontSize: 12, color: '#64748B', lineHeight: 16, flex: 0.95 },
  statsSplitGrid: { flexDirection: 'row', gap: 12 },
  statSplitCard: { flex: 1, borderRadius: 24, borderWidth: 1, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  statIconWrapper: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  statNumber: { fontSize: 20, fontWeight: '800', letterSpacing: -0.5 },
  statLabel: { fontSize: 12, color: '#64748B', fontWeight: '500', marginTop: 1 },
  
  preferenceCardList: { marginHorizontal: 24, borderRadius: 24, borderWidth: 1, paddingHorizontal: 16 },
  prefItemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 0.5 },
  prefLeftBlock: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  prefIconWrapper: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  prefLabelText: { fontSize: 14, fontWeight: '500' },
  
  blurOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.4)', justifyContent: 'flex-end' },
  blurOverlayCentered: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.4)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  terminalModalWindow: { borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: Platform.OS === 'ios' ? 40 : 24, gap: 18 },
  modalTopNav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTagLabel: { fontSize: 18, fontWeight: '700', letterSpacing: -0.3 },
  modalCloseBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(100,116,139,0.1)', justifyContent: 'center', alignItems: 'center' },
  centerAvatarUploader: { alignItems: 'center', marginVertical: 4, width: '100%' },
  avatarUploaderCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  uploadHelperText: { fontSize: 12, color: '#0284C7', fontWeight: '600', marginTop: 8 },
  inputContainer: { gap: 6 },
  inputLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  modernConsoleTextInput: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, fontSize: 14, fontWeight: '400' },
  consoleActionBtn: { backgroundColor: '#0284C7', paddingVertical: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  actionBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  
  analyticsPopupCard: { width: '100%', maxWidth: 340, borderRadius: 28, padding: 24, alignItems: 'center' },
  modalStatContent: { alignItems: 'center', width: '100%' },
  popupIconWrapper: { width: 64, height: 64, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  popupMainTitle: { fontSize: 18, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  popupDescText: { fontSize: 13, textAlign: 'center', lineHeight: 19, marginBottom: 16, paddingHorizontal: 4 },
  pointsTable: { width: '100%', borderRadius: 16, padding: 14, gap: 10 },
  pointsTableRow: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 0.5, borderColor: 'rgba(148, 163, 184, 0.2)', paddingBottom: 8 },
  tableLabel: { fontSize: 13, fontWeight: '500' },
  tableValue: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  streakTipBox: { width: '100%', padding: 12, borderRadius: 12, borderLeftWidth: 4, borderColor: '#D97706' },
  closePopupBtn: { backgroundColor: '#0284C7', width: '100%', paddingVertical: 12, borderRadius: 14, alignItems: 'center', marginTop: 20 },
  closePopupBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },

  guestContainer: { paddingHorizontal: 32, alignItems: 'center' },
  guestArtContainer: { width: 100, height: 100, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  guestOuterRing: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#0284C708', alignItems: 'center', justifyContent: 'center' },
  guestInnerRing: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#0284C712', alignItems: 'center', justifyContent: 'center' },
  guestBadge: { position: 'absolute', bottom: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: '#0284C7', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  guestTitle: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5, marginBottom: 10, textAlign: 'center' },
  guestDescription: { fontSize: 14, lineHeight: 22, textAlign: 'center', marginBottom: 32, paddingHorizontal: 12 },
  guestPrimaryButton: { flexDirection: 'row', backgroundColor: '#0284C7', paddingVertical: 14, paddingHorizontal: 28, borderRadius: 16, alignItems: 'center', gap: 8 },
  guestPrimaryButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});