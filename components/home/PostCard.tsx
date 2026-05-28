import { View, Text, StyleSheet, Image, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PostCardProps {
  item: any;
  userRole: string;
  currentUser: any;
  onLike: (id: string, isLiked: boolean) => void;
  onDelete: (id: string) => void;
}

export function PostCard({ item, currentUser, onLike, onDelete }: PostCardProps) {
  const isLiked = item.likedBy?.includes(currentUser?.uid) || false;
  const isOwner = item.userId === currentUser?.uid;

  const dateFormatted = item.createdAt?.toDate 
    ? item.createdAt.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Just now';

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <View style={styles.avatarPlaceholder}>
            <Ionicons name="person" size={16} color="#64748B" />
          </View>
          <View>
            <Text style={styles.username}>Anonymous Student</Text>
            <Text style={styles.date}>{dateFormatted}</Text>
          </View>
        </View>

        {isOwner && (
          <TouchableOpacity onPress={() => onDelete(item.id)} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={18} color="#EF4444" />
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.postText}>{item.text || item.content}</Text>

      {item.image && (
        <View style={styles.imageContainer}>
          <Image 
            source={{ uri: item.image }} 
            style={styles.postImage} 
            resizeMode="cover"
          />
        </View>
      )}

      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.actionBtn} 
          onPress={() => onLike(item.id, isLiked)}
        >
          <Ionicons 
            name={isLiked ? "heart" : "heart-outline"} 
            size={22} 
            color={isLiked ? "#EF4444" : "#475569"} 
          />
          <Text style={[styles.actionText, isLiked && styles.likedText]}>
            {item.likes || 0}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  username: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  date: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 1,
  },
  deleteBtn: {
    padding: 4,
  },
  postText: {
    fontSize: 15,
    color: '#334155',
    lineHeight: 22,
    marginBottom: 12,
  },
  imageContainer: {
    width: '100%',
    height: 300,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
    marginBottom: 12,
  },
  postImage: {
    width: '100%',
    height: '100%',
  },
  footer: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 12,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#475569',
  },
  likedText: {
    color: '#EF4444',
    fontWeight: '600',
  },
});