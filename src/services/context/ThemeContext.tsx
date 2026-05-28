import React, { createContext, useContext, useState } from 'react';

    type ThemeContextType = {
    isDarkMode: boolean;
    toggleTheme: () => void;
    theme: {
        bg: string;
        card: string;
        textMain: string;
        textSub: string;
        border: string;
        inputBg: string;
    };
    };

    const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

    export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [isDarkMode, setIsDarkMode] = useState(false);

    const toggleTheme = () => setIsDarkMode((prev) => !prev);


    const theme = {
        bg: isDarkMode ? '#0F172A' : '#F8FAFC',
        card: isDarkMode ? '#1E293B' : '#FFFFFF',
        textMain: isDarkMode ? '#F1F5F9' : '#0F172A',
        textSub: isDarkMode ? '#94A3B8' : '#64748B',
        border: isDarkMode ? '#334155' : '#F1F5F9',
        inputBg: isDarkMode ? '#334155' : '#F8FAFC',
    };

    return (
        <ThemeContext.Provider value={{ isDarkMode, toggleTheme, theme }}>
        {children}
        </ThemeContext.Provider>
    );
    }

    export function useAppTheme() {
    const context = useContext(ThemeContext);
    if (!context) throw new Error('useAppTheme must be used within a ThemeProvider');
    return context;
    }