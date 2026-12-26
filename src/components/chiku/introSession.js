const CHIKU_INTRO_KEY = 'chiku-intro-seen';
export const introSeen = () => { try { return sessionStorage.getItem(CHIKU_INTRO_KEY) === '1'; } catch { return false; } };
export const markIntroSeen = () => { try { sessionStorage.setItem(CHIKU_INTRO_KEY, '1'); } catch { /* storage blocked: the intro simply plays again next time */ } };
