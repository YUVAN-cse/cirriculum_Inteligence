export default function CurriculumChanges({ diff }) {
  const lines = [];

  diff.addedCourses.forEach((c) => lines.push({ sign: '+', text: `${c.code} — ${c.title} added` }));
  diff.removedCourses.forEach((c) => lines.push({ sign: '-', text: `${c.code} — ${c.title} removed` }));
  diff.movedCourses.forEach((m) => lines.push({ sign: '~', text: `${m.course.code} moved to a different semester` }));
  diff.addedSkills.forEach((s) => lines.push({ sign: '+', text: `${s.skillName} skill added to ${s.courseCode}` }));
  diff.removedSkills.forEach((s) => lines.push({ sign: '-', text: `${s.skillName} skill removed from ${s.courseCode}` }));
  diff.addedPrerequisites.forEach((p) => lines.push({ sign: '+', text: `Prerequisite ${p.courseCode} → ${p.requiredCourseCode} added` }));
  diff.removedPrerequisites.forEach((p) => lines.push({ sign: '-', text: `Prerequisite ${p.courseCode} → ${p.requiredCourseCode} removed` }));
  diff.modifiedCredits.forEach((c) => lines.push({ sign: '~', text: `${c.courseCode} credits changed from ${c.before} to ${c.after}` }));

  if (lines.length === 0) {
    return <p className="text-sm text-slate-400">No structural changes were proposed.</p>;
  }

  const colorFor = (sign) => (sign === '+' ? 'text-green-600' : sign === '-' ? 'text-red-600' : 'text-amber-600');

  return (
    <ul className="space-y-1 text-sm">
      {lines.map((line, idx) => (
        <li key={idx} className={colorFor(line.sign)}>
          {line.sign} {line.text}
        </li>
      ))}
    </ul>
  );
}