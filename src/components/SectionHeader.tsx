import React, { useState, useCallback, useRef, PropsWithChildren } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Animated,
    LayoutAnimation,
    Platform,
    UIManager,
} from 'react-native';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface SectionHeaderProps {
    title: string;
}

const SectionHeader: React.FC<PropsWithChildren<SectionHeaderProps>> = ({ title, children }) => {
    const [expanded, setExpanded] = useState<boolean>(true);
    const rotateAnim = useRef(new Animated.Value(1)).current;

    const toggleExpanded = useCallback((): void => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

        Animated.timing(rotateAnim, {
            toValue: expanded ? 0 : 1,
            duration: 200,
            useNativeDriver: true,
        }).start();

        setExpanded((prev) => !prev);
    }, [expanded, rotateAnim]);

    const rotation = rotateAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '90deg'],
    });

    return (
        <View style={styles.container}>
            <TouchableOpacity
                style={styles.header}
                onPress={toggleExpanded}
                activeOpacity={0.75}
            >
                <Animated.Text
                    style={[styles.chevron, { transform: [{ rotate: rotation }] }]}
                >
                    ▶
                </Animated.Text>
                <Text style={styles.title}>{title}</Text>
                <View style={styles.line} />
            </TouchableOpacity>
            {expanded ? (
                <View style={styles.content}>{children}</View>
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginTop: 12,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    chevron: {
        color: '#00D4FF',
        fontSize: 10,
        marginRight: 8,
    },
    title: {
        color: '#5A6478',
        fontSize: 12,
        fontFamily: Platform.select({ android: 'sans-serif-condensed', default: undefined }),
        fontWeight: '700',
        letterSpacing: 2,
    },
    line: {
        flex: 1,
        height: 1,
        backgroundColor: '#252D3D',
        marginLeft: 12,
    },
    content: {
        overflow: 'hidden',
    },
});

export default SectionHeader;
