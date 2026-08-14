const Semester = require('./semester.model');
const Curriculum = require('../curriculum/curriculum.model');
const Course = require('../course/course.model');
const courseService = require('../course/course.service');

async function getCurriculumOrThrow(curriculumId) {
  const curriculum = await Curriculum.findById(curriculumId);
  if (!curriculum) {
    const err = new Error('Curriculum not found');
    err.statusCode = 404;
    throw err;
  }
  if (!curriculum.activeVersionId) {
    const err = new Error('Curriculum has no active version');
    err.statusCode = 400;
    throw err;
  }
  return curriculum;
}

async function listSemestersForCurriculum(curriculumId) {
  const curriculum = await getCurriculumOrThrow(curriculumId);
  const semesters = await Semester.find({ curriculumVersionId: curriculum.activeVersionId }).sort({ order: 1 });

  return Promise.all(
    semesters.map(async (semester) => {
      const courses = await Course.find({ semesterId: semester._id })
        .select('code title credits')
        .sort({ code: 1 });
      return { ...semester.toObject(), courses };
    })
  );
}

// Used by modules (e.g. the Linter) that need raw semester documents —
// including `order`, which drives prerequisite-ordering checks — without
// the course-summary shape the Builder UI expects.
async function listSemestersRawForVersion(curriculumVersionId) {
  return Semester.find({ curriculumVersionId }).sort({ order: 1 });
}

async function createSemester(curriculumId, payload) {
  if (!payload.name || !payload.name.trim()) {
    const err = new Error('Semester name is required');
    err.statusCode = 400;
    throw err;
  }
  const curriculum = await getCurriculumOrThrow(curriculumId);
  const count = await Semester.countDocuments({ curriculumVersionId: curriculum.activeVersionId });

  return Semester.create({
    curriculumVersionId: curriculum.activeVersionId,
    name: payload.name.trim(),
    order: payload.order || count + 1
  });
}

async function updateSemester(id, payload) {
  const updates = {};
  if (payload.name !== undefined) updates.name = payload.name.trim();
  if (payload.order !== undefined) updates.order = payload.order;

  const semester = await Semester.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  if (!semester) {
    const err = new Error('Semester not found');
    err.statusCode = 404;
    throw err;
  }
  return semester;
}

async function deleteSemester(id) {
  const semester = await Semester.findById(id);
  if (!semester) {
    const err = new Error('Semester not found');
    err.statusCode = 404;
    throw err;
  }
  const courses = await Course.find({ semesterId: id });
  for (const course of courses) {
    await courseService.deleteCourse(course._id);
  }
  await Semester.findByIdAndDelete(id);
  return { deleted: true };
}

async function reorderSemesters(curriculumId, orderedIds) {
  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    const err = new Error('orderedIds must be a non-empty array');
    err.statusCode = 400;
    throw err;
  }
  await Promise.all(orderedIds.map((id, index) => Semester.findByIdAndUpdate(id, { order: index + 1 })));
  return listSemestersForCurriculum(curriculumId);
}

module.exports = {
  listSemestersForCurriculum,
  listSemestersRawForVersion,
  createSemester,
  updateSemester,
  deleteSemester,
  reorderSemesters
};