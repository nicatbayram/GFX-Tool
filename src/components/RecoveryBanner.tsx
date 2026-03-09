import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Platform,
} from 'react-native';

interface RecoveryBannerProps {
    onRestore: () => void;
}

const RecoveryBanner: React.FC<RecoveryBannerProps> = ({ onRestore }) => {
    return (
        <View style={styles.banner}>
            <View style={styles.content}>
                <Text style={styles.icon}>⚠</Text>
                <View style={styles.textContainer}>
                    <Text style={styles.title}>Interrupted write detected</Text>
                    <Text style={styles.subtitle}>A backup is available. Tap to restore.</Text>
                </View>
            </View>
            <TouchableOpacity
                style={styles.restoreButton}
                onPress={onRestore}
                activeOpacity={0.75}
            >
                <Text style={styles.restoreText}>RESTORE</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    banner: {
        backgroundColor: '#332800',
        borderWidth: 1,
        borderColor: '#FFB800',
        borderRadius: 8,
        marginHorizontal: 16,
        marginTop: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    icon: {
        fontSize: 20,
        marginRight: 10,
        color: '#FFB800',
    },
    textContainer: {
        flex: 1,
    },
    title: {
        color: '#FFB800',
        fontSize: 13,
        fontFamily: Platform.select({ android: 'sans-serif-condensed', default: undefined }),
        fontWeight: '700',
    },
    subtitle: {
        color: '#FFB80099',
        fontSize: 11,
        fontFamily: Platform.select({ android: 'sans-serif-condensed', default: undefined }),
        marginTop: 2,
    },
    restoreButton: {
        borderWidth: 1,
        borderColor: '#FFB800',
        borderRadius: 4,
        paddingVertical: 6,
        paddingHorizontal: 12,
        marginLeft: 10,
    },
    restoreText: {
        color: '#FFB800',
        fontSize: 11,
        fontFamily: Platform.select({ android: 'sans-serif-condensed', default: undefined }),
        fontWeight: '700',
        letterSpacing: 1,
    },
});

export default RecoveryBanner;
