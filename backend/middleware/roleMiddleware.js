// backend/middleware/roleMiddleware.js

export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: 'You do not have access to this resource' });
    }
    next();
  };

export const requireAdmin = requireRole('ADMIN');
export const requireStudent = requireRole('STUDENT');
export const requireTeacher = requireRole('TEACHER');