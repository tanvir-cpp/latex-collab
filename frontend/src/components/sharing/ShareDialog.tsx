"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Loading } from "@/components/ui/Loading";
import { Notice } from "@/components/ui/Notice";
import { SelectField } from "@/components/ui/SelectField";
import { TextField } from "@/components/ui/TextField";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { api, errorMessage } from "@/lib/api";
import { useAction } from "@/lib/useAction";
import type { Member, ProjectRole } from "@/types";

type AssignableRole = Exclude<ProjectRole, "owner">;

const ROLE_OPTIONS: { value: AssignableRole; label: string; hint: string }[] = [
  { value: "editor", label: "Editor", hint: "Can edit and submit for review" },
  {
    value: "reviewer",
    label: "Reviewer",
    hint: "Can read, comment and approve",
  },
  { value: "viewer", label: "Viewer", hint: "Can only read" },
];

export function ShareDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { user } = useAuth();
  const { project } = useWorkspace();
  const isOwner = project.role === "owner";
  const base = `/projects/${project.id}/members`;
  const { data, error, mutate } = useSWR(base, api.get<Member[]>);
  const { error: actionError, run } = useAction();

  async function changeRole(member: Member, role: AssignableRole) {
    await api.patch(`${base}/${member.id}`, { role });
    await mutate();
  }

  async function remove(member: Member) {
    await api.delete(`${base}/${member.id}`);
    if (member.userId === user?.id) {
      router.replace("/projects");
    } else {
      await mutate();
    }
  }

  return (
    <Dialog title="Share project" onClose={onClose}>
      {isOwner && <AddMemberForm base={base} onAdded={() => mutate()} />}
      {error && <Notice>{errorMessage(error)}</Notice>}
      {actionError && <Notice>{actionError}</Notice>}
      {!data && !error && <Loading label="Loading members" />}
      {data && (
        <ul className="divide-y divide-line rounded-md border border-line">
          {data.map((member) => (
            <MemberRow
              key={member.id}
              member={member}
              isYou={member.userId === user?.id}
              canManage={isOwner}
              onChangeRole={(role) => void run(() => changeRole(member, role))}
              onRemove={() => void run(() => remove(member))}
            />
          ))}
        </ul>
      )}
      <div className="flex justify-end">
        <Button variant="secondary" onClick={onClose}>
          Done
        </Button>
      </div>
    </Dialog>
  );
}

interface AddMemberFormProps {
  base: string;
  onAdded: () => Promise<unknown>;
}

function AddMemberForm({ base, onAdded }: AddMemberFormProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AssignableRole>("editor");
  const { error, isRunning, run } = useAction();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await api.post(base, { email, role });
      setEmail("");
      await onAdded();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1">
          <TextField
            label="Invite by email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.com"
            required
          />
        </div>
        <SelectField
          label="Role"
          value={role}
          onChange={(event) => setRole(event.target.value as AssignableRole)}
        >
          {ROLE_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <Button type="submit" disabled={isRunning || !email}>
          Add
        </Button>
      </div>
      <p className="text-xs text-muted">
        {ROLE_OPTIONS.find((option) => option.value === role)?.hint}. They need
        an account first.
      </p>
      {error && <Notice>{error}</Notice>}
    </form>
  );
}

interface MemberRowProps {
  member: Member;
  isYou: boolean;
  canManage: boolean;
  onChangeRole: (role: AssignableRole) => void;
  onRemove: () => void;
}

function MemberRow({
  member,
  isYou,
  canManage,
  onChangeRole,
  onRemove,
}: MemberRowProps) {
  const isOwner = member.role === "owner";
  const canLeave = isYou && !isOwner;
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
      <div className="min-w-0 flex-1 basis-40">
        <p className="truncate text-sm font-medium">
          {member.name}
          {isYou && <span className="font-normal text-muted"> (you)</span>}
        </p>
        <p className="truncate text-xs text-muted">{member.email}</p>
      </div>
      {isOwner || !canManage ? (
        <span className="text-sm text-muted capitalize">{member.role}</span>
      ) : (
        <SelectField
          label={`Role of ${member.name}`}
          isLabelHidden
          value={member.role}
          onChange={(event) =>
            onChangeRole(event.target.value as AssignableRole)
          }
          className="h-8"
        >
          {ROLE_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      )}
      {!isOwner && (canManage || canLeave) && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onRemove}
          aria-label={
            canLeave ? "Leave project" : `Remove ${member.name} from project`
          }
        >
          {canLeave ? "Leave" : "Remove"}
        </Button>
      )}
    </li>
  );
}
