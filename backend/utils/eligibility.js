// backend/utils/eligibility.js

/**
 * Can this user attend this show?
 * - Admin: yes (for management; admin does not book, but is allowed to view)
 * - Teacher: yes iff show.teacherAllowed
 * - Student: yes iff published, gender allowed, branch allowed
 * Empty arrays mean "no restriction".
 */
export function isEligible(user, show) {
  if (!show || !show.published) return false;
  if (user.role === 'ADMIN') return true;

  if (user.role === 'TEACHER') return !!show.teacherAllowed;

  if (user.role === 'STUDENT') {
    const genders = show.allowedGenders || [];
    const branches = show.allowedBranches || [];
    const genderOk = genders.length === 0 || genders.includes(user.gender);
    const branchOk = branches.length === 0 || branches.includes(user.branch);
    return genderOk && branchOk;
  }
  return false;
}

/**
 * Mongo query fragment that matches all shows this user is eligible to see.
 * Used by GET /api/shows/mine.
 * Note: the caller is responsible for also adding `published: true` and any
 * date filter. This function returns the role-based conditions only.
 */
export function eligibilityQuery(user) {
  if (user.role === 'TEACHER') {
    return { teacherAllowed: true };
  }
  if (user.role === 'STUDENT') {
    return {
      $and: [
        {
          $or: [
            { allowedGenders: { $size: 0 } },
            { allowedGenders: user.gender },
          ],
        },
        {
          $or: [
            { allowedBranches: { $size: 0 } },
            { allowedBranches: user.branch },
          ],
        },
      ],
    };
  }
  return {}; // admin — no role-based restriction
}