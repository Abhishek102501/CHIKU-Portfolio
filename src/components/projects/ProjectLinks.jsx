import { ExternalLink, Github } from 'lucide-react';

export default function ProjectLinks({ project }) {
  return (
    <>
      {project.liveUrl && <a className="pj-btn" href={project.liveUrl} target="_blank" rel="noreferrer"><ExternalLink size={17} aria-hidden="true" /> {project.liveLabel ?? 'Live Demo'}</a>}
      {project.githubUrl && <a className="pj-btn" href={project.githubUrl} target="_blank" rel="noreferrer"><Github size={17} aria-hidden="true" /> GitHub</a>}
    </>
  );
}
