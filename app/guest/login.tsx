import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/src/services/firebase';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function LoginScreen() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert('Error', 'Please fill in all fields!');
            return;
        }
        try {
            setLoading(true);
            await signInWithEmailAndPassword(auth, email, password);
            router.replace('/(tabs)');
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <LinearGradient colors={['#1877F2', '#00D4FF']} style={styles.container}>
            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
                style={styles.innerContainer}
            >
                <View style={styles.header}>
                    <Text style={styles.appName}>CampusGram</Text>
                    <Text style={styles.tagline}>Your Campus Life, Organized.</Text>
                </View>

                <View style={styles.glassCard}>
                
                    <View style={styles.inputGroup}>
                        <Ionicons name="mail-outline" size={20} color="#636E72" style={styles.icon} />
                        <TextInput
                            style={styles.input}
                            placeholder="Email address"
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

                    <TouchableOpacity
                        style={styles.btnPrimary}
                        onPress={handleLogin}
                        disabled={loading}
                    >
                        <LinearGradient 
                            colors={['#1877F2', '#0052D4']} 
                            start={{x: 0, y: 0}} 
                            end={{x: 1, y: 0}} 
                            style={styles.btnGradient}
                        >
                            <Text style={styles.btnText}>
                                {loading ? 'Authenticating...' : 'Login'}
                            </Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.btnGuest}
                        onPress={() => router.replace('/(tabs)')}
                    >
                        <Text style={styles.btnGuestText}>Continue as Guest 👀</Text>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => router.push('/guest/register')}>
                        <Text style={styles.linkText}>
                            Dont have an account? <Text style={styles.link}>Register</Text>
                        </Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    innerContainer: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 24,
    },
    header: {
        alignItems: 'center',
        marginBottom: 40,
    },
    appName: {
        fontWeight: '900',
        fontSize: 36,
        color: '#fff',
        letterSpacing: 1,
        textShadowColor: 'rgba(0, 0, 0, 0.1)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
    },
    tagline: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.85)',
        marginTop: 5,
    },
    glassCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.92)',
        borderRadius: 30,
        padding: 25,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 10,
    },
    inputGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 15,
        marginBottom: 16,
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
    btnGuest: {
        marginTop: 15,
        paddingVertical: 14,
        borderRadius: 15,
        borderWidth: 1.5,
        borderColor: '#E0E0E0',
        alignItems: 'center',
        backgroundColor: 'transparent',
    },
    btnGuestText: {
        color: '#1877F2',
        fontWeight: '700',
        fontSize: 14,
    },
    linkText: {
        textAlign: 'center',
        fontSize: 14,
        color: '#636E72',
        marginTop: 25,
    },
    link: {
        color: '#1877F2',
        fontWeight: '800',
    },
});