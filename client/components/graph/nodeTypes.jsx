import CourseNode from './nodes/CourseNode';
import SkillNode from './nodes/SkillNode';
import GenericNode from './nodes/GenericNode';

export const nodeTypes = {
  course: CourseNode,
  skill: SkillNode,
  module: (props) => <GenericNode type="module" {...props} />,
  topic: (props) => <GenericNode type="topic" {...props} />,
  learningOutcome: (props) => <GenericNode type="learningOutcome" {...props} />,
  assessment: (props) => <GenericNode type="assessment" {...props} />,
  semester: (props) => <GenericNode type="semester" {...props} />,
  curriculum: (props) => <GenericNode type="curriculum" {...props} />
};