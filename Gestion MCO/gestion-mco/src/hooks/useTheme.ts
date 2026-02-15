import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export type Theme = 'light' | 'dark' | 'system';

export function useTheme(userId: string | undefined, currentTheme?: Theme) {
  const [theme, setTheme] = useState<Theme>(() => {
    // Si l'utilisateur a un thème sauvegardé, l'utiliser
    if (currentTheme) return currentTheme;
    
    // Sinon, vérifier le localStorage (seulement côté client)
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme') as Theme;
      return saved || 'system';
    }
    
    return 'system';
  });

  // Appliquer le thème au document
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');

    if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
      root.classList.add(systemTheme);
    } else {
      root.classList.add(theme);
    }
  }, [theme]);

  // Sauvegarder le thème
  const saveTheme = async (newTheme: Theme) => {
    setTheme(newTheme);
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('theme', newTheme);
    }

    // Sauvegarder dans le profil utilisateur si connecté
    if (userId) {
      try {
        await supabase
          .from('user_profiles')
          .update({ theme: newTheme } as unknown as never)
          .eq('id', userId);
      } catch (error) {
        console.error('Erreur lors de la sauvegarde du thème:', error);
      }
    }
  };

  return { theme, setTheme: saveTheme };
}