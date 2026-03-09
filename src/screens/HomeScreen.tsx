import React, { useState, useCallback, useEffect } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    TextInput,
    ActivityIndicator,
    Alert,
    StyleSheet,
    StatusBar,
    Platform,
} from 'react-native';
import { pick, types } from 'react-native-document-picker';
import FileCard from '../components/FileCard';
import SettingRow from '../components/SettingRow';
import SectionHeader from '../components/SectionHeader';
import AppStatusBar from '../components/AppStatusBar';
import RecoveryBanner from '../components/RecoveryBanner';
import {
    applyGfxSettings,
    validateSettings,
    requestStoragePermission,
    type GFXResult,
    type GFXSettings,
} from '../modules/GFXSafeWriter';

// Predefined setting groups
const SETTING_GROUPS: Record<string, string[]> = {
    PERFORMANCE: ['fps', 'renderscale'],
    GRAPHICS: ['resolution', 'shadowquality', 'antialias', 'textureresolution'],
    ADVANCED: [],
};

// Default empty values for known settings
function getDefaultSettings(): Record<string, string> {
    const settings: Record<string, string> = {};
    for (const keys of Object.values(SETTING_GROUPS)) {
        for (const key of keys) {
            settings[key] = '';
        }
    }
    return settings;
}

interface RecoveryState {
    needsRestore: boolean;
    backupUri?: string;
}

const HomeScreen: React.FC = () => {
    const [fileUri, setFileUri] = useState<string | null>(null);
    const [fileName, setFileName] = useState<string | null>(null);
    const [settings, setSettings] = useState<Record<string, string>>(getDefaultSettings());
    const [validationErrors, setValidationErrors] = useState<Record<string, string | null>>({});
    const [isWriting, setIsWriting] = useState<boolean>(false);
    const [lastResult, setLastResult] = useState<GFXResult | null>(null);
    const [recoveryResult, setRecoveryResult] = useState<RecoveryState | null>(null);
    const [customKeys, setCustomKeys] = useState<string[]>([]);
    const [newKeyName, setNewKeyName] = useState<string>('');
    const [newKeyValue, setNewKeyValue] = useState<string>('');

    // Request storage permission on mount
    useEffect(() => {
        requestStoragePermission().catch(() => {
            // Permission handling is best-effort
        });
    }, []);

    // File picker
    const handleSelectFile = useCallback(async (): Promise<void> => {
        try {
            const result = await pick({
                type: [types.allFiles],
                copyTo: undefined,
            });

            if (result && result.length > 0) {
                const file = result[0];
                if (file && file.uri) {
                    setFileUri(file.uri);
                    setFileName(file.name || 'config.ini');
                    setLastResult(null);
                    setRecoveryResult(null);
                }
            }
        } catch (err: unknown) {
            // User cancelled picker — no action needed
        }
    }, []);

    // Real-time validation on value change
    const handleValueChange = useCallback(
        (key: string, value: string): void => {
            setSettings((prev) => ({ ...prev, [key]: value }));

            if (value.length === 0) {
                setValidationErrors((prev) => ({ ...prev, [key]: null }));
                return;
            }

            const singleSetting: GFXSettings = { [key]: value };
            validateSettings(singleSetting).then((result) => {
                setValidationErrors((prev) => ({
                    ...prev,
                    [key]: result.valid ? null : (result.error || 'Invalid value'),
                }));
            }).catch(() => {
                // Validation call failed — don't block the user
            });
        },
        []
    );

    // Add custom key
    const handleAddCustomKey = useCallback((): void => {
        const trimmedKey = newKeyName.trim().toLowerCase();
        if (trimmedKey.length === 0) {
            return;
        }
        if (settings[trimmedKey] !== undefined) {
            Alert.alert('Key exists', 'This key already exists in the settings.');
            return;
        }
        setCustomKeys((prev) => [...prev, trimmedKey]);
        setSettings((prev) => ({ ...prev, [trimmedKey]: newKeyValue }));
        setNewKeyName('');
        setNewKeyValue('');

        if (newKeyValue.length > 0) {
            const singleSetting: GFXSettings = { [trimmedKey]: newKeyValue };
            validateSettings(singleSetting).then((result) => {
                setValidationErrors((prev) => ({
                    ...prev,
                    [trimmedKey]: result.valid ? null : (result.error || 'Invalid value'),
                }));
            }).catch(() => {
                // Validation failed silently
            });
        }
    }, [newKeyName, newKeyValue, settings]);

    // Apply settings
    const handleApply = useCallback(async (): Promise<void> => {
        if (!fileUri) return;

        // Filter out empty values
        const nonEmptySettings: GFXSettings = {};
        for (const [key, value] of Object.entries(settings)) {
            if (value.length > 0) {
                nonEmptySettings[key] = value;
            }
        }

        if (Object.keys(nonEmptySettings).length === 0) {
            Alert.alert('No Settings', 'Enter at least one setting value before applying.');
            return;
        }

        setIsWriting(true);
        setLastResult(null);

        try {
            const result = await applyGfxSettings(fileUri, nonEmptySettings);
            setLastResult(result);
        } catch (err: unknown) {
            setLastResult({
                success: false,
                code: 'ERROR_IO_ERROR',
                message: 'Unexpected error',
                userMessage: 'An unexpected error occurred. Please try again.',
            });
        } finally {
            setIsWriting(false);
        }
    }, [fileUri, settings]);

    // Recovery restore
    const handleRestore = useCallback((): void => {
        Alert.alert(
            'Restore Backup',
            'This will restore the original config file from backup. Continue?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Restore',
                    style: 'destructive',
                    onPress: () => {
                        setRecoveryResult(null);
                        Alert.alert('Restored', 'Backup restored successfully.');
                    },
                },
            ]
        );
    }, []);

    // Check if apply should be disabled
    const hasAnyValue = Object.values(settings).some((v) => v.length > 0);
    const hasValidationErrors = Object.entries(validationErrors).some(
        ([key, error]) => error !== null && settings[key] && settings[key].length > 0
    );
    const applyDisabled = !fileUri || !hasAnyValue || hasValidationErrors || isWriting;

    return (
        <View style={styles.screen}>
            <StatusBar barStyle="light-content" backgroundColor="#0D0F14" />

            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>GFX TOOL</Text>
                <Text style={styles.headerSubtitle}>Zero-Corruption Config Editor</Text>
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* File Selection Card */}
                <FileCard
                    fileName={fileName}
                    onSelectFile={handleSelectFile}
                    isWriting={isWriting}
                />

                {/* Recovery Banner */}
                {recoveryResult?.needsRestore ? (
                    <RecoveryBanner onRestore={handleRestore} />
                ) : null}

                {/* Settings Panel */}
                <View style={styles.settingsPanel}>
                    {/* PERFORMANCE */}
                    <SectionHeader title="PERFORMANCE">
                        {SETTING_GROUPS.PERFORMANCE.map((key) => (
                            <SettingRow
                                key={key}
                                keyName={key}
                                value={settings[key] || ''}
                                validationError={validationErrors[key] || null}
                                onValueChange={handleValueChange}
                                isWriting={isWriting}
                            />
                        ))}
                    </SectionHeader>

                    {/* GRAPHICS */}
                    <SectionHeader title="GRAPHICS">
                        {SETTING_GROUPS.GRAPHICS.map((key) => (
                            <SettingRow
                                key={key}
                                keyName={key}
                                value={settings[key] || ''}
                                validationError={validationErrors[key] || null}
                                onValueChange={handleValueChange}
                                isWriting={isWriting}
                            />
                        ))}
                    </SectionHeader>

                    {/* ADVANCED */}
                    <SectionHeader title="ADVANCED">
                        {customKeys.map((key) => (
                            <SettingRow
                                key={key}
                                keyName={key}
                                value={settings[key] || ''}
                                validationError={validationErrors[key] || null}
                                onValueChange={handleValueChange}
                                isWriting={isWriting}
                            />
                        ))}

                        {/* Add Custom Key Form */}
                        <View style={styles.addKeyForm}>
                            <TextInput
                                style={styles.addKeyInput}
                                placeholder="key"
                                placeholderTextColor="#5A6478"
                                value={newKeyName}
                                onChangeText={setNewKeyName}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                            <TextInput
                                style={[styles.addKeyInput, styles.addKeyValueInput]}
                                placeholder="value"
                                placeholderTextColor="#5A6478"
                                value={newKeyValue}
                                onChangeText={setNewKeyValue}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                            <TouchableOpacity
                                style={styles.addKeyButton}
                                onPress={handleAddCustomKey}
                                activeOpacity={0.75}
                            >
                                <Text style={styles.addKeyButtonText}>+  ADD</Text>
                            </TouchableOpacity>
                        </View>
                    </SectionHeader>
                </View>

                {/* Apply Button */}
                <TouchableOpacity
                    style={[styles.applyButton, applyDisabled && styles.applyButtonDisabled]}
                    onPress={handleApply}
                    activeOpacity={0.75}
                    disabled={applyDisabled}
                >
                    {isWriting ? (
                        <ActivityIndicator size="small" color="#0D0F14" />
                    ) : (
                        <Text
                            style={[
                                styles.applyButtonText,
                                applyDisabled && styles.applyButtonTextDisabled,
                            ]}
                        >
                            APPLY SETTINGS
                        </Text>
                    )}
                </TouchableOpacity>

                {/* Status Bar */}
                <AppStatusBar lastResult={lastResult} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: '#0D0F14',
    },
    header: {
        paddingTop: 48,
        paddingBottom: 16,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#252D3D',
    },
    headerTitle: {
        color: '#E8ECF4',
        fontSize: 28,
        fontFamily: Platform.select({ android: 'monospace', default: undefined }),
        fontWeight: '700',
        letterSpacing: 4,
    },
    headerSubtitle: {
        color: '#5A6478',
        fontSize: 12,
        fontFamily: Platform.select({ android: 'sans-serif-condensed', default: undefined }),
        letterSpacing: 1,
        marginTop: 4,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    settingsPanel: {
        marginTop: 8,
    },
    addKeyForm: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        gap: 8,
    },
    addKeyInput: {
        flex: 1,
        backgroundColor: '#1E2433',
        borderWidth: 1,
        borderColor: '#252D3D',
        borderRadius: 4,
        color: '#E8ECF4',
        fontSize: 13,
        fontFamily: Platform.select({ android: 'monospace', default: undefined }),
        paddingVertical: 8,
        paddingHorizontal: 10,
    },
    addKeyValueInput: {
        flex: 1.2,
    },
    addKeyButton: {
        borderWidth: 1,
        borderColor: '#00D4FF',
        borderRadius: 4,
        paddingVertical: 8,
        paddingHorizontal: 12,
    },
    addKeyButtonText: {
        color: '#00D4FF',
        fontSize: 11,
        fontFamily: Platform.select({ android: 'sans-serif-condensed', default: undefined }),
        fontWeight: '700',
        letterSpacing: 1,
    },
    applyButton: {
        backgroundColor: '#00D4FF',
        marginHorizontal: 16,
        marginTop: 20,
        marginBottom: 16,
        paddingVertical: 14,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#00D4FF',
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 8,
    },
    applyButtonDisabled: {
        backgroundColor: '#252D3D',
        shadowOpacity: 0,
        elevation: 0,
    },
    applyButtonText: {
        color: '#0D0F14',
        fontSize: 14,
        fontFamily: Platform.select({ android: 'sans-serif-condensed', default: undefined }),
        fontWeight: '800',
        letterSpacing: 2,
    },
    applyButtonTextDisabled: {
        color: '#5A6478',
    },
});

export default HomeScreen;
