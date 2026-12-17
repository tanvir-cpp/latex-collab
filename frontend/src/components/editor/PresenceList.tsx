export interface Collaborator {
  id: string;
  name: string;
  color: string;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

export function PresenceList({
  collaborators,
}: {
  collaborators: Collaborator[];
}) {
  return (
    <ul aria-label="People in this file" className="flex gap-1">
      {collaborators.map(({ id, name, color }) => (
        <li
          key={id}
          title={name}
          style={{ backgroundColor: color }}
          className="flex size-6 items-center justify-center rounded-full text-[0.625rem] font-semibold text-white"
        >
          <span aria-hidden="true">{initials(name)}</span>
          <span className="sr-only">{name}</span>
        </li>
      ))}
    </ul>
  );
}
