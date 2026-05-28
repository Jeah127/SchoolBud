import { View, Text, StyleSheet, TouchableOpacity, ScrollView, FlatList, Modal, Platform, TextInput, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Calendar } from 'react-native-calendars';
import { auth, db } from '@/src/services/firebase';
import { collection, addDoc, query, where, onSnapshot, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function ScheduleScreen() {
  const theme = {
    bg: '#f1f5f9',
    card: '#ffffff',
    border: '#cbd5e1',
    textMain: '#334155',
    textSub: '#64748b'
  };

  const [selectedDay, setSelectedDay] = useState('Mon');
  const [scheduleList, setScheduleList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [optionsModalVisible, setOptionsModalVisible] = useState(false);
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [addModalVisible, setAddModalVisible] = useState(false);

  const [selectedClass, setSelectedClass] = useState<any>(null);

  const [subject, setSubject] = useState('');
  const [time, setTime] = useState('');
  const [room, setRoom] = useState('');
  const [prof, setProf] = useState('');
  const [issubmitting, setIsSubmitting] = useState(false);

  const [customAlertVisible, setCustomAlertVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{
    title: string;
    message: string;
    type: 'success' | 'warning' | 'error' | 'info' | 'danger';
    showConfirm?: boolean;
    onConfirm?: () => void;
  }>({ title: '', message: '', type: 'info' });

  const showAlert = (title: string, message: string, type: 'success' | 'warning' | 'error' | 'info' | 'danger', showConfirm = false, onConfirm?: () => void) => {
    setAlertConfig({ title, message, type, showConfirm, onConfirm });
    setCustomAlertVisible(true);
  };

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'schedules'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: any[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() });
      });
      setScheduleList(items);
      setLoading(false);
    }, (error) => {
      console.error(error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAddSchedule = async () => {
    if (!subject.trim() || !time.trim() || !room.trim() || !prof.trim()) {
      showAlert('Missing Fields', 'Please fill in all fields.', 'error');
      return;
    }

    const user = auth.currentUser;
    if (!user) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'schedules'), {
        userId: user.uid,
        day: selectedDay,
        subject: subject.trim(),
        time: time.trim(),
        room: room.trim(),
        prof: prof.trim(),
        createdAt: serverTimestamp()
      });

      setSubject('');
      setTime('');
      setRoom('');
      setProf('');
      setAddModalVisible(false);
      
      setTimeout(() => {
        showAlert('Success', 'Schedule added successfully.', 'success');
      }, 400);

    } catch (error) {
      console.error(error);
      showAlert('Error', 'Failed to save schedule.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    setOptionsModalVisible(false);
    
    setTimeout(() => {
      showAlert(
        'Delete Schedule', 
        'Are you sure you want to delete this schedule?', 
        'danger',
        true,
        async () => {
          try {
            await deleteDoc(doc(db, 'schedules', id));
          } catch (error) {
            console.error(error);
          }
        }
      );
    }, 300);
  };

  const openClassOptions = (item: any) => {
    setSelectedClass(item);
    setOptionsModalVisible(true);
  };

  const handleViewCalendar = () => {
    setOptionsModalVisible(false);
    setCalendarVisible(true);
  };

  const filteredSchedule = scheduleList.filter(item => item.day === selectedDay);

  const renderScheduleItem = ({ item }: any) => {
    return (
      <View style={styles.timelineRow}>
        <View style={styles.timeColumn}>
          <Text style={[styles.timeText, { color: theme.textMain }]}>{item.time}</Text>
        </View>

        <View style={styles.trackerColumn}>
          <View style={[styles.trackerNode, { backgroundColor: '#38bdf8' }]} />
          <View style={[styles.trackerLine, { backgroundColor: theme.border }]} />
        </View>

        <View style={[styles.classCard, { backgroundColor: theme.card }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.subjectText, { color: theme.textMain }]}>{item.subject}</Text>
            <TouchableOpacity onPress={() => openClassOptions(item)}>
              <Ionicons name="ellipsis-vertical" size={18} color={theme.textSub} />
            </TouchableOpacity>
          </View>
          <Text style={[styles.profText, { color: theme.textSub }]}>{item.prof}</Text>
          <View style={styles.roomBadge}>
            <Ionicons name="location-outline" size={14} color={theme.textSub} />
            <Text style={[styles.roomText, { color: theme.textSub }]}>{item.room}</Text>
          </View>
        </View>
      </View>
    );
  };

  const getAlertIconConfig = () => {
    switch (alertConfig.type) {
      case 'success': return { name: 'checkmark-circle', color: '#10B981' };
      case 'warning': return { name: 'warning', color: '#F59E0B' };
      case 'error': return { name: 'alert-circle', color: '#EF4444' };
      case 'danger': return { name: 'trash-bin', color: '#EF4444' };
      default: return { name: 'information-circle', color: '#0284C7' };
    }
  };

  const alertIcon = getAlertIconConfig();

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Text style={[styles.headerTitle, { color: theme.textMain }]}>My Schedule</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setAddModalVisible(true)}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={[styles.dayPickerContainer, { backgroundColor: theme.card }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayPicker}>
          {DAYS.map((day) => {
            const isActive = selectedDay === day;
            return (
              <TouchableOpacity 
                key={day} 
                style={[styles.dayTab, isActive && styles.dayTabActive]}
                onPress={() => setSelectedDay(day)}
              >
                <Text style={[styles.dayTabText, { color: theme.textSub }, isActive && styles.dayTabTextActive]}>
                  {day}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.loadingWrapper}>
          <ActivityIndicator size="large" color="#0ea5e9" />
        </View>
      ) : (
        <FlatList
          data={filteredSchedule}
          keyExtractor={(item) => item.id}
          renderItem={renderScheduleItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={[styles.emptyText, { color: theme.textSub }]}>No classes scheduled for today.</Text>
            </View>
          }
        />
      )}

      {/* Add Class Modal */}
      <Modal animationType="slide" transparent={true} visible={addModalVisible} onRequestClose={() => setAddModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.formContainer, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.textMain }]}>Add Class ({selectedDay})</Text>
              <TouchableOpacity onPress={() => setAddModalVisible(false)}>
                <Ionicons name="close" size={24} color={theme.textSub} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.inputWrapper}>
                <Ionicons name="book-outline" size={20} color={theme.textSub} style={styles.inputIcon} />
                <TextInput style={[styles.input, { color: theme.textMain }]} placeholder="Subject" placeholderTextColor="#94a3b8" value={subject} onChangeText={setSubject} />
              </View>

              <View style={styles.inputWrapper}>
                <Ionicons name="time-outline" size={20} color={theme.textSub} style={styles.inputIcon} />
                <TextInput style={[styles.input, { color: theme.textMain }]} placeholder="Time (e.g. 7:30 AM - 9:00 AM)" placeholderTextColor="#94a3b8" value={time} onChangeText={setTime} />
              </View>

              <View style={styles.inputWrapper}>
                <Ionicons name="location-outline" size={20} color={theme.textSub} style={styles.inputIcon} />
                <TextInput style={[styles.input, { color: theme.textMain }]} placeholder="Room" placeholderTextColor="#94a3b8" value={room} onChangeText={setRoom} />
              </View>

              <View style={styles.inputWrapper}>
                <Ionicons name="person-outline" size={20} color={theme.textSub} style={styles.inputIcon} />
                <TextInput style={[styles.input, { color: theme.textMain }]} placeholder="Professor" placeholderTextColor="#94a3b8" value={prof} onChangeText={setProf} />
              </View>

              <TouchableOpacity style={styles.submitBtn} onPress={handleAddSchedule} disabled={issubmitting}>
                {issubmitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Save</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Options Bottom Sheet */}
      <Modal animationType="slide" transparent={true} visible={optionsModalVisible} onRequestClose={() => setOptionsModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.dismissArea} onPress={() => setOptionsModalVisible(false)} />
          <View style={[styles.bottomSheet, { backgroundColor: theme.card }]}>
            <Text style={[styles.sheetTitle, { color: theme.textMain }]}>{selectedClass?.subject}</Text>
            
            <TouchableOpacity style={styles.optionBtn} onPress={handleViewCalendar}>
              <Ionicons name="calendar-outline" size={20} color={theme.textMain} style={{ marginRight: 12 }} />
              <Text style={[styles.optionText, { color: theme.textMain }]}>View Calendar</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.optionBtn} onPress={() => handleDeleteSchedule(selectedClass?.id)}>
              <Ionicons name="trash-outline" size={20} color="#ef4444" style={{ marginRight: 12 }} />
              <Text style={[styles.optionText, { color: '#ef4444' }]}>Delete Schedule</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.closeSheetBtn} onPress={() => setOptionsModalVisible(false)}>
              <Text style={{ color: theme.textSub, fontWeight: '600' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Calendar Modal */}
      <Modal animationType="fade" transparent={true} visible={calendarVisible} onRequestClose={() => setCalendarVisible(false)}>
        <View style={styles.calendarOverlay}>
          <View style={[styles.calendarContainer, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.textMain }]}>Calendar</Text>
              <TouchableOpacity onPress={() => setCalendarVisible(false)}>
                <Ionicons name="close" size={24} color={theme.textSub} />
              </TouchableOpacity>
            </View>
            <Calendar
              theme={{
                calendarBackground: theme.card,
                textSectionTitleColor: theme.textSub,
                selectedDayBackgroundColor: '#0ea5e9',
                selectedDayTextColor: '#ffffff',
                todayTextColor: '#0ea5e9',
                dayTextColor: theme.textMain,
                monthTextColor: theme.textMain,
              }}
              onDayPress={(day: any) => showAlert('Selected Date', day.dateString, 'info')}
            />
          </View>
        </View>
      </Modal>

      {/* Custom Alert Window */}
      <Modal animationType="fade" transparent={true} visible={customAlertVisible} onRequestClose={() => setCustomAlertVisible(false)}>
        <View style={styles.alertOverlay}>
          <View style={[styles.alertWindow, { backgroundColor: theme.card }]}>
            <Ionicons name={alertIcon.name as any} size={40} color={alertIcon.color} style={{ marginBottom: 12 }} />
            <Text style={[styles.alertTitle, { color: theme.textMain }]}>{alertConfig.title}</Text>
            <Text style={[styles.alertMessage, { color: theme.textSub }]}>{alertConfig.message}</Text>
            
            {alertConfig.showConfirm ? (
              <View style={styles.alertActions}>
                <TouchableOpacity style={styles.alertCancel} onPress={() => setCustomAlertVisible(false)}>
                  <Text style={{ color: theme.textSub }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.alertConfirm, { backgroundColor: alertConfig.type === 'danger' ? '#ef4444' : '#0ea5e9' }]} onPress={() => { setCustomAlertVisible(false); if (alertConfig.onConfirm) alertConfig.onConfirm(); }}>
                  <Text style={{ color: '#fff', fontWeight: '600' }}>Confirm</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.alertOk} onPress={() => setCustomAlertVisible(false)}>
                <Text style={{ color: '#fff', fontWeight: '600' }}>OK</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 60 : 20, paddingBottom: 15 },
  headerTitle: { fontSize: 24, fontWeight: 'bold' },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#0ea5e9', alignItems: 'center', justifyContent: 'center' },
  dayPickerContainer: { paddingBottom: 10 },
  dayPicker: { paddingHorizontal: 15, gap: 10 },
  dayTab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#f1f5f9' },
  dayTabActive: { backgroundColor: '#0ea5e9' },
  dayTabText: { fontSize: 14, fontWeight: '600' },
  dayTabTextActive: { color: '#fff' },
  listContent: { padding: 20 },
  loadingWrapper: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  timelineRow: { flexDirection: 'row', marginBottom: 15 },
  timeColumn: { width: 80, justifyContent: 'flex-start', paddingTop: 4 },
  timeText: { fontSize: 12, fontWeight: '600', textAlign: 'right', paddingRight: 10 },
  trackerColumn: { alignItems: 'center', width: 20 },
  trackerNode: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
  trackerLine: { width: 2, flex: 1, marginTop: 4, minHeight: 60 },
  classCard: { flex: 1, borderRadius: 12, padding: 15, marginLeft: 10, borderWidth: 1, borderColor: '#e2e8f0' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  subjectText: { fontSize: 16, fontWeight: 'bold' },
  profText: { fontSize: 13, marginBottom: 8 },
  roomBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  roomText: { fontSize: 12 },
  emptyState: { alignItems: 'center', marginTop: 40 },
  emptyText: { fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  dismissArea: { flex: 1 },
  formContainer: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold' },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', marginBottom: 15, paddingBottom: 5 },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, paddingVertical: 5 },
  submitBtn: { backgroundColor: '#0ea5e9', padding: 12, borderRadius: 10, alignItems: 'center', marginTop: 10, height: 45, justifyContent: 'center' },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  bottomSheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  sheetTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  optionBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  optionText: { fontSize: 15 },
  closeSheetBtn: { alignItems: 'center', marginTop: 15, paddingVertical: 10 },
  calendarOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  calendarContainer: { width: '100%', borderRadius: 15, padding: 15 },
  alertOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  alertWindow: { width: '80%', borderRadius: 15, padding: 20, alignItems: 'center' },
  alertTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 5 },
  alertMessage: { fontSize: 14, textAlign: 'center', marginBottom: 20 },
  alertOk: { backgroundColor: '#0ea5e9', paddingHorizontal: 30, paddingVertical: 10, borderRadius: 8 },
  alertActions: { flexDirection: 'row', gap: 10, width: '100%' },
  alertCancel: { flex: 1, alignItems: 'center', paddingVertical: 10, borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8 },
  alertConfirm: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 8 }
});