import { View, Text, StyleSheet, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, Alert, ActivityIndicator, Image } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '@/src/services/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import * as ImagePicker from 'expo-image-picker';

export default function PostModal() {
  const router = useRouter();
  const [content, setContent] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handlePickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert("Permission Required", "App needs gallery access to pick a photo.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false, 
        quality: 1, 
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Could not select an image.");
    }
  };

  const handlePost = async () => {
    if (!content.trim() && !selectedImage) {
      Alert.alert('Empty Post', 'Magsulat muna o pumili ng litrato bago i-save!');
      return;
    }

    try {
      setLoading(true);
      const user = auth.currentUser;
      if (user) {
        await addDoc(collection(db, 'campus_posts'), {
          userId: user.uid,
          text: content.trim(),
          content: content.trim(),
          image: selectedImage || null,
          createdAt: serverTimestamp(),
          likes: 0,
          likedBy: []
        });
        router.back();
      }
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Text style={styles.closeBtnText}>Cancel</Text>
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>New Memory</Text>
        
        <TouchableOpacity 
          style={[styles.postBtn, (!content.trim() && !selectedImage) && styles.postBtnDisabled]} 
          onPress={handlePost}
          disabled={loading || (!content.trim() && !selectedImage)}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.postBtnText}>Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
        style={styles.composer}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.inputWrapper}>
          <TextInput
            multiline
            placeholder="Anong kwento o alaala sa school ang gusto mong itala ngayon?"
            placeholderTextColor="#94A3B8"
            style={styles.input}
            value={content}
            onChangeText={setContent}
            autoFocus
            maxLength={500}
          />
          
          {selectedImage && (
            <View style={styles.imagePreviewContainer}>
              <Image source={{ uri: selectedImage }} style={styles.previewImage} />
              <TouchableOpacity style={styles.removeImageBtn} onPress={() => setSelectedImage(null)}>
                <Ionicons name="close-circle" size={24} color="#EF4444" />
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.toolbar}>
          <TouchableOpacity style={styles.toolBtn} onPress={handlePickImage}>
            <Ionicons name="image-outline" size={20} color="#3B82F6" />
            <Text style={styles.toolText}>Photo</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.toolBtn}>
            <Ionicons name="location-outline" size={20} color="#EF4444" />
            <Text style={styles.toolText}>Location</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 15 : 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  closeBtn: {
    paddingVertical: 6,
  },
  closeBtnText: {
    fontSize: 15,
    color: '#64748B',
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    letterSpacing: -0.3,
  },
  postBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    minWidth: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postBtnDisabled: {
    backgroundColor: '#E2E8F0',
  },
  postBtnText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  composer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  inputWrapper: {
    flex: 1,
  },
  input: {
    fontSize: 17,
    color: '#1E293B',
    textAlignVertical: 'top',
    maxHeight: 120,
    lineHeight: 24,
    marginBottom: 10,
  },
  imagePreviewContainer: {
    flex: 1,
    width: '100%',
    minHeight: 250,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F1F5F9',
    marginBottom: 10,
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain', 
  },
  removeImageBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#ffffff',
    borderRadius: 12,
  },
  toolbar: {
    flexDirection: 'row',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 12,
    backgroundColor: '#ffffff',
  },
  toolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  toolText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
});