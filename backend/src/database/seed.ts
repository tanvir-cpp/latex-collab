import { ProjectRole } from '../common/enums/project-role.enum.js';
import { hashPassword } from '../module/auth/auth.service.js';
import { ProjectFile } from '../module/files/entities/project-file.entity.js';
import { ProjectMember } from '../module/members/entities/project-member.entity.js';
import { Project } from '../module/projects/entities/project.entity.js';
import { User } from '../module/users/entities/user.entity.js';
import dataSource from './data-source.js';

const PASSWORD = 'password123';

const people = [
  { name: 'Demo Student', email: 'student@example.com' },
  { name: 'Demo Teammate', email: 'teammate@example.com' },
  { name: 'Demo Supervisor', email: 'supervisor@example.com' },
];

const roles = [ProjectRole.Owner, ProjectRole.Editor, ProjectRole.Reviewer];

const files = [
  {
    path: 'main.tex',
    content: String.raw`\documentclass{article}
\usepackage{amsmath}
\title{A Short Report on Sorting}
\author{Demo Student \and Demo Teammate}
\begin{document}
\maketitle
\input{sections/introduction}
\section{Running time}
Merge sort splits the list in half at every step, so
\begin{equation}
T(n) = 2T\left(\frac{n}{2}\right) + O(n) = O(n \log n).
\end{equation}
\bibliographystyle{plain}
\bibliography{references}
\end{document}
`,
  },
  {
    path: 'sections/introduction.tex',
    content: String.raw`\section{Introduction}
Sorting is one of the oldest problems in computer science~\cite{knuth1998}.
This report compares two common algorithms.
`,
  },
  {
    path: 'references.bib',
    content: `@book{knuth1998,
  author    = {Donald E. Knuth},
  title     = {The Art of Computer Programming, Volume 3},
  publisher = {Addison-Wesley},
  year      = {1998}
}
`,
  },
];

await dataSource.initialize();
await dataSource.transaction(async (manager) => {
  const existing = await manager.findOneBy(User, { email: people[0].email });
  if (existing) {
    return;
  }
  const passwordHash = await hashPassword(PASSWORD);
  const users = await manager.save(
    people.map((person) => manager.create(User, { ...person, passwordHash })),
  );
  const project = await manager.save(
    manager.create(Project, { title: 'Sorting report', ownerId: users[0].id }),
  );
  await manager.save(
    users.map((user, index) =>
      manager.create(ProjectMember, {
        projectId: project.id,
        userId: user.id,
        role: roles[index],
      }),
    ),
  );
  await manager.save(
    files.map((file) =>
      manager.create(ProjectFile, { ...file, projectId: project.id }),
    ),
  );
});
await dataSource.destroy();
console.log(`Demo accounts use the password ${PASSWORD}`);
