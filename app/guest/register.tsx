import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { createUserWithEmailAndPassword } from 'firebase/auth'; // for login acc
import { doc, setDoc, serverTimestamp } from 'firebase/firestore'; // for the database
import { auth, db } from '@/src/services/firebase'; // my config
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function RegisterScreen() {
    const router = useRouter();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [course, setCourse] = useState('');
    const [block, setBlock] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleRegister = async () => {
        if (!name || !email || !password || !course || !block) {
            Alert.alert('Error', 'Please fill in all fields!');
            return;
        }
        try {
            setLoading(true);
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // Inalis ang role: 'student' para sa purong personal app experience
            await setDoc(doc(db, 'users', user.uid), {
                uid: user.uid,
                name: name.trim(),
                email: email.trim(),
                course: course.trim(),
                block: block.trim(),
                bio: "Welcome to your personal AI study hub!", // Default personal bio
                createdAt: serverTimestamp(), // Mas mainam gamitin ang server-side timestamp ng Firebase
            });
            
            await auth.signOut();

            Alert.alert(
                'Success', 
                'Account created! Please log in to continue.',
                [
                    { 
                        text: 'OK', 
                        onPress: () => router.replace('/(tabs)') 
                    }
                ]
            );
            
        } catch (error: any) {
            let errorMessage = error.message;
            if (error.code === 'auth/email-already-in-use') {
                errorMessage = 'That email address is already in use!';
            }
            Alert.alert('Registration Failed', errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return (
        <LinearGradient colors={['#1877F2', '#00D4FF']} style={styles.container}>
            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
                style={{ flex: 1 }}
            >
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    <View style={styles.header}>
                        <Text style={styles.appName}>Create Account</Text>
                        <Text style={styles.tagline}>Join your personal academic space!</Text>
                    </View>

                    <View style={styles.glassCard}>
                        <View style={styles.inputGroup}>
                            <Ionicons name="person-outline" size={20} color="#636E72" style={styles.icon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Full Name"
                                placeholderTextColor="#999"
                                value={name}
                                onChangeText={setName}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Ionicons name="mail-outline" size={20} color="#636E72" style={styles.icon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Email Address"
                                placeholderTextColor="#999"
                                value={email}
                                onChangeText={setEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Ionicons name="lock-closed-outline" size={20} color="#636E72" style={styles.icon} />
                            <TextInput
                                style={[styles.input, { flex: 1 }]}
                                placeholder="Password"
                                placeholderTextColor="#999"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry={!showPassword}
                            />
                            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                                <Ionicons
                                    name={showPassword ? 'eye-off' : 'eye'}
                                    size={20}
                                    color="#9CA3AF"
                                />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.inputGroup}>
                            <Ionicons name="school-outline" size={20} color="#636E72" style={styles.icon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Course (e.g. BSCS)"
                                placeholderTextColor="#999"
                                value={course}
                                onChangeText={setCourse}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Ionicons name="grid-outline" size={20} color="#636E72" style={styles.icon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Block (e.g. 2-A)"
                                placeholderTextColor="#999"
                                value={block}
                                onChangeText={setBlock}
                            />
                        </View>

                        <TouchableOpacity
                            style={styles.btnPrimary}
                            onPress={handleRegister}
                            disabled={loading}
                        >
                            <LinearGradient 
                                colors={['#1877F2', '#0052D4']} 
                                start={{x: 0, y: 0}} 
                                end={{x: 1, y: 0}} 
                                style={styles.btnGradient}
                            >
                                <Text style={styles.btnText}>
                                    {loading ? 'Processing...' : 'Register Now'}
                                </Text>
                            </LinearGradient>
                        </TouchableOpacity>

                        <TouchableOpacity onPress={() => router.push('../guest/login')}>
                            <Text style={styles.linkText}>
                                Already have an account? <Text style={styles.link}>Login</Text>
                            </Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 40,
        paddingHorizontal: 20,
    },
    header: {
        marginTop: 80,
        marginBottom: 30,
        alignItems: 'center',
    },
    appName: {
        fontWeight: '900',
        fontSize: 32,
        color: '#fff',
        letterSpacing: 1,
    },
    tagline: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.8)',
        marginTop: 5,
    },
    glassCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        borderRadius: 30,
        padding: 25,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
    },
    inputGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 15,
        marginBottom: 15,
        paddingHorizontal: 15,
        height: 60,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    icon: {
        marginRight: 10,
    },
    input: {
        flex: 1,
        fontSize: 15,
        color: '#2D3436',
    },
    btnPrimary: {
        marginTop: 10,
        borderRadius: 15,
        overflow: 'hidden',
        shadowColor: '#1877F2',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    btnGradient: {
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    btnText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
        letterSpacing: 0.5,
    },
    linkText: {
        textAlign: 'center',
        fontSize: 14,
        color: '#636E72',
        marginTop: 20,
    },
    link: {
        color: '#1877F2',
        fontWeight: '700',
    },
});