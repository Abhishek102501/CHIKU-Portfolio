import { SUBTITLE, TAGLINE } from './chikuDialogue';

export const ChikuMark = () => (
  <div>
    <p className="chiku-display text-lg sm:text-xl font-black text-white leading-none">CHIKU<span className="text-[#FF7A00]">.</span></p>
    <p className="text-xs text-[#A0A0A0] mt-1.5">{SUBTITLE}</p>
  </div>
);

export const ChikuTitle = ({ show }) => (
  <div className="chiku-title" data-show={show} aria-hidden="true">
    <p lang="hi" className="chiku-hindi">चीकू</p>
    <p className="chiku-display chiku-name">CHIKU<span>.</span></p>
    <p className="chiku-display chiku-tag">{SUBTITLE}</p>
    <p className="chiku-line">{TAGLINE}</p>
  </div>
);
