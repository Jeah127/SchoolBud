import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Platform, Alert } from 'react-native';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { useAppTheme } from '@/src/services/context/ThemeContext';

export default function AIScreen() {
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [generatedReviewer, setGeneratedReviewer] = useState<string | null>(null);
  const { theme, isDarkMode } = useAppTheme();

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setSelectedFile(result.assets[0]);
        setGeneratedReviewer(null); 
      }
    } catch (error) {
      Alert.alert("Error", "Failed to pick document.");
    }
  };

  const handleGenerateReviewer = async () => {
    if (!selectedFile) {
      Alert.alert("No File", "Please upload a study material first.");
      return;
    }

    setLoading(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 3500));
      
      const realStructuredMock = 
        `📝 AI GENERATED REVIEWER\n` +
        `🔹 TOPIC: ${selectedFile.name.replace(/\.[^/.]+$/, "")}\n\n` +
        `💡 CORE SUMMARY:\n` +
        `Ang dokumentong ito ay tumatalakay sa mga pangunahing aspeto ng arkitektura ng system at lohistika ng data processing.\n\n` +
        `📌 KEY CONCEPTS:\n` +
        `1. Structural Layouts - Ang pundasyon ng bawat system deployment. Ito ang nagtatakda kung paano mag-uusap ang database at client side.\n` +
        `2. Logic Optimization - Ang proseso ng pagpapadali ng algorithms upang mas maging matipid sa memory usage ang application.\n\n` +
        `❓ QUICK SELF-ASSESSMENT QUIZ:\n` +
        `• Tanong 1: Ano ang pangunahing tungkulin ng Structural Layouts sa deployment?\n` +
        `• Tanong 2: Paano nakatutulong ang Logic Optimization sa UI rendering speed?`;

      setGeneratedReviewer(realStructuredMock);

    } catch (error) {
      console.error(error);
      Alert.alert("AI Error", "Hindi nagtagumpay ang pagbuo ng reviewer gamit ang AI. Subukan muli.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportToWord = async () => {
    if (!generatedReviewer) return;

    try {
      const wordContent = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><title>AI Reviewer</title><style>body { font-family: Arial; line-height: 1.6; }</style></head>
        <body>${generatedReviewer.replace(/\n/g, '<br/>')}</body>
        </html>
      `;

      const charset = "utf-8";
      const base64Content = btoa(encodeURIComponent(wordContent).replace(/%([0-9A-F]{2})/g, (match, p1) => {
        return String.fromCharCode(parseInt(p1, 16));
      }));
      
      const fileUri = `data:application/msword;charset=${charset};base64,${base64Content}`;

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/msword',
          dialogTitle: 'Save your AI Reviewer',
          UTI: 'com.microsoft.word.doc'
        });
      } else {
        Alert.alert("Error", "Sharing is not available on this device.");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Could not export to Word.");
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.modernHeader, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <View style={styles.headerInfoContainer}>
          <Text style={[styles.headerSubtitle, { color: theme.textSub }]}>AI Assignment Assistant</Text>
          <Text style={[styles.headerTitle, { color: theme.textMain }]}>AI Reviewer Maker</Text>
        </View>
        <View style={[styles.aiBadge, { backgroundColor: isDarkMode ? '#1E1B4B' : '#EEF2FF' }]}>
          <Ionicons name="hardware-chip" size={14} color="#4F46E5" />
          <Text style={[styles.aiBadgeText, { color: '#4F46E5' }]}>AI Active</Text>
        </View>
      </View>

      <FlatList
        data={[{ id: 'content' }]}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={() => (
          <View style={{ gap: 20 }}>
            <View style={[styles.uploadCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={[styles.iconContainer, { backgroundColor: isDarkMode ? '#1E293B' : '#F8FAFC' }]}>
                <Ionicons name="cloud-upload" size={32} color={isDarkMode ? '#38BDF8' : '#0284C7'} />
              </View>
              <Text style={[styles.uploadTitle, { color: theme.textMain }]}>Upload Study Materials</Text>
              <Text style={[styles.uploadSub, { color: theme.textSub }]}>Supports PDF, DOCX, or TXT files</Text>
              
              <TouchableOpacity style={[styles.pickBtn, { backgroundColor: '#0284C7' }]} onPress={handlePickDocument} activeOpacity={0.8}>
                <Text style={styles.pickBtnText}>
                  {selectedFile ? "Change File" : "Choose File"}
                </Text>
              </TouchableOpacity>

              {selectedFile && (
                <View style={[styles.filePill, { backgroundColor: isDarkMode ? '#064E3B' : '#ECFDF5', borderColor: isDarkMode ? '#047857' : '#A7F3D0' }]}>
                  <Ionicons name="document-text" size={16} color="#10B981" />
                  <Text style={[styles.fileText, { color: isDarkMode ? '#A7F3D0' : '#065F46' }]} numberOfLines={1}>
                    {selectedFile.name}
                  </Text>
                </View>
              )}
            </View>

            {selectedFile && !generatedReviewer && (
              <TouchableOpacity 
                style={[styles.actionBtn, loading && styles.actionBtnDisabled]} 
                onPress={handleGenerateReviewer}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="sparkles" size={18} color="#fff" style={{ marginRight: 8 }} />
                    <Text style={styles.actionBtnText}>Generate Reviewer</Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {generatedReviewer && (
              <View style={[styles.outputCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.outputHeader}>
                  <Text style={[styles.outputTitle, { color: theme.textMain }]}>Generated Reviewer</Text>
                  <TouchableOpacity style={styles.exportBtn} onPress={handleExportToWord} activeOpacity={0.7}>
                    <Ionicons name="download" size={14} color="#ffffff" />
                    <Text style={styles.exportBtnText}>Save as WORD</Text>
                  </TouchableOpacity>
                </View>
                <View style={[styles.divider, { backgroundColor: theme.border }]} />
                <Text style={[styles.outputText, { color: theme.textMain }]}>{generatedReviewer}</Text>
              </View>
            )}
          </View>
        )}
      />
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
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 20,
    borderBottomWidth: 1,
  },
  headerInfoContainer: {
    flex: 1,
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  aiBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  listContent: {
    padding: 24,
  },
  uploadCard: {
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  uploadTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  uploadSub: {
    fontSize: 13,
    marginTop: 4,
    marginBottom: 20,
  },
  pickBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 14,
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 2,
  },
  pickBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  filePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 20,
    maxWidth: '95%',
  },
  fileText: {
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
  actionBtn: {
    backgroundColor: '#4F46E5',
    borderRadius: 16,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  actionBtnDisabled: {
    backgroundColor: '#64748B',
  },
  actionBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  outputCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 1,
  },
  outputHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  outputTitle: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  exportBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 16,
  },
  outputText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
  },
});