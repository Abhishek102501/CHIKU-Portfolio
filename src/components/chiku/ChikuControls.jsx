export const SkipButton = ({ onSkip }) => (
  <button type="button" onClick={onSkip} className="chiku-button">SKIP INTRO <kbd className="hidden sm:inline text-[#A0A0A0] font-sans text-xs ml-1">Esc</kbd></button>
);
