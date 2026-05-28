import React from 'react';
import { FlatList, Text, StyleSheet } from 'react-native';
import { PostCard } from './PostCard';

interface StudentFeedProps {
  posts: any[];
  userRole: string;
  currentUser: any;
  onLike: (id: string, isLiked: boolean) => void;
  onDelete: (id: string, userId: string) => void;
}

export const StudentFeed = ({ posts, userRole, currentUser, onLike, onDelete }: StudentFeedProps) => {
  return (
    <FlatList
      data={posts}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <PostCard 
          item={item} 
          userRole={userRole} 
          currentUser={currentUser} 
          onLike={onLike} 
         onDelete={onDelete} 
        />
      )}
      contentContainerStyle={styles.feed}
      showsVerticalScrollIndicator={false} // Tinanggal ang scrollbar para sa mas malinis na UI
      ListEmptyComponent={
        // ⚡ BINAGO: Ginawang personal study log ang konteksto ng mensahe
        <Text style={styles.emptyText}>No personal study logs or notes yet. Start tracking your progress!</Text>
      }
    />
  );
};

const styles = StyleSheet.create({
  feed: { paddingBottom: 30 }, // Binigyan ng kaunting puwang sa ilalim para sa magandang scroll experience
  emptyText: { 
    textAlign: 'center', 
    marginTop: 60, 
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '500',
    paddingHorizontal: 40,
    lineHeight: 20
  },
});