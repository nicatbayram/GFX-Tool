import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Platform,
} from 'react-native';
import type { GFXResult } from '../modules/GFXSafeWriter';

interface AppStatusBarProps {
    lastResult: GFXResult | null;
}

const AppStatusBar: React.FC<AppStatusBarProps> = ({ lastResult }) => {
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (lastResult) {
            fadeAnim.setValue(0);
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }).start();
        }
    }, [lastResult, fadeAnim]);

    if (!lastResult) {
        return null;
    }

    const isSuccess = lastResult.success;
    const icon = isSuccess ? '✓' : '✕';
    const message = isSuccess
        ? `Settings applied. ${lastResult.keysModified.length} keys modified.`
        : lastResult.userMessage;
    const iconColor = isSuccess ? '#00FF88' : '#FF4466';

    return (
        <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
            <View style={[styles.iconCircle, { borderColor: iconColor }]}>
                <Text style={[styles.icon, { color: iconColor }]}>{icon}</Text>
            </View>
            <Text style={styles.message} numberOfLines={2}>
                {message}
            </Text>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        marginHorizontal: 16,
        marginBottom: 16,
        backgroundColor: '#161A23',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#252D3D',
    },
    iconCircle: {
        width: 28,
        height: 28,
        borderRadius: 14,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    icon: {
        fontSize: 14,
        fontWeight: '700',
    },
    message: {
        flex: 1,
        color: '#E8ECF4',
        fontSize: 13,
        fontFamily: Platform.select({ android: 'sans-serif-condensed', default: undefined }),
        lineHeight: 18,
    },
});

export default AppStatusBar;
