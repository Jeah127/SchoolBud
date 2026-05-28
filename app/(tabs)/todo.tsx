import { View, Text, StyleSheet, TouchableOpacity, FlatList, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator, Modal } from 'react-native';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '@/src/services/firebase';
import { collection, addDoc, query, where, onSnapshot, updateDoc, doc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { useAppTheme } from '@/src/services/context/ThemeContext';

export default function TodoScreen() {
    const { theme } = useAppTheme();
    const [task, setTask] = useState('');
    const [todos, setTodos] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Custom Alert States
    const [alertVisible, setAlertVisible] = useState(false);
    const [alertConfig, setAlertConfig] = useState<{
        title: string;
        message: string;
        type: 'info' | 'danger';
        showCancel?: boolean;
        onConfirm: () => void;
    }>({ title: '', message: '', type: 'info', onConfirm: () => {} });

    useEffect(() => {
        const user = auth.currentUser;
        if (!user) {
            setLoading(false);
            return;
        }

        const q = query(
            collection(db, 'todos'),
            where('userId', '==', user.uid)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const items: any[] = [];
            snapshot.forEach((doc) => {
                items.push({ id: doc.id, ...doc.data() });
            });
            items.sort((a, b) => a.completed - b.completed);
            setTodos(items);
            setLoading(false);
        }, (error) => {
            console.log("Firestore Todo Error:", error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const showCustomAlert = (title: string, message: string, type: 'info' | 'danger', onConfirm: () => void, showCancel = false) => {
        setAlertConfig({ title, message, type, showCancel, onConfirm });
        setAlertVisible(true);
    };

    const addTask = async () => {
        if (task.trim().length === 0) return;
        
        const user = auth.currentUser;
        if (!user) {
            showCustomAlert(
                "Access Denied", 
                "Please log in first to save your tasks.", 
                "info", 
                () => {}
            );
            return;
        }
        
        try {
            await addDoc(collection(db, 'todos'), {
                userId: user.uid,
                text: task.trim(),
                completed: false,
                createdAt: serverTimestamp(),
            });
            setTask('');
        } catch (e) {
            console.error("Error adding todo document: ", e);
            showCustomAlert(
                "Something went wrong", 
                "Could not save your task at this moment.", 
                "danger", 
                () => {}
            );
        }
    };

    const toggleTodo = async (id: string, completed: boolean) => {
        try {
            await updateDoc(doc(db, 'todos', id), { completed: !completed });
        } catch (e) {
            console.error("Error updating todo document: ", e);
        }
    };

    const deleteTodo = (id: string) => {
        showCustomAlert(
            "Delete Task",
            "Are you sure you want to remove this study task?",
            "danger",
            async () => {
                await deleteDoc(doc(db, 'todos', id));
            },
            true 
        );
    };

    const completedCount = todos.filter(t => t.completed).length;
    const progressPercent = todos.length > 0 ? (completedCount / todos.length) * 100 : 0;

    return (
        <View style={[styles.container, { backgroundColor: theme.bg }]}>
            {/* Custom Aesthetic Alert Modal */}
            <Modal
                visible={alertVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setAlertVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContainer, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <View style={[
                            styles.alertIconWrapper, 
                            { backgroundColor: alertConfig.type === 'danger' ? '#FEF2F2' : '#F0F9FF' }
                        ]}>
                            <Ionicons 
                                name={alertConfig.type === 'danger' ? "trash" : "information-circle"} 
                                size={28} 
                                color={alertConfig.type === 'danger' ? "#EF4444" : "#0284C7"} 
                            />
                        </View>
                        
                        <Text style={[styles.modalTitle, { color: theme.textMain }]}>{alertConfig.title}</Text>
                        <Text style={[styles.modalMessage, { color: theme.textSub }]}>{alertConfig.message}</Text>
                        
                        <View style={styles.modalActionRow}>
                            {alertConfig.showCancel && (
                                <TouchableOpacity 
                                    style={[styles.modalBtn, styles.modalBtnCancel, { backgroundColor: theme.inputBg }]}
                                    onPress={() => setAlertVisible(false)}
                                >
                                    <Text style={[styles.modalBtnTextCancel, { color: theme.textSub }]}>Cancel</Text>
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity 
                                style={[
                                    styles.modalBtn, 
                                    { backgroundColor: alertConfig.type === 'danger' ? '#EF4444' : '#0284C7' }
                                ]}
                                onPress={() => {
                                    alertConfig.onConfirm();
                                    setAlertVisible(false);
                                }}
                            >
                                <Text style={styles.modalBtnTextConfirm}>
                                    {alertConfig.type === 'danger' ? 'Delete' : 'Okay'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Header section */}
            <View style={[styles.modernHeader, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.headerInfoContainer}>
                    <Text style={[styles.headerSubtitle, { color: '#0284C7' }]}>Manage your tasks</Text>
                    <Text style={[styles.headerTitle, { color: theme.textMain }]}>Study Planner</Text>
                </View>
                
                <View style={[styles.badge, { backgroundColor: '#0284C715' }]}>
                    <Text style={[styles.badgeText, { color: '#0284C7' }]}>
                        {todos.length > 0 ? `${completedCount}/${todos.length}` : '0/0'}
                    </Text>
                </View>
            </View>

            <View style={[styles.progressBarBg, { backgroundColor: theme.inputBg }]}>
                <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
            </View>

            {/* 🔥 FIXED KEYBOARD WRAPPER FOR NEW ARCHITECTURE */}
            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
                keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
                style={{ flex: 1 }}
            >
                {loading ? (
                    <View style={styles.centerContainer}>
                        <ActivityIndicator size="small" color="#0284C7" />
                    </View>
                ) : todos.length === 0 ? (
                    <View style={styles.centerContainer}>
                        <View style={[styles.emptyIconContainer, { backgroundColor: theme.inputBg }]}>
                            <Ionicons name="receipt-outline" size={32} color="#0284C7" />
                        </View>
                        <Text style={[styles.emptyTitle, { color: theme.textMain }]}>No tasks listed</Text>
                        <Text style={[styles.emptySub, { color: theme.textSub }]}>Add assignments, readings, or review topics to kickstart your day.</Text>
                    </View>
                ) : (
                    <FlatList
                        data={todos}
                        keyExtractor={(item) => item.id}
                        contentContainerStyle={styles.listContent}
                        showsVerticalScrollIndicator={false}
                        renderItem={({ item }) => (
                            <View style={[
                                styles.todoCard, 
                                { backgroundColor: theme.card, borderColor: theme.border },
                                item.completed && styles.todoCardCompleted
                            ]}>
                                <TouchableOpacity 
                                    style={[
                                        styles.checkbox, 
                                        item.completed && styles.checkboxChecked, 
                                        { borderColor: item.completed ? '#10B981' : theme.textSub }
                                    ]} 
                                    onPress={() => toggleTodo(item.id, item.completed)}
                                    activeOpacity={0.7}
                                >
                                    {item.completed && <Ionicons name="checkmark" size={14} color="#fff" />}
                                </TouchableOpacity>
                                
                                <Text style={[styles.todoText, { color: theme.textMain }, item.completed && styles.todoTextCompleted]}>
                                    {item.text}
                                </Text>

                                <TouchableOpacity 
                                    style={[styles.deleteBtn, { backgroundColor: item.completed ? theme.inputBg : '#FEF2F2' }]} 
                                    onPress={() => deleteTodo(item.id)}
                                    activeOpacity={0.6}
                                >
                                    <Ionicons 
                                        name="trash-outline" 
                                        size={15} 
                                        color={item.completed ? theme.textSub : "#EF4444"} 
                                    />
                                </TouchableOpacity>
                            </View>
                        )}
                    />
                )}

                <View style={[styles.inputWrapper, { backgroundColor: theme.bg }]}>
                    <View style={[styles.inputContainer, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <TextInput
                            style={[styles.input, { color: theme.textMain }]}
                            placeholder="Add a new study task..."
                            placeholderTextColor="#94A3B8"
                            value={task}
                            onChangeText={setTask}
                        />
                        <TouchableOpacity style={styles.addBtn} onPress={addTask} activeOpacity={0.8}>
                            <Ionicons name="arrow-up" size={18} color="#fff" />
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    modernHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: Platform.OS === 'ios' ? 64 : 44,
        paddingBottom: 20,
    },
    headerInfoContainer: { flex: 1 },
    headerSubtitle: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 2 },
    headerTitle: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
    badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    badgeText: { fontSize: 12, fontWeight: '700' },
    progressBarBg: { height: 6, width: '100%', overflow: 'hidden' },
    progressBarFill: { height: '100%', backgroundColor: '#10B981', borderRadius: 3 },
    listContent: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 20 },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
    emptyIconContainer: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    emptyTitle: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
    emptySub: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
    todoCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 20,
        marginBottom: 12,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.02,
        shadowRadius: 10,
        elevation: 2,
    },
    todoCardCompleted: { opacity: 0.5, elevation: 0, shadowOpacity: 0 },
    checkbox: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
    checkboxChecked: { backgroundColor: '#10B981', borderColor: '#10B981' },
    todoText: { flex: 1, fontSize: 15, fontWeight: '500', lineHeight: 22 },
    todoTextCompleted: { textDecorationLine: 'line-through' },
    deleteBtn: { padding: 8, borderRadius: 10 },
    inputWrapper: { paddingHorizontal: 24, paddingBottom: Platform.OS === 'ios' ? 34 : 20, paddingTop: 10 },
    inputContainer: {
        flexDirection: 'row',
        borderRadius: 24,
        padding: 6,
        alignItems: 'center',
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04,
        shadowRadius: 12,
        elevation: 3,
    },
    input: { flex: 1, paddingHorizontal: 14, fontSize: 15, height: 46 },
    addBtn: {
        backgroundColor: '#0284C7', width: 42, height: 42, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
        shadowColor: '#0284C7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 6,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
    },
    modalContainer: {
        width: '100%',
        maxWidth: 320,
        borderRadius: 28,
        padding: 24,
        alignItems: 'center',
        borderWidth: 1,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
    },
    alertIconWrapper: {
        width: 56,
        height: 56,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 8,
        textAlign: 'center',
    },
    modalMessage: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 24,
        paddingHorizontal: 4,
    },
    modalActionRow: {
        flexDirection: 'row',
        width: '100%',
        gap: 12,
    },
    modalBtn: {
        flex: 1,
        height: 46,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalBtnCancel: {
        borderWidth: 0,
    },
    modalBtnTextConfirm: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
    },
    modalBtnTextCancel: {
        fontSize: 14,
        fontWeight: '600',
    },
});