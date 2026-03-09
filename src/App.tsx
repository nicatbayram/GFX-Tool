import React from 'react';
import { StatusBar } from 'react-native';
import HomeScreen from './screens/HomeScreen';

const App: React.FC = () => {
    return (
        <>
            <StatusBar barStyle="light-content" backgroundColor="#0D0F14" />
            <HomeScreen />
        </>
    );
};

export default App;
