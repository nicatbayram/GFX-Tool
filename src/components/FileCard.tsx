import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Platform,
} from 'react-native';

interface FileCardProps {
    fileName: string | null;
    onSelectFile: () => void;
    isWriting: boolean;
}

const FileCard: React.FC<FileCardProps> = ({ fileName, onSelectFile, isWriting }) => {
    return (
        <View style={styles.card}>
            <View style={styles.iconContainer}>
                <Text style={styles.icon}>{fileName ? '📄' : '📁'}</Text>
            </View>
            <Text style={styles.fileText}>
                {fileName ? fileName : 'No file selected'}
            </Text>
            {fileName ? (
                <Text style={styles.fileHint}>Tap below to change file</Text>
            ) : (
                <Text style={styles.fileHint}>Select a .ini config file to edit</Text>
            )}
            <TouchableOpacity
                style={[styles.selectButton, isWriting && styles.selectButtonDisabled]}
                onPress={onSelectFile}
                activeOpacity={0.75}
                disabled={isWriting}
            >
                <Text style={styles.selectButtonText}>
                    {fileName ? '⟲  CHANGE FILE' : '▶  SELECT CONFIG FILE'}
                </Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#161A23',
        borderRadius: 8,
        borderWidth: 1.5,
        borderColor: '#252D3D',
        borderStyle: 'dashed',
        paddingVertical: 28,
        paddingHorizontal: 20,
        alignItems: 'center',
        marginHorizontal: 16,
        marginTop: 16,
    },
    iconContainer: {
        marginBottom: 12,
    },
    icon: {
        fontSize: 36,
    },
    fileText: {
        color: '#E8ECF4',
        fontSize: 15,
        fontFamily: Platform.select({ android: 'monospace', default: undefined }),
        textAlign: 'center',
        marginBottom: 4,
    },
    fileHint: {
        color: '#5A6478',
        fontSize: 12,
        fontFamily: Platform.select({ android: 'sans-serif-condensed', default: undefined }),
        textAlign: 'center',
        marginBottom: 20,
    },
    selectButton: {
        borderWidth: 1.5,
        borderColor: '#00D4FF',
        borderRadius: 4,
        paddingVertical: 12,
        paddingHorizontal: 24,
        shadowColor: '#00D4FF',
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 8,
    },
    selectButtonDisabled: {
        borderColor: '#5A6478',
        shadowOpacity: 0,
        elevation: 0,
    },
    selectButtonText: {
        color: '#00D4FF',
        fontSize: 13,
        fontFamily: Platform.select({ android: 'sans-serif-condensed', default: undefined }),
        fontWeight: '700',
        letterSpacing: 1.5,
    },
});

export default FileCard;
