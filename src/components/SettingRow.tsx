import React, { useCallback } from 'react';
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    Platform,
} from 'react-native';

interface SettingRowProps {
    key?: React.Key;
    keyName: string;
    value: string;
    validationError: string | null;
    onValueChange: (key: string, value: string) => void;
    isWriting: boolean;
}

const SettingRow: React.FC<SettingRowProps> = ({
    keyName,
    value,
    validationError,
    onValueChange,
    isWriting,
}) => {
    const handleChange = useCallback(
        (text: string): void => {
            onValueChange(keyName, text);
        },
        [keyName, onValueChange]
    );

    const indicatorColor = (): string => {
        if (value.length === 0) return '#5A6478'; // grey = empty
        if (validationError) return '#FF4466';     // red = invalid
        return '#00FF88';                           // green = valid
    };

    return (
        <View style={styles.row}>
            <View style={styles.keyContainer}>
                <Text style={styles.keyText}>{keyName}</Text>
            </View>
            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    value={value}
                    onChangeText={handleChange}
                    placeholder="value"
                    placeholderTextColor="#5A6478"
                    editable={!isWriting}
                    autoCapitalize="none"
                    autoCorrect={false}
                    selectTextOnFocus
                />
                <View style={[styles.indicator, { backgroundColor: indicatorColor() }]} />
            </View>
            {validationError && value.length > 0 ? (
                <Text style={styles.errorText} numberOfLines={1}>
                    {validationError}
                </Text>
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    row: {
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    keyContainer: {
        marginBottom: 4,
    },
    keyText: {
        color: '#00D4FF',
        fontSize: 13,
        fontFamily: Platform.select({ android: 'monospace', default: undefined }),
        fontWeight: '600',
        letterSpacing: 0.5,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    input: {
        flex: 1,
        backgroundColor: '#1E2433',
        borderWidth: 1,
        borderColor: '#252D3D',
        borderRadius: 4,
        color: '#E8ECF4',
        fontSize: 14,
        fontFamily: Platform.select({ android: 'monospace', default: undefined }),
        paddingVertical: 8,
        paddingHorizontal: 12,
    },
    indicator: {
        width: 8,
        height: 8,
        borderRadius: 2,
        marginLeft: 10,
    },
    errorText: {
        color: '#FF4466',
        fontSize: 11,
        fontFamily: Platform.select({ android: 'sans-serif-condensed', default: undefined }),
        marginTop: 4,
        paddingLeft: 2,
    },
});

export default SettingRow;
